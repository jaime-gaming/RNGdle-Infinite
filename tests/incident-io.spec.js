import { expect, test } from "./helpers/clock.js";
import { createIncidentEndpoint } from "../src/edge-worker.js";
import { shouldReportIncident } from "../src/incident-report.js";

const origin = "https://rngdle-infinite.jaime-gaming.com";
const sourceUrl = "https://api.incident.io/v2/alert_events/http/test-source-id";

function reportRequest(
  payload = { code: "CL301", source: "ui-notice" },
  host = origin,
) {
  return new Request(`${origin}/api/client-errors`, {
    method: "POST",
    headers: {
      Origin: host,
      "Content-Type": "application/json",
      "CF-Connecting-IP": "192.0.2.1",
    },
    body: JSON.stringify(payload),
  });
}

test("incident forwarding is dormant until its server-only alert-source URL is configured", async () => {
  let forwarded = false;
  const handler = createIncidentEndpoint({
    fetcher: async () => {
      forwarded = true;
      return new Response(null, { status: 202 });
    },
    clock: () => Date.UTC(2026, 10, 27),
  });
  const response = await handler(reportRequest(), {});
  expect(response.status).toBe(202);
  expect(await response.json()).toMatchObject({
    accepted: false,
    reason: "not-configured",
  });
  expect(forwarded).toBe(false);
});

test("incident reports are normalized, deduplicated, and omit user data", async () => {
  const sent = [];
  const handler = createIncidentEndpoint({
    fetcher: async (url, options) => {
      sent.push({ url, options, payload: JSON.parse(options.body) });
      return new Response(null, { status: 202 });
    },
    clock: () => Date.UTC(2026, 10, 27, 13, 42),
    reserveBudget: async () => true,
  });
  const env = {
    INCIDENT_IO_ALERT_EVENTS_URL: sourceUrl,
    INCIDENT_IO_ALERT_EVENTS_TOKEN: "test-token",
  };
  const request = reportRequest({
    code: "CL301",
    source: "ui-notice",
    username: "must-not-forward",
    stack: "must-not-forward",
  });
  const first = await handler(request, env);
  expect(first.status).toBe(202);
  expect(await first.json()).toMatchObject({ accepted: true });
  expect(sent).toHaveLength(1);
  expect(sent[0].url).toBe(sourceUrl);
  expect(sent[0].payload).toMatchObject({
    status: "firing",
    title: "RNGdle client error CL301",
    deduplication_key: "rngdle:CL301",
    metadata: { application: "RNGdle Infinite", reference: "CL301" },
  });
  expect(JSON.stringify(sent[0].payload)).not.toContain("must-not-forward");
  expect(sent[0].options.headers.Authorization).toBe("Bearer test-token");

  const repeated = await handler(reportRequest(), env);
  expect(repeated.status).toBe(202);
  expect(await repeated.json()).toMatchObject({
    accepted: false,
    reason: "throttled",
  });
  expect(sent).toHaveLength(1);
});

test("incident endpoint rejects cross-origin and non-operational game messages", async () => {
  const handler = createIncidentEndpoint({
    fetcher: async () => new Response(null, { status: 202 }),
  });
  const env = {
    INCIDENT_IO_ALERT_EVENTS_URL: sourceUrl,
    INCIDENT_IO_ALERT_EVENTS_TOKEN: "test-token",
  };
  expect(
    (await handler(reportRequest(undefined, "https://evil.example"), env))
      .status,
  ).toBe(403);
  expect(
    (await handler(reportRequest({ code: "GM510", source: "ui-notice" }), env))
      .status,
  ).toBe(400);
  expect(
    (await handler(reportRequest({ code: "AC401", source: "ui-notice" }), env))
      .status,
  ).toBe(400);
});

test("only operational, account, and UI references are sent for triage", () => {
  expect(shouldReportIncident("UI101")).toBe(true);
  expect(shouldReportIncident("CL301")).toBe(true);
  expect(shouldReportIncident("AC411")).toBe(true);
  expect(shouldReportIncident("AC401")).toBe(false);
  expect(shouldReportIncident("GM510")).toBe(false);
  expect(shouldReportIncident("unknown")).toBe(false);
});

test("configured URL without the source token cannot send an event", async () => {
  let forwarded = 0;
  const handler = createIncidentEndpoint({
    fetcher: async () => {
      forwarded++;
      return new Response(null, { status: 202 });
    },
  });
  const response = await handler(reportRequest(), {
    INCIDENT_IO_ALERT_EVENTS_URL: sourceUrl,
  });
  expect(await response.json()).toMatchObject({
    accepted: false,
    reason: "not-configured",
  });
  expect(forwarded).toBe(0);
});

test("the incident endpoint fails closed if its global budget is unavailable", async () => {
  let forwarded = 0;
  const handler = createIncidentEndpoint({
    fetcher: async () => {
      forwarded++;
      return new Response(null, { status: 202 });
    },
  });
  const response = await handler(reportRequest(), {
    INCIDENT_IO_ALERT_EVENTS_URL: sourceUrl,
    INCIDENT_IO_ALERT_EVENTS_TOKEN: "test-token",
  });
  expect(await response.json()).toMatchObject({
    accepted: false,
    reason: "budget-unavailable-or-exhausted",
  });
  expect(forwarded).toBe(0);
});

