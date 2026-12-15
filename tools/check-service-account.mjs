// Reads a service-account key from stdin. Never prints the key or email.
import { webcrypto } from "node:crypto";
import { readServiceAccount } from "../src/firestore-admin.js";

if (!globalThis.crypto) globalThis.crypto = webcrypto;

let input = "";
for await (const chunk of process.stdin) {
  input += chunk.toString("utf8");
  if (input.length > 32_000) {
    console.error("FAIL: input exceeds the 32,000-character Worker limit.");
    process.exit(1);
  }
}
try {
  const account = readServiceAccount(input);
  if (account.project_id && account.project_id !== "rngdle-infinite-jg")
    throw new Error(
      "The key belongs to a different project. Verify project access before continuing.",
    );
  if (
    !account.private_key.includes("-----BEGIN PRIVATE KEY-----") ||
    !account.private_key.includes("-----END PRIVATE KEY-----")
  )
    throw new Error("The private key is not a PKCS#8 PEM key.");
  const encoded = account.private_key.replace(
    /-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g,
    "",
  );
  await webcrypto.subtle.importKey(
    "pkcs8",
    Buffer.from(encoded, "base64"),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  console.log(
    "PASS: service-account JSON, project (if supplied) and RSA key format are valid. This does not verify the deployed secret, IAM, Google token endpoint, or Firestore access.",
  );
} catch (error) {
  const safe =
    error.message?.startsWith("The key belongs") ||
    error.message?.startsWith("The private key is")
      ? error.message
      : error.name === "FirestoreServiceUnavailable" &&
          error.message?.includes("not a service-account key")
        ? "Input is not a Google service-account key JSON."
        : "JSON could not be parsed or the private key could not be imported.";
  console.error(`FAIL: ${safe} No credential contents were printed.`);
  process.exitCode = 1;
}
