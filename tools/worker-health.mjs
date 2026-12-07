import fs from "node:fs";

const WORKER_CONFIG = new URL("../wrangler.jsonc", new URL(import.meta.url));

export function readWorkerConfig() {
  const text = fs
    .readFileSync(WORKER_CONFIG, "utf8")
    .replace(/\/\/[^\n"]*$/gm, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/,(\s*[}\]])/g, "$1");
  return JSON.parse(text);
}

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
  if (response.status === 401 && body?.code === "sign-in-required") {
    return {
      healthy: true,
      message: `${url} answers 401 sign-in-required. The route is responding; this check does not verify Cloud credentials or rolls.`,
      setup:
        "Use a test account to verify an authenticated Cloud roll and sync separately.",
    };
  }
  return {
    healthy: false,
    message: `${url} answered ${response.status} instead of 401 sign-in-required.`,
    setup: "Check the Worker route and the SPA fallback in wrangler.jsonc.",
  };
}
