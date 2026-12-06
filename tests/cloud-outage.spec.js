import { expect, test } from "@playwright/test";
import { webcrypto } from "node:crypto";
import { emptyProgress } from "../src/progress.js";
import {
  cloudUnavailableReason,
  gameAuthorityErrorReference,
} from "../src/error-codes.js";
import {
  createGameEndpoint,
  describeFailure,
  GAME_FAULTS,
} from "../src/game-api.js";
import { FirestoreServiceUnavailable } from "../src/firestore-admin.js";
import { describeCloudVerificationFailure } from "../src/game-authority-client.js";
import { GameSessionDurableObject } from "../src/game-session.js";

if (!globalThis.crypto) globalThis.crypto = webcrypto;

const PROJECT_ID = "rngdle-test-project";
const UID = "firebase-user-outage";
const SERVICE_ACCOUNT = JSON.stringify({
  type: "service_account",
  client_email: "game-worker@rngdle-test-project.iam.gserviceaccount.com",
  private_key: "unused by the injected test token provider",
});

function progress() {
  return {
    ...emptyProgress(),
    profile: {
      id: "game-profile-outage",
      username: "outageplayer",
      createdAt: 1,
    },
    owned: [],
    skills: [],
    equippedSkills: [],
    skillCharge: {},
  };
}

function makeDurableStorage() {
  const values = new Map();
  const storage = {
    get: async (key) => structuredClone(values.get(key)),
    put: async (key, value) => values.set(key, structuredClone(value)),
  };
  storage.transaction = async (callback) => callback(storage);
  return storage;
}

function namespaceFor(session) {
  return {
    idFromName: (name) => name,
    get: () => ({ fetch: (request) => session.fetch(request) }),
  };
}

function statusRequest() {
  return new Request("https://game.example/api/game/status", {
    headers: { Authorization: "Bearer firebase-id-token" },
  });
}

// The authority client keeps its error factory private; this mirrors the object
// it builds so the console line can be checked without a browser fetch.
function authorityErrorForTest(status, reason) {
  return {
    code: status === 503 ? "game-security-unavailable" : "sign-in-required",
    reference: status === 503 ? "NT605" : "AC402",
    status,
    reason,
  };
}

async function captureWorkerLog(run) {
  const lines = [];
  const original = console.error;
  console.error = (...parts) => lines.push(parts.join(" "));
  try {
    await run();
  } finally {
    console.error = original;
  }
  return lines.join("\n");
}

test("a Worker deployed without its service-account secret names the missing binding in its log", async () => {
  const session = new GameSessionDurableObject({
    storage: makeDurableStorage(),
  });
  const endpoint = createGameEndpoint({
    verifyToken: async () => ({ sub: UID }),
    getAdminAccessToken: async () => "admin-access-token",
    fetcher: async () => {
      throw new Error("No Firestore request is expected without a secret.");
    },
  });
  const env = {
    FIREBASE_PROJECT_ID: PROJECT_ID,
    GAME_SESSIONS: namespaceFor(session),
  };

  let response;
  const log = await captureWorkerLog(async () => {
    response = await endpoint(statusRequest(), env);
  });

  expect(response.status).toBe(503);
  const body = await response.json();
  expect(body).toMatchObject({
    code: "game-security-unavailable",
    hint: "deployment",
  });
  // The browser never receives the internal tag or the secret name.
  expect(JSON.stringify(body)).not.toContain("FIREBASE_SERVICE_ACCOUNT_JSON");
  expect(JSON.stringify(body)).not.toContain("cloud-game-");
  expect(log).toContain(GAME_FAULTS.secret);
  expect(log).toContain("FIREBASE_SERVICE_ACCOUNT_JSON");
});

