export const INCIDENT_DAILY_LIMIT = 20;
export const INCIDENT_CODE_COOLDOWN_MS = 6 * 60 * 60 * 1000;
export const INCIDENT_FAILURE_COOLDOWN_MS = 5 * 60 * 1000;

export class IncidentRateLimitDurableObject {
  constructor(state) {
    this.state = state;
  }

  async fetch(request) {
    if (request.method !== "POST") return new Response(null, { status: 405 });
    let input;
    try {
      input = await request.json();
    } catch {
      return new Response(null, { status: 400 });
    }
    if (typeof input?.code !== "string" || !/^[A-Z]{2}\d{3}$/.test(input.code))
      return new Response(null, { status: 400 });
    const now = Date.now();
    const day = new Date(now).toISOString().slice(0, 10);
    return this.state.storage.transaction(async (storage) => {
      const previous = (await storage.get("incident-budget")) ?? {};
      const codes = Object.fromEntries(
        Object.entries(previous.codes ?? {}).filter(
          ([, at]) =>
            Number.isFinite(at) &&
            now >= at &&
            now - at < INCIDENT_CODE_COOLDOWN_MS,
        ),
      );
      const state = {
        day,
        count: previous.day === day ? previous.count : 0,
        codes,
      };
      if (input.action === "failed") {
        // Only shorten the matching reservation. Failed attempts still consume
        // the daily budget and a five-minute cooldown prevents retry storms.
        if (
          Number.isFinite(input.reservation) &&
          state.codes[input.code] === input.reservation
        ) {
          state.codes[input.code] =
            now - INCIDENT_CODE_COOLDOWN_MS + INCIDENT_FAILURE_COOLDOWN_MS;
          await storage.put("incident-budget", state);
        }
        return Response.json({ ok: true });
      }
      if (input.action != null && input.action !== "reserve")
        return new Response(null, { status: 400 });
      if (
        state.count >= INCIDENT_DAILY_LIMIT ||
        (state.codes[input.code] != null &&
          now - state.codes[input.code] < INCIDENT_CODE_COOLDOWN_MS)
      )
        return Response.json({ allowed: false });
      state.count += 1;
      state.codes[input.code] = now;
      await storage.put("incident-budget", state);
      return Response.json({ allowed: true, reservation: now });
    });
  }
}
