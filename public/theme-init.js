(() => {
  const key = "rng-theme";
  const allowed = new Set([
    "light",
    "dark",
    "system",
    "season-3-pass",
    "rngmas-frost",
  ]);
  let saved = null;
  try {
    saved = window.localStorage.getItem(key);
  } catch {}
  if (!saved) {
    try {
      saved = window.sessionStorage.getItem(key);
    } catch {}
  }
  if (!saved && typeof document.cookie === "string") {
    const match = document.cookie.match(/(?:^|;\s*)rng-theme=([^;]+)/);
    if (match) {
      try {
        saved = decodeURIComponent(match[1]);
      } catch {}
    }
  }
  const choice = allowed.has(saved) ? saved : "light";
  const prefersDark = Boolean(
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches,
  );
  let resolved = "light";
  if (choice === "dark") resolved = "dark";
  else if (choice === "system") resolved = prefersDark ? "dark" : "light";
  else if (choice === "rngmas-frost") resolved = "dark";
  else if (choice === "season-3-pass") {
    const now = Date.now();
    const start = Date.UTC(2027, 0, 3, 0, 0, 0);
    const end = Date.UTC(2027, 0, 30, 0, 0, 0);
    if (now >= start && now < end) {
      resolved = "dark";
      document.documentElement.dataset.passTheme = choice;
      document.documentElement.style.setProperty("--season-accent", "#ff9f1c");
    } else {
      resolved = prefersDark ? "dark" : "light";
    }
  }
  document.documentElement.dataset.theme = resolved;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute(
      "content",
      choice === "season-3-pass" && document.documentElement.dataset.passTheme
        ? "#130f0a"
        : resolved === "dark"
          ? "#101317"
          : "#fafafa",
    );
  }
})();