test("each unavailable dependency logs its own fault while the browser keeps one reference", async () => {
  const session = new GameSessionDurableObject({
    storage: makeDurableStorage(),
  });
  const env = {
    FIREBASE_PROJECT_ID: PROJECT_ID,
    FIREBASE_SERVICE_ACCOUNT_JSON: SERVICE_ACCOUNT,
    GAME_SESSIONS: namespaceFor(session),
  };

  const revocation = createGameEndpoint({
    verifyToken: async () => {
      throw new Error("Google key set unavailable.");
    },
    getAdminAccessToken: async () => "admin-access-token",
    fetcher: async () => {
      throw new Error(
        "Firestore is not reached while sign-in cannot be checked.",
      );
    },
  });
  let response;
  const log = await captureWorkerLog(async () => {
    response = await revocation(statusRequest(), env);
  });
  expect(response.status).toBe(503);
  expect(await response.json()).not.toHaveProperty("fault");
  expect(log).toContain(GAME_FAULTS.token);

  const noDurableObject = createGameEndpoint({
    verifyToken: async () => ({ sub: UID }),
    getAdminAccessToken: async () => "admin-access-token",
    fetcher: async (input) => {
      const url = new URL(input);
      if (url.host !== "firestore.googleapis.com")
        throw new Error("Unexpected host.");
      return new Response("", { status: 404 });
    },
  });
  const sessionLog = await captureWorkerLog(async () => {
    response = await noDurableObject(statusRequest(), {
      ...env,
      GAME_SESSIONS: {
        idFromName: () => "id",
        get: () => ({
          fetch: async () => {
            throw new Error("Durable Object binding is missing.");
          },
        }),
      },
    });
  });
  expect(response.status).toBe(503);
  expect(sessionLog).toContain(GAME_FAULTS.session);
});

test("a save that cannot form a roll plan is reported as a save fault, not as a cooldown", async () => {
  const { packVaultSave } = await import("../src/save-codec.js");
  const session = new GameSessionDurableObject({
    storage: makeDurableStorage(),
  });
  const broken = progress();
  delete broken.owned;
  const packed = packVaultSave(JSON.stringify(broken));
  const endpoint = createGameEndpoint({
    verifyToken: async () => ({ sub: UID }),
    getAdminAccessToken: async () => "admin-access-token",
    fetcher: async (input) => {
      const url = new URL(input);
      if (url.pathname.endsWith(`player_saves/${UID}`))
        return Response.json({
          fields: { save_data: { stringValue: packed } },
        });
      return new Response("", { status: 404 });
    },
  });

  let response;
  const log = await captureWorkerLog(async () => {
    response = await endpoint(
      new Request("https://game.example/api/game/roll", {
        method: "POST",
        headers: {
          Origin: "https://game.example",
          "Content-Type": "application/json",
          Authorization: "Bearer firebase-id-token",
        },
        body: JSON.stringify({
          requestId: "request-save-plan-0001",
          deviceId: "device-save-plan-0001",
          profileId: "game-profile-outage",
        }),
      }),
      {
        FIREBASE_PROJECT_ID: PROJECT_ID,
        FIREBASE_SERVICE_ACCOUNT_JSON: SERVICE_ACCOUNT,
        GAME_SESSIONS: namespaceFor(session),
      },
    );
  });

  expect(response.status).toBe(409);
  expect(await response.json()).toMatchObject({ code: "cloud-save-not-ready" });
  expect(log).toContain(GAME_FAULTS.plan);
});

test("the player's roll notice names the action that helps with this outage", () => {
  expect(cloudUnavailableReason({ online: false })).toBe("offline");
  expect(cloudUnavailableReason({ status: 401 })).toBe("sign-in");
  expect(
    cloudUnavailableReason({ status: 401, code: "sign-in-required" }),
  ).toBe("sign-in");
  expect(cloudUnavailableReason({ status: 403 })).toBe("provider");
  expect(cloudUnavailableReason({ status: 429 })).toBe("provider");
  expect(
    cloudUnavailableReason({
      status: 0,
      message: "TypeError: Failed to fetch",
    }),
  ).toBe("browser-settings");
  expect(cloudUnavailableReason({ status: 0 })).toBe("server");
  expect(cloudUnavailableReason({ status: 503 })).toBe("server");
});