test("global budget enforces 20 attempts per UTC day and a six-hour per-code cooldown across midnight", async () => {
  const { IncidentRateLimitDurableObject } =
    await import("../src/incident-rate-limit.js");
  const data = new Map();
  const storage = {
    get: async (key) => structuredClone(data.get(key)),
    put: async (key, value) => data.set(key, structuredClone(value)),
    transaction: async (fn) => fn(storage),
  };
  const gate = new IncidentRateLimitDurableObject({ storage });
  const original = Date.now;
  let now = Date.UTC(2026, 10, 27, 23, 59);
  Date.now = () => now;
  const reserve = async (code) =>
    (
      await (
        await gate.fetch(
          new Request("https://limit/", {
            method: "POST",
            body: JSON.stringify({ code }),
          }),
        )
      ).json()
    ).allowed;
  try {
    expect(await reserve("NT605")).toBe(true);
    now += 120_000;
    expect(await reserve("NT605")).toBe(false);
    for (let i = 0; i < 20; i++)
      expect(await reserve(`UI${String(100 + i)}`)).toBe(true);
    expect(await reserve("CL301")).toBe(false);
    now += 24 * 60 * 60 * 1000;
    expect(await reserve("CL301")).toBe(true);
  } finally {
    Date.now = original;
  }
});

test("incident query authentication preserves the secret URL without an Authorization header", async () => {
  const sent = [];
  const handler = createIncidentEndpoint({
    fetcher: async (url, options) => {
      sent.push({ url, options });
      return new Response(null, { status: 202 });
    },
    reserveBudget: async () => true,
  });
  const response = await handler(reportRequest(), {
    INCIDENT_IO_ALERT_EVENTS_URL: `${sourceUrl}?token=test-secret`,
  });
  expect(await response.json()).toMatchObject({ accepted: true });
  expect(sent[0].url).toBe(`${sourceUrl}?token=test-secret`);
  expect(sent[0].options.headers.Authorization).toBeUndefined();
  expect(sent[0].options.redirect).toBe("error");
});

test("incident URLs with unexpected query parameters or unsafe destinations fail closed", async () => {
  for (const url of [
    `${sourceUrl}?token=`,
    `${sourceUrl}?token=x&other=y`,
    `${sourceUrl}?token=x&token=y`,
    "https://evil.example/v2/alert_events/http/id?token=x",
    `${sourceUrl}?token=x#fragment`,
  ]) {
    let forwarded = false;
    const handler = createIncidentEndpoint({
      fetcher: async () => {
        forwarded = true;
        return new Response(null, { status: 202 });
      },
      reserveBudget: async () => true,
    });
    const response = await handler(reportRequest(), {
      INCIDENT_IO_ALERT_EVENTS_URL: url,
    });
    expect(await response.json()).toMatchObject({
      accepted: false,
      reason: "not-configured",
    });
    expect(forwarded).toBe(false);
  }
});

test("incident bearer configuration accepts the full header value without a double prefix", async () => {
  let authorization;
  const handler = createIncidentEndpoint({
    fetcher: async (_, options) => {
      authorization = options.headers.Authorization;
      return new Response(null, { status: 202 });
    },
    reserveBudget: async () => true,
  });
  await handler(reportRequest(), {
    INCIDENT_IO_ALERT_EVENTS_URL: sourceUrl,
    INCIDENT_IO_ALERT_EVENTS_TOKEN: "Bearer test-token",
  });
  expect(authorization).toBe("Bearer test-token");
});

test("a failed upstream alert still counts toward the daily limit but may retry after five minutes", async () => {
  const { IncidentRateLimitDurableObject, INCIDENT_FAILURE_COOLDOWN_MS } =
    await import("../src/incident-rate-limit.js");
  const data = new Map();
  const storage = {
    get: async (key) => structuredClone(data.get(key)),
    put: async (key, value) => data.set(key, structuredClone(value)),
    transaction: async (fn) => fn(storage),
  };
  const gate = new IncidentRateLimitDurableObject({ storage });
  const old = Date.now;
  let now = Date.UTC(2026, 11, 1);
  Date.now = () => now;
  const call = async (input) =>
    await (
      await gate.fetch(
        new Request("https://limit/", {
          method: "POST",
          body: JSON.stringify(input),
        }),
      )
    ).json();
  try {
    const reserved = await call({ code: "CL316" });
    expect(reserved.allowed).toBe(true);
    await call({
      code: "CL316",
      action: "failed",
      reservation: reserved.reservation,
    });
    expect((await call({ code: "CL316" })).allowed).toBe(false);
    now += INCIDENT_FAILURE_COOLDOWN_MS;
    expect((await call({ code: "CL316" })).allowed).toBe(true);
    expect(data.get("incident-budget").count).toBe(2);
  } finally {
    Date.now = old;
  }
});

test("provider rejection marks only the reserved attempt as failed", async () => {
  const failed = [];
  const handler = createIncidentEndpoint({
    fetcher: async () => new Response(null, { status: 401 }),
    reserveBudget: async () => ({ allowed: true, reservation: 123 }),
    markFailed: async (...args) => failed.push(args),
  });
  const response = await handler(reportRequest(), {
    INCIDENT_IO_ALERT_EVENTS_URL: sourceUrl,
    INCIDENT_IO_ALERT_EVENTS_TOKEN: "test-token",
  });
  expect(response.status).toBe(502);
  expect(failed[0].slice(1)).toEqual(["CL301", 123]);
});
