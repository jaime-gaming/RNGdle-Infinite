import { test, expect } from "./helpers/clock.js";
import { waitForApp } from "./helpers/app.js";
import { mockRandom } from "./helpers/random-roll.js";
import { readSavedProgress } from "./helpers/save.js";
import { testProfile } from "./helpers/progress.js";
import { emptyProgress, PROGRESS_KEY } from "../src/progress.js";
import { LOCAL_PLAY_KEY } from "../src/local-play.js";
import { packVaultSave } from "../src/save-codec.js";

test("an account-required roll is a preview, never enters a later profile save", async ({
  page,
}) => {
  await page.route("**/src/firebase.js*", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: "export const firebaseConfigured = true; export const cloudAccountRequired = true; export const firebaseAuth = null; export const firestoreDb = null;",
    }),
  );
  await mockRandom(page, [1337]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await waitForApp(page);

  await page.getByRole("button", { name: "GENERATE", exact: true }).click();
  await expect(page.locator(".guest-roll-preview")).toContainText(
    "Hey! You need an account to keep this progress.",
  );
  await expect(
    page.locator("article.toast").getByRole("button", {
      name: "Create account",
    }),
  ).toBeVisible();
  await expect(page.locator(".roll-experience")).toHaveAttribute(
    "data-phase",
    "complete",
  );
  await expect(page.locator(".roll-experience")).toHaveAttribute(
    "data-settled",
    "false",
  );
  const beforeProfile = await readSavedProgress(page);
  expect(beforeProfile?.history ?? []).toEqual([]);
  await page
    .locator("article.toast")
    .getByRole("button", { name: "Create account" })
    .click();
  await expect(page).toHaveURL(/\/settings\/cloud-account$/);

  const newProfileSave = packVaultSave(
    JSON.stringify({ ...emptyProgress(), profile: testProfile }),
  );
  await page.evaluate(
    ([key, localPlayKey, save]) => {
      localStorage.setItem(key, save);
      localStorage.setItem(localPlayKey, "1");
    },
    [PROGRESS_KEY, LOCAL_PLAY_KEY, newProfileSave],
  );
  await page.goto("/");
  await waitForApp(page);
  const afterProfile = await readSavedProgress(page);
  expect(afterProfile.profile.username).toBe(testProfile.username);
  expect(afterProfile.history).toEqual([]);
  expect(afterProfile.balance).toBe(0);

  await page.getByRole("button", { name: "GENERATE", exact: true }).click();
  await expect(page.locator(".roll-experience")).toHaveAttribute(
    "data-settled",
    "true",
  );
  await expect
    .poll(
      async () =>
        (await readSavedProgress(page)).history.filter(
          (entry) => entry.type === "roll",
        ).length,
    )
    .toBe(1);
  const savedRolls = (await readSavedProgress(page)).history.filter(
    (entry) => entry.type === "roll",
  );
  expect(savedRolls[0].number).toBe(1337);
});
