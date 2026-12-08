import { createDiscordEndpoint, isDiscordPath } from "./discord-api.js";
import { createGameEndpoint, isGamePath } from "./game-api.js";
import { GameSessionDurableObject } from "./game-session.js";

export { GameSessionDurableObject };

const handleGameRequest = createGameEndpoint();
const handleDiscordRequest = createDiscordEndpoint();

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function apiNotFound() {
  return jsonResponse(404, { ok: false, code: "not-found" });
}

export default {
  async fetch(request, env) {
    const pathname = new URL(request.url).pathname;
    if (isGamePath(pathname)) return handleGameRequest(request, env);
    if (isDiscordPath(pathname)) return handleDiscordRequest(request, env);
    if (pathname.startsWith("/api/")) return apiNotFound();
    return env.ASSETS.fetch(request);
  },
};