test("a Worker missing one binding names that binding instead of a generic config fault", async () => {
  const { gameConfigProblem, GAME_BINDINGS, GAME_FAULTS } =
    await import("../src/game-api.js");
  const full = {
    FIREBASE_PROJECT_ID: PROJECT_ID,
    FIREBASE_SERVICE_ACCOUNT_JSON: SERVICE_ACCOUNT,
    GAME_SESSIONS: namespaceFor(
      new GameSessionDurableObject({ storage: makeDurableStorage() }),
    ),
  };
  expect(gameConfigProblem(full)).toBeNull();
  expect(
    gameConfigProblem({ ...full, FIREBASE_PROJECT_ID: "  " }),
  ).toMatchObject({
    fault: GAME_FAULTS.project,
    setup: expect.stringContaining("wrangler.jsonc"),
  });
  expect(
    gameConfigProblem({ ...full, FIREBASE_SERVICE_ACCOUNT_JSON: undefined }),
  ).toMatchObject({
    fault: GAME_FAULTS.secret,
    setup: expect.stringContaining(GAME_BINDINGS.serviceAccount),
  });
  expect(
    gameConfigProblem({ ...full, GAME_SESSIONS: undefined }),
  ).toMatchObject({ fault: GAME_FAULTS.sessionBinding });

  const endpoint = createGameEndpoint({
    verifyToken: async () => ({ sub: UID }),
    getAdminAccessToken: async () => "admin-access-token",
    fetcher: async () => {
      throw new Error("Firestore is never reached without its secret.");
    },
  });
  let response;
  const log = await captureWorkerLog(async () => {
    response = await endpoint(statusRequest(), {
      FIREBASE_PROJECT_ID: PROJECT_ID,
      GAME_SESSIONS: full.GAME_SESSIONS,
    });
  });
  expect(response.status).toBe(503);
  expect(log).toContain(GAME_FAULTS.secret);
  expect(log).toContain("wrangler secret put");
});

test("a missing sign-in token is a sign-in answer, not a service outage", async () => {
  const session = new GameSessionDurableObject({
    storage: makeDurableStorage(),
  });
  const endpoint = createGameEndpoint({
    verifyToken: async () => ({ sub: UID }),
    getAdminAccessToken: async () => "admin-access-token",
    fetcher: async () => new Response(JSON.stringify({ name: "projects/x" })),
  });
  const response = await endpoint(
    new Request("https://game.example/api/game/status?checkSave=1"),
    {
      FIREBASE_PROJECT_ID: PROJECT_ID,
      FIREBASE_SERVICE_ACCOUNT_JSON: SERVICE_ACCOUNT,
      GAME_SESSIONS: namespaceFor(session),
    },
  );
  expect(response.status).toBe(401);
  expect(await response.json()).toMatchObject({
    code: "sign-in-required",
    storeChecked: true,
    saveChecked: false,
  });
  const log = await captureWorkerLog(async () => {
    const probe = await endpoint(
      new Request("https://game.example/api/game/status"),
      {
        FIREBASE_PROJECT_ID: PROJECT_ID,
        FIREBASE_SERVICE_ACCOUNT_JSON: SERVICE_ACCOUNT,
        GAME_SESSIONS: namespaceFor(session),
      },
    );
    expect(probe.status).toBe(401);
    const body = await probe.json();
    expect(body).toMatchObject({ code: "sign-in-required" });
    expect(body.message).not.toMatch(/cannot be verified/);
    expect(body.saveChecked).toBeUndefined();
  });
  expect(log).toBe("");
});

test("the Worker log carries the failing detail so a report can tell the causes apart", async () => {
  const unavailable = new FirestoreServiceUnavailable(
    "reading the Cloud save answered 403",
  );
  expect(describeFailure(unavailable)).toBe(
    "FirestoreServiceUnavailable: reading the Cloud save answered 403",
  );
  expect(describeFailure(undefined)).toBe("no error was reported");
  expect(describeFailure(new Error("x".repeat(400)))).toHaveLength(300);
});

test("a failure that never reached the Worker is reported apart from a Worker answer", async () => {
  const blocked = authorityErrorForTest(0, "browser-settings");
  expect(describeCloudVerificationFailure(blocked)).toMatchObject({
    status: 0,
    where: "the request never reached the Worker",
    reason: "browser-settings",
  });
  const outage = authorityErrorForTest(503, "server");
  outage.hint = "deployment";
  expect(describeCloudVerificationFailure(outage)).toMatchObject({
    status: 503,
    hint: "deployment",
    where: "the Worker could not verify the roll",
  });
  expect(
    describeCloudVerificationFailure(authorityErrorForTest(401, "sign-in")),
  ).toMatchObject({ where: "the Worker rejected the sign-in" });
  expect(describeCloudVerificationFailure(null)).toBeNull();
});

