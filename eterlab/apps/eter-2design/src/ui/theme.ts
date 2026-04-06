// eter-2design — Theme management (light/dark)
// ----------------------------------------------

import { THEME_KEY } from "../state/defaults";
import { themeToggle } from "./dom";

export function applyTheme(mode: "light" | "dark") {
  const dark = mode === "dark";
  document.body.classList.toggle("theme-dark", dark);
  if (themeToggle) {
    themeToggle.textContent = dark ? "☾" : "☀";
    themeToggle.setAttribute("aria-pressed", dark ? "true" : "false");
  }
  try {
    localStorage.setItem(THEME_KEY, mode);
  } catch (_e) {}
}

export function initTheme() {
  let mode: string = "light";
  try {
    mode = localStorage.getItem(THEME_KEY) || "light";
  } catch (_e) {}
  // respect OS preference only if user never chose
  if (!mode) {
    mode =
      window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
  }
  applyTheme(mode as "light" | "dark");
  themeToggle?.addEventListener("click", () => {
    const next = document.body.classList.contains("theme-dark") ? "light" : "dark";
    applyTheme(next);
  });
}
