// eter-2design — Main orchestrator (procedural init)
// ============================================================
// Entry point: wires all modules together in the correct order.
// Imports trigger side-effects (WebGL compile, DOM lookups, etc.)
// ============================================================

// 1) Styles
import "./styles/base.css";

// 2) State — load persisted session before anything else
import { loadState } from "./state/defaults";
loadState();

// 3) Core — GL context + programs (side effects: compiles shaders)
import "./core/renderer";

// 4) Textures — creates FBO / textures (depends on renderer)
import "./core/textures";

// 5) Image — placeholder, upload pipeline
import { initPlaceholder, setResizeCallback } from "./core/image";

// 6) UI — theme, sliders, buttons
import { initTheme } from "./ui/theme";
import {
  setupFxRows,
  renderSliders,
  syncCheckboxes,
  ensureFormIds,
  tagFormFields,
  initSettingsAccordion,
  bindToggleListeners,
} from "./ui/sliders";
import { bindButtons } from "./ui/buttons";

// 7) Loop
import { startLoop, resize } from "./core/loop";

// 8) Sidebar toggle
import { initSidebarToggle } from "@shared/ui/sidebar-toggle";

// ---- Wire resize callback to image module (breaks circular dep) ----
setResizeCallback(resize);

// ---- Init UI ----
initTheme();
setupFxRows();
renderSliders();
syncCheckboxes();
ensureFormIds();
tagFormFields();
initSettingsAccordion();
bindToggleListeners();
bindButtons();

// ---- Init sidebar toggle ----
initSidebarToggle();

// ---- Init image (placeholder) ----
initPlaceholder();

// ---- Start render loop ----
startLoop();