test("recovery checks the player's Firestore read and does not expose the UID in network errors", async () => {
  const session = new GameSessionDurableObject({
    storage: makeDurableStorage(),
  });
  const env = {
    FIREBASE_PROJECT_ID: PROJECT_ID,
    FIREBASE_SERVICE_ACCOUNT_JSON: SERVICE_ACCOUNT,
    GAME_SESSIONS: namespaceFor(session),
  };
  let saveAvailable = false;
  const endpoint = createGameEndpoint({
    verifyToken: async () => ({ sub: UID }),
    getAdminAccessToken: async () => "admin-token",
    fetcher: async (input) => {
      const path = new URL(input).pathname;
      if (path.includes("cloud_security_status"))
        return new Response("", { status: 404 });
      if (path.includes("player_saves")) {
        if (!saveAvailable) throw new Error("network down");
        return new Response("", { status: 404 });
      }
      throw new Error("unexpected request");
    },
  });
  const request = (query = "") =>
    new Request(`https://game.example/api/game/status${query}`, {
      headers: { Authorization: "Bearer firebase-id-token" },
    });
  expect((await endpoint(request(), env)).status).toBe(200);
  let result;
  const log = await captureWorkerLog(async () => {
    result = await endpoint(request("?checkSave=1"), env);
  });
  expect(result.status).toBe(503);
  const saveFailure = await result.json();
  expect(saveFailure).toMatchObject({
    code: "cloud-save-unavailable",
    hint: "save",
  });
  expect(
    gameAuthorityErrorReference(
      saveFailure.code,
      saveFailure.message,
      saveFailure.hint,
    ),
  ).toBe("CL317");
  expect(log).toContain(GAME_FAULTS.save);
  expect(log).not.toContain(UID);
  saveAvailable = true;
  result = await endpoint(request("?checkSave=1"), env);
  expect(result.status).toBe(200);
  expect(await result.json()).toMatchObject({ ok: true, saveChecked: true });
});

test("Firestore enforcement failures are diagnosed separately from Durable Object failures", async () => {
  const session = new GameSessionDurableObject({
    storage: makeDurableStorage(),
  });
  const endpoint = createGameEndpoint({
    verifyToken: async () => ({ sub: UID }),
    getAdminAccessToken: async () => {
      throw new FirestoreServiceUnavailable("token endpoint answered 403");
    },
  });
  let result;
  const log = await captureWorkerLog(async () => {
    result = await endpoint(statusRequest(), {
      FIREBASE_PROJECT_ID: PROJECT_ID,
      FIREBASE_SERVICE_ACCOUNT_JSON: SERVICE_ACCOUNT,
      GAME_SESSIONS: namespaceFor(session),
    });
  });
  expect(result.status).toBe(503);
  expect(log).toContain(GAME_FAULTS.restriction);
  expect(log).not.toContain(GAME_FAULTS.session);
});

test("a quoted, pasted-twice or truncated service account is named before it reaches Google", async () => {
  const { diagnoseServiceAccount, serviceAccountProblem } =
    await import("../src/game-api.js");
  const account = {
    type: "service_account",
    project_id: PROJECT_ID,
    client_email: "game-worker@rngdle-test-project.iam.gserviceaccount.com",
    private_key:
      "-----BEGIN PRIVATE KEY-----\nFAKE\n-----END PRIVATE KEY-----\n",
  };
  const raw = JSON.stringify(account);
  expect(serviceAccountProblem(raw)).toBe("");
  expect(serviceAccountProblem(JSON.stringify(raw))).toBe("");
  expect(serviceAccountProblem(JSON.stringify(JSON.stringify(raw)))).toBe("");
  expect(serviceAccountProblem("")).toBe("empty");
  expect(serviceAccountProblem("not json")).toBe("not-json");
  expect(serviceAccountProblem(JSON.stringify({ hello: "world" }))).toBe(
    "not-a-service-account",
  );
  expect(diagnoseServiceAccount(raw).account.client_email).toBe(
    account.client_email,
  );
  expect(
    serviceAccountProblem(JSON.stringify({ ...account, project_id: "" })),
  ).toBe("");
  expect(
    serviceAccountProblem(JSON.stringify({ ...account, project_id: "" }), {
      strict: true,
    }),
  ).toBe("not-a-service-account");
});

