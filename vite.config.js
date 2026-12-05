import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";
import {
  currentInternalVersion,
  releaseVersion,
} from "./tools/release-version.mjs";

function appBuildVersion() {
  const version = releaseVersion();
  const internalVersion = currentInternalVersion();
  const buildId = `${version}-${Date.now().toString(36)}-${process.pid.toString(36)}`;
  const payload = JSON.stringify({ version, buildId, internalVersion });
  let outDir = path.resolve("dist");

  return {
    name: "app-build-version",
    configResolved(config) {
      outDir = config.build.outDir;
    },
    transformIndexHtml(html) {
      const buildTag = `<meta name="rngdle-build-id" content="${buildId}" />`;
      const internalTag = `<meta name="rngdle-internal-version" content="${internalVersion}" />`;
      return html.replace(
        "</head>",
        `  ${buildTag}\n  ${internalTag}\n  </head>`,
      );
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        let pathname = "";
        try {
          pathname = new URL(req.url ?? "/", "http://vite.local").pathname;
        } catch {
          return next();
        }
        if (!pathname.endsWith("/version.json")) return next();
        res.statusCode = 200;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader("Cache-Control", "no-store, max-age=0");
        res.end(payload);
      });
    },
    closeBundle() {
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.resolve(outDir, "version.json"), `${payload}\n`);
    },
  };
}

function devGameAuthority() {
  const ROLL_COUNT = 1_000_001;
  function randomRollNumber() {
    const limit = Math.floor(0x1_0000_0000 / ROLL_COUNT) * ROLL_COUNT;
    const words = new Uint32Array(1);
    let value;
    do {
      crypto.getRandomValues(words);
      value = words[0];
    } while (value >= limit);
    return value % ROLL_COUNT;
  }
  return {
    name: "dev-game-authority",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = (() => {
          try {
            return new URL(req.url ?? "/", "http://vite.local").pathname;
          } catch {
            return req.url ?? "";
          }
        })();
        if (!pathname.startsWith("/api/game/")) return next();

        if (req.method === "GET" && pathname === "/api/game/status") {
          const checkSave =
            new URL(req.url, "http://vite.local").searchParams.get(
              "checkSave",
            ) === "1";
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.setHeader("Cache-Control", "no-store");
          res.end(
            JSON.stringify({
              ok: true,
              ...(checkSave ? { saveChecked: true } : {}),
              security: { status: "clear", message: "" },
            }),
          );
          return;
        }

        if (req.method === "POST" && pathname === "/api/game/roll") {
          // Drain the request body so the connection closes cleanly
          const chunks = [];
          req.on("data", (chunk) => chunks.push(chunk));
          req.on("end", () => {
            const body = Buffer.concat(chunks).toString("utf8");
            let profileId = "dev-profile";
            try {
              const parsed = JSON.parse(body);
              if (typeof parsed.profileId === "string" && parsed.profileId)
                profileId = parsed.profileId;
            } catch {}
            res.statusCode = 200;
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.setHeader("Cache-Control", "no-store");
            res.end(
              JSON.stringify({
                ok: true,
                rollId: crypto.randomUUID(),
                profileId,
                numbers: [randomRollNumber()],
                drawCount: 1,
                timing: { rollMS: 45000, cooldownMS: 60000 },
                armedSkills: [],
                firedSkills: [],
                flywheel: null,
                security: { status: "clear", message: "" },
              }),
            );
          });
          req.on("error", () => {
            res.statusCode = 500;
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.end(JSON.stringify({ ok: false, error: "read-error" }));
          });
          return;
        }

        next();
      });
    },
  };
}

function winterSandboxEntry() {
  return {
    name: "winter-sandbox-entry",
    apply: "serve",
    transformIndexHtml(html, context) {
      if (
        context.server?.config.mode !== "test" ||
        process.env.VITE_WINTER_SANDBOX !== "true"
      )
        return html;
      return html.replace("/src/main.jsx", "/tools/winter-sandbox-entry.js");
    },
  };
}

export default defineConfig({
  cacheDir: /^[1-6]$/.test(process.env.WINTER_SANDBOX_WEEK ?? "")
    ? `.cache/vite-winter-${process.env.WINTER_SANDBOX_WEEK}`
    : undefined,
  plugins: [
    react(),
    appBuildVersion(),
    devGameAuthority(),
    winterSandboxEntry(),
  ],
  server: { host: "0.0.0.0", allowedHosts: [".e2b.app"] },
  build: {
    // Vendor code changes far less often than the game does, so keeping React,
    // Firebase and the icon set in their own files lets a deploy reuse the
    // response already cached by the browser.
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (id.includes("/firebase/") || id.includes("/@firebase/"))
            return "vendor-firebase";
          if (id.includes("lucide-react")) return "vendor-icons";
          if (id.includes("/react-dom/") || id.includes("/react/"))
            return "vendor-react";
        },
      },
    },
  },
});
