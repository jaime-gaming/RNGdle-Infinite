import { seedWinterSandbox } from "./winter-sandbox-seed.js";
import { gameNow } from "../src/game-clock.js";

if (
  import.meta.env.DEV &&
  import.meta.env.MODE === "test" &&
  import.meta.env.VITE_WINTER_SANDBOX === "true"
) {
  try {
    seedWinterSandbox(localStorage, gameNow());
  } catch (error) {
    console.warn(
      "The sandbox profile could not be created on this device.",
      error,
    );
  }
}
await import("../src/main.jsx");
