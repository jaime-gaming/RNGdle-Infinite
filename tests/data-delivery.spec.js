import { test, expect } from "@playwright/test";
import { waitForApp } from "./helpers/app.js";
import fs from "node:fs";
import http from "node:http";
import { gzipSync, gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { decodeIndex, readIndex } from "../src/load-index.js";
import manifest from "../src/data/game-index.json" with { type: "json" };

// The transport is the raw table; the JSON envelope in the last test is the
// shape older clients still understand during a deploy.
const getTable = (name) =>
  fs.readFileSync(
    new URL(`../public${manifest.files[name].transportPath}`, import.meta.url),
  );

test("a cache-busted download recovers without a reload", async ({ page }) => {
  // A stale cached table fails the hash check; the client must retry once with
  // a cache-busting query instead of leaving the player on the loader.
  let deliveries = 0;
  await page.route("**/data/*-table.*.bin*", async (route) => {
    const kind = new URL(route.request().url()).pathname.includes("/ep-")
      ? "ep"
      : "badge";
    const fresh = getTable(kind);
    const stale = Buffer.from(fresh);
    stale[10] ^= 1;
    deliveries++;
    await route.fulfill({
      status: 200,
      body: route.request().url().includes("retry=") ? fresh : stale,
    });
  });
  await page.goto("/");
  await waitForApp(page);
  await expect(
    page.getByRole("button", { name: "GENERATE", exact: true }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "GENERATE", exact: true }).click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".roll-experience")).toHaveAttribute(
    "data-phase",
    "complete",
  );
  expect(deliveries).toBe(4);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("canonical integrity accepts raw or recompressed bytes but rejects changed scores and oversized output", async () => {
  const raw = Buffer.from([10, 20, 30, 40]);
  const file = {
    inflatedBytes: raw.length,
    inflatedSha256: createHash("sha256").update(raw).digest("hex"),
  };
  const buffer = (data) => Uint8Array.from(data).buffer;
  for (const bytes of [
    raw,
    gzipSync(raw, { level: 1 }),
    gzipSync(raw, { level: 9 }),
  ])
    expect(new Uint8Array(await decodeIndex(buffer(bytes), file))).toEqual(
      Uint8Array.from(raw),
    );
  for (const invalid of [
    Buffer.from([10, 20, 30, 41]),
    gzipSync(Buffer.from([10, 20, 30, 41])),
    gzipSync(Buffer.alloc(5)),
    gzipSync(Buffer.alloc(3)),
    Buffer.from([31, 139, 1]),
  ])
    await expect(decodeIndex(buffer(invalid), file)).rejects.toThrow(
      "game data could not be loaded",
    );
});

test("versioned transports serve the pinned indexes without an envelope", async ({
  request,
}) => {
  for (const kind of ["ep", "badge"]) {
    const file = manifest.files[kind];
    expect(file.transportPath).toContain(file.sha256.slice(0, 16));
    // Read the bytes from disk: the static server (and the Worker) may pop the
    // gzip container on the way out, which changes what arrives but not what was
    // published. The pinned hash covers the file that is deployed.
    const body = getTable(kind);
    expect(createHash("sha256").update(body).digest("hex")).toBe(file.sha256);
    // Raw bytes for the scoring table; gzip only where the raw table would be
    // larger than the Workers per-asset limit.
    if (file.encoding === "gzip") {
      expect(gunzipSync(body).length).toBe(file.inflatedBytes);
    } else {
      expect(body.length).toBe(file.inflatedBytes);
    }
    // Nothing is base64 or JSON-wrapped any more.
    expect(body.length).toBe(file.compressedBytes);
  }
});

test("corrupt scoring bytes fail, and the served table decodes in one pass", async () => {
  let corrupt = true;

  const server = http.createServer((request, response) => {
    const kind = request.url.includes("/ep-") ? "ep" : "badge";
    const table = Buffer.from(getTable(kind));
    if (corrupt && kind === "ep") table[0] ^= 1;
    response.writeHead(200, { "Cache-Control": "no-store" });
    response.end(table);
  });
  await new Promise((resolve) => server.listen(0, "0.0.0.0", resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}/`;
    await expect(readIndex(manifest.files.ep, base)).rejects.toThrow(
      "game data could not be loaded",
    );
    corrupt = false;
    for (const file of Object.values(manifest.files)) {
      const bytes = await readIndex(file, base);
      expect(bytes.byteLength).toBe(file.inflatedBytes);
      expect(
        createHash("sha256").update(new Uint8Array(bytes)).digest("hex"),
      ).toBe(file.inflatedSha256);
    }
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("the legacy JSON base64 envelope still decodes during a deploy window", async () => {
  const server = http.createServer((request, response) => {
    const kind = request.url.includes("/ep-") ? "ep" : "badge";
    // The envelope carries a single gzip layer, whatever the published file
    // already is: the raw scoring table is compressed here, the badge grid
    // already arrives gzipped.
    const stored = getTable(kind);
    const packed =
      stored[0] === 0x1f && stored[1] === 0x8b ? stored : gzipSync(stored);
    const payload = {
      encoding: "gzip-base64",
      data: packed.toString("base64"),
    };
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify(payload));
  });
  await new Promise((resolve) => server.listen(0, "0.0.0.0", resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}/`;
    for (const file of Object.values(manifest.files)) {
      const bytes = await readIndex(file, base);
      expect(bytes.byteLength).toBe(file.inflatedBytes);
      expect(
        createHash("sha256").update(new Uint8Array(bytes)).digest("hex"),
      ).toBe(file.inflatedSha256);
    }
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
});