test("the anonymous status route proves the deployment credentials instead of only its bindings", async () => {
  const session = new GameSessionDurableObject({
    storage: makeDurableStorage(),
  });
  const env = {
    FIREBASE_PROJECT_ID: PROJECT_ID,
    FIREBASE_SERVICE_ACCOUNT_JSON: SERVICE_ACCOUNT,
    GAME_SESSIONS: namespaceFor(session),
  };
  const requests = [];
  const healthy = createGameEndpoint({
    verifyToken: async () => ({ sub: UID }),
    getAdminAccessToken: async () => "admin-access-token",
    fetcher: async (input) => {
      requests.push(String(input));
      return new Response(JSON.stringify({ name: `projects/${PROJECT_ID}` }), {
        status: 200,
      });
    },
  });
  const status = await healthy(
    new Request("https://game.example/api/game/status"),
    env,
  );
  expect(status.status).toBe(401);
  expect(await status.json()).toMatchObject({
    ok: false,
    code: "sign-in-required",
    storeChecked: true,
  });
  expect(requests).toHaveLength(1);
  expect(requests[0]).toContain(PROJECT_ID);
  expect(requests[0]).not.toContain(UID);

  // A signing failure is named as deployment setup, never as a player or
  // dependency problem, and the token endpoint is not charged for it.
  const broken = createGameEndpoint({
    verifyToken: async () => ({ sub: UID }),
    getAdminAccessToken: async () => {
      throw new FirestoreServiceUnavailable(
        "the service-account private key could not sign a token",
      );
    },
    fetcher: async () => {
      throw new Error("Google is never reached when signing fails");
    },
  });
  const brokenResponse = await broken(
    new Request("https://game.example/api/game/status"),
    env,
  );
  expect(brokenResponse.status).toBe(503);
  const body = await brokenResponse.json();
  expect(body).toMatchObject({
    code: "game-security-unavailable",
    hint: "deployment",
    setupIssue: "service-account-missing",
  });
  expect(
    gameAuthorityErrorReference(
      body.code,
      body.message,
      body.hint,
      body.setupIssue,
    ),
  ).toBe("CL316");
  expect(JSON.stringify(body)).not.toContain("private_key");
});

test("a missing or rejected player token reads the player's own save instead of failing the roll path", async () => {
  const { readPlayerSave } = await import("../src/firestore-admin.js");
  const calls = [];
  const save = {
    fields: {
      save_data: {
        stringValue: (await import("../src/save-codec.js")).packVaultSave(
          JSON.stringify(progress()),
        ),
      },
    },
  };
  const read = await readPlayerSave({
    projectId: PROJECT_ID,
    userId: UID,
    idToken: "player-token",
    serviceAccountJson: SERVICE_ACCOUNT,
    getAdminAccessToken: async () => "admin-token",
    fetcher: async (input, init) => {
      calls.push({
        url: String(input),
        authorization: init.headers.Authorization,
      });
      if (init.headers.Authorization === "Bearer player-token")
        return new Response(JSON.stringify({ error: "denied" }), {
          status: 403,
        });
      return new Response(JSON.stringify(save), { status: 200 });
    },
  });
  expect(read.profile.id).toBe("game-profile-outage");
  expect(calls.map((call) => call.authorization)).toEqual([
    "Bearer player-token",
    "Bearer admin-token",
  ]);
  for (const call of calls) expect(call.url).toContain(UID);

  // When the save is genuinely missing, both routes agree it does not exist.
  const missing = await readPlayerSave({
    projectId: PROJECT_ID,
    userId: UID,
    idToken: "player-token",
    serviceAccountJson: SERVICE_ACCOUNT,
    getAdminAccessToken: async () => "admin-token",
    fetcher: async () => new Response("", { status: 404 }),
  });
  expect(missing).toBeNull();
});
