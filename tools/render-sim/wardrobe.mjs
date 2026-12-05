// Render checks for the Settings wardrobe: it previews owned looks only, never
// lists what the player has not earned, and equipping is the only change.
import React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react";
import AuraWardrobe from "../../src/components/AuraWardrobe.jsx";
import { auraProducts } from "../../src/shop-data.js";

const results = [];
function check(ok, label) {
  results.push({ ok, label });
  console.log(`   ${ok ? "PASS" : "FAIL"} ${label}`);
}

const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10));
  });

function mount(element) {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  act(() => root.render(element));
  return { root, host };
}

const buttonByText = (host, pattern) =>
  [...host.querySelectorAll("button")].find((button) =>
    pattern.test(button.textContent?.trim() ?? ""),
  );

export async function run() {
  const celestial = auraProducts.filter((a) => a.family === "celestial");
  const owned = [celestial[0].id, celestial[1].id, "pass-snowglobe"];
  const unowned = auraProducts.find((a) => !owned.includes(a.id));
  let action = null;

  const { root, host } = mount(
    <AuraWardrobe
      progress={{ owned, equipped: celestial[0].id }}
      onAction={async (next) => {
        action = next;
        return { ok: true };
      }}
      navigate={() => {}}
      notify={() => {}}
    />,
  );
  await settle();

  const looks = host.querySelectorAll(".wardrobe-look");
  check(
    looks.length === 4,
    `Original plus the three owned looks (${looks.length})`,
  );
  check(
    (host.textContent ?? "").includes(celestial[0].name),
    "the equipped look is named on the page",
  );

  // No spoilers: nothing the player does not own may be named here.
  check(
    !(host.textContent ?? "").includes(unowned.name),
    `an unowned look (${unowned.name}) is not revealed`,
  );
  for (const word of ["Not owned", "locked", "Catalogue", "Show the"])
    check(
      !(host.textContent ?? "").includes(word),
      `no "${word}" wording leaks the catalogue`,
    );
  check(
    host.querySelectorAll(".wardrobe-look.is-locked").length === 0,
    "no locked placeholders are rendered",
  );

  // The preview stage shows a sample roll wearing the selected look.
  const stage = host.querySelector(".wardrobe-stage");
  check(!!stage, "the preview stage is rendered");
  check(
    !!stage?.querySelector(".number-box"),
    "the stage shows a number box, not just text",
  );

  const tiers = host.querySelectorAll(".wardrobe-tiers button");
  check(
    tiers.length === 7,
    `seven sample rarities are offered (${tiers.length})`,
  );
  check(
    tiers[0]?.getAttribute("aria-pressed") === "false",
    "rarities are a single-choice group",
  );

  // Selecting a look updates the stage title without equipping it.
  const snowglobe = [...host.querySelectorAll(".wardrobe-look")].find((look) =>
    /Snowglobe/.test(look.textContent ?? ""),
  );
  act(() => snowglobe?.click());
  await settle();
  check(
    (host.textContent ?? "").includes("PREVIEW"),
    "the stage is labelled as a preview",
  );
  check(action === null, "selecting a look changes nothing");

  const equipButton = buttonByText(host, /Equip this look/);
  check(!!equipButton, "the selected look offers an equip action");
  act(() => equipButton?.click());
  await settle();
  check(
    action?.type === "equip",
    `equipping reaches the reducer (got ${action?.type ?? "nothing"})`,
  );
  check(
    action?.id === "pass-snowglobe",
    `the selected look is the one equipped (got ${action?.id ?? "none"})`,
  );

  // Original is a look too, and it equips "none".
  action = null;
  const original = [...host.querySelectorAll(".wardrobe-look")].find((look) =>
    /Original/.test(look.textContent ?? ""),
  );
  act(() => original?.click());
  await settle();
  const equipOriginal = buttonByText(host, /Equip this look/);
  check(
    !!equipOriginal,
    `selecting Original offers the equip action (title: ${host.querySelector(".wardrobe-stage-copy h3")?.textContent})`,
  );
  act(() => equipOriginal?.click());
  await settle();
  check(
    action?.type === "equip" && action?.id === "none",
    `Original equips as none (got ${action?.type ?? "nothing"}:${action?.id ?? "none"})`,
  );

  check(
    (host.textContent ?? "").includes("nothing is spoiled"),
    "the panel states that nothing is spoiled",
  );

  act(() => root.unmount());

  // A player with no looks gets the short empty state, not a blank grid.
  const empty = mount(
    <AuraWardrobe
      progress={{ owned: [], equipped: "none" }}
      onAction={async () => ({ ok: true })}
      navigate={() => {}}
      notify={() => {}}
    />,
  );
  await settle();
  check(
    empty.host.querySelectorAll(".wardrobe-grid").length === 0,
    "no grid is rendered with nothing owned",
  );
  check(
    (empty.host.textContent ?? "").includes("shopping") ||
      (empty.host.textContent ?? "").includes("shop"),
    "the empty state points at the shop",
  );
  act(() => empty.root.unmount());

  return results;
}
