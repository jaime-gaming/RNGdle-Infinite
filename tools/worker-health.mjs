import fs from "node:fs";
import { gameAuthorityErrorReference } from "../src/error-codes.js";

const WORKER_CONFIG = new URL("../wrangler.jsonc", new URL(import.meta.url));

// wrangler.jsonc allows trailing commas, so it is read as JSON with the
// comments-and-trailing-comma rules wrangler itself applies.
export function readWorkerConfig() {
  const text = fs
    .readFileSync(WORKER_CONFIG, "utf8")
    .replace(/\/\/[^\n"]*$/gm, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/,(\s*[}\]])/g, "$1");
  return JSON.parse(text);
}

// The custom domain from wrangler.jsonc is the only host that runs this Worker,
// so it is also the only host that can say whether the deployment is healthy.
export function workerDomain() {
  try {
    const config = readWorkerConfig();
    const pattern = config?.routes?.find?.(
      (route) => route?.custom_domain,
    )?.pattern;
    return typeof pattern === "string" && pattern.includes(".")
      ? `https://${pattern.replace(/^https?:\/\//, "").replace(/\/$/, "")}`
      : "";
  } catch {
    return "";
  }
}

export async function checkDeploymentHealth(origin, fetcher = fetch) {
  const url = `${origin}/api/game/status`;
  let response;
  try {
    response = await fetcher(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    return {
      healthy: false,
      message: `${url} did not answer: ${error?.message ?? error}`,
      setup: "Check the DNS and HTTPS setup for the custom domain.",
    };
  }
  let body = null;
  try {
    body = await response.json();
  } catch {}
  if (response.status === 401 && body?.code === "sign-in-required")
    return {
      healthy: true,
      message: `${url} answers 401 sign-in-required: the route and binding presence checks passed, but Cloud rolls are not yet verified.`,
      setup:
        "Test an authenticated Cloud status and roll; check Worker logs for dependency failures.",
    };
  if (response.status === 503) {
    const reference = gameAuthorityErrorReference(
      body?.code ?? "game-security-unavailable",
      body?.message ?? "",
      body?.hint ?? "",
    );
    const setup = {
      deployment:
        "Check Worker variables, secrets and Durable Object bindings, then follow docs-source/cloud-game-security.md.",
      save: "Check the player token, Firestore rules and Firebase project, then follow docs-source/cloud-game-security.md.",
      dependency:
        "Read the matching cloud-game-* Worker log tag, then follow docs-source/cloud-game-security.md.",
    }[body?.hint];
    return {
      healthy: false,
      message: `${url} answers 503 ${body?.code ?? "game-security-unavailable"}: this deployment cannot verify Cloud rolls. Reference ${reference}.`,
      setup:
        setup ??
        "Read the Worker log line for the missing binding, then follow docs-source/cloud-game-security.md.",
    };
  }
  return {
    healthy: false,
    message: `${url} answered ${response.status} instead of the expected 401.`,
    setup: "Check the Worker route and the SPA fallback in wrangler.jsonc.",
  };
}
