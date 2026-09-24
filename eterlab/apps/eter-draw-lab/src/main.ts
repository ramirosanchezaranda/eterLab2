// eter-draw-lab — modular Vite entry point (orchestrator)

import "./styles/base.css";

// ── Core setup (side-effect imports init renderer, scene, lights, controls, post) ──
import "./core/scene";

// ── Wire callbacks before any UI init ───────────────
import {
  setRefreshAllUI,
  addSphere,
  refreshLayers,
  setToolMode,
  setDrawCallbacks,
} from "./core/objects";
import { setPresetsRefreshAllUI, renderPresetList } from "./core/presets";
import { refreshAllUI } from "./ui/sliders";
import { clearOverlay, drawOverlayAll, resetDragPoint } from "./core/draw";
import { bindButtons } from "./ui/buttons";
import { startLoop } from "./core/loop";

// ── Sidebar toggle ──────────────────────────────────
import { initSidebarToggle } from "@shared/ui/sidebar-toggle";

// Inject refreshAllUI callback into modules that need it
setRefreshAllUI(refreshAllUI);
setPresetsRefreshAllUI(refreshAllUI);

// Inject draw overlay callbacks into objects module (tool mode needs them)
setDrawCallbacks(clearOverlay, drawOverlayAll, resetDragPoint);

// ── Init ──────────────────────────────────────────
addSphere();
refreshLayers();
refreshAllUI();
setToolMode("select");
bindButtons();
renderPresetList();
initSidebarToggle();
startLoop();
