// Render checks for the Settings wardrobe: filters, equip, and the locked view.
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

  check(
    (host.textContent ?? "").includes(celestial[0].name),
    "the equipped aura is named on the page",
  );
  const slots = host.querySelectorAll(".wardrobe-slot");
  check(
    slots.length === 4,
    `three auras plus Original render (${slots.length})`,
  );
  check(
    host.querySelectorAll(".wardrobe-slot.is-equipped").length === 1,
    "exactly one slot is marked equipped",
  );

  const collectionButtons = host.querySelectorAll(
    ".wardrobe-collections button",
  );
  check(
    collectionButtons.length === 3,
    "the filter row lists All plus the two owned collections",
  );
  check(
    /All\s*3/.test(collectionButtons[0]?.textContent ?? ""),
    "the All filter counts owned auras",
  );

  act(() => collectionButtons[1]?.click());
  await settle();
  const filtered = host.querySelectorAll(".wardrobe-slot");
  check(
    filtered.length === 3,
    "a collection filter narrows the grid to that family",
  );

  // Clear the filter, then equip something else.
  act(() => buttonByText(host, /^All/)?.click());
  await settle();
  const target = [...host.querySelectorAll(".wardrobe-slot")].find((slot) =>
    /RNGmas|Battle Pass|Celestial|Elemental|Machine|Void|Randomness/.test(
      slot.textContent ?? "",
    ),
  );
  const pick = [...host.querySelectorAll(".wardrobe-slot")][2];
  act(() => pick.click());
  await settle();
  check(
    action?.type === "equip",
    `clicking a slot equips it (got ${action?.type ?? "nothing"})`,
  );
  check(!!target, "owned slots show their collection name");

  // Search narrows by aura name.
  const input = host.querySelector('input[type="search"]');
  const setValue = Object.getOwnPropertyDescriptor(
    Object.getPrototypeOf(input),
    "value",
  ).set;
  act(() => {
    setValue.call(input, "zzzz-nothing");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  check(input.value === "zzzz-nothing", "the search box accepts typing");
  await settle();
  check(
    host.querySelectorAll(".wardrobe-slot").length === 1,
    "an empty search leaves only the Original slot",
  );
  check(
    (host.textContent ?? "").includes("No auras match this search"),
    "an empty search says so",
  );

  act(() => root.unmount());

  // The catalogue view must show what is missing, disabled.
  const catalogue = mount(
    <AuraWardrobe
      progress={{ owned: [celestial[0].id], equipped: "none" }}
      onAction={async () => ({ ok: true })}
      navigate={() => {}}
      notify={() => {}}
    />,
  );
  await settle();
  const toggle = buttonByText(catalogue.host, /Show the \d+ not owned/);
  check(!!toggle, "the wardrobe offers the not-owned catalogue");
  act(() => toggle?.click());
  await settle();
  const locked = catalogue.host.querySelectorAll(".wardrobe-slot.is-locked");
  check(
    locked.length === auraProducts.length - 1,
    `the catalogue marks every unowned aura locked (${locked.length})`,
  );
  check(
    [...locked].every((slot) => slot.disabled),
    "locked auras cannot be equipped",
  );
  check(
    (catalogue.host.textContent ?? "").includes("Not owned"),
    "locked slots say they are not owned",
  );
  act(() => catalogue.root.unmount());

  return results;
}
