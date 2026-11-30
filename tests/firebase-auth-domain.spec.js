import { expect, test } from "@playwright/test";
import { loadEnv } from "vite";
import { readFileSync } from "node:fs";

const environment = (file) =>
  Object.fromEntries(
    readFileSync(file, "utf8")
      .split("\n")
      .filter((line) => line && !line.startsWith("#") && line.includes("="))
      .map((line) => {
        const split = line.indexOf("=");
        return [line.slice(0, split), line.slice(split + 1).trim()];
      }),
  );

test("the production Firebase auth helper uses the custom hostname, not a URL", () => {
  const env = environment(".env.production");
  expect(env.VITE_FIREBASE_PROJECT_ID).toBe("rngdle-infinite-jg");
  expect(env.VITE_FIREBASE_AUTH_DOMAIN).toBe("auth.jaime-gaming.com");
  expect(
    new URL(`https://${env.VITE_FIREBASE_AUTH_DOMAIN}/__/auth/handler`).href,
  ).toBe("https://auth.jaime-gaming.com/__/auth/handler");
  expect(environment(".env.example").VITE_FIREBASE_AUTH_DOMAIN).toBe(
    env.VITE_FIREBASE_AUTH_DOMAIN,
  );
});

test("browser test mode remains isolated from production Firebase", () => {
  const env = loadEnv("test", process.cwd(), "VITE_");
  expect(env.VITE_FIREBASE_API_KEY || "").toBe("");
  expect(env.VITE_REQUIRE_CLOUD_ACCOUNT).toBe("false");
});
