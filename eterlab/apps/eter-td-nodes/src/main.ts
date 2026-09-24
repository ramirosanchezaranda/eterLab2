// ── ETER TD Nodes — Orquestador ──

import "./styles/base.css";

import { refreshRenderUI, refreshBGUI, setOnResize } from "./ui/sliders";
import { refreshMaterialUI } from "./ui/material";
import { bindControls } from "./ui/controls";
import { initNodes, applyGlobalMode, resize, loop } from "./core/post";
import {
  setOnSelectionChange,
  refreshLayers,
  setupSelectionPicking,
  addSphere,
} from "./core/objects";
import { canvas, matColorEl, emColorEl } from "./ui/dom";
import { observeSize } from "@shared/dom/observe-size";
import { initSidebarToggle } from "@shared/ui/sidebar-toggle";

setOnResize(() => resize());
setOnSelectionChange(() => refreshMaterialUI());

bindControls();
setupSelectionPicking();

initNodes();
refreshLayers();
refreshMaterialUI();
refreshRenderUI();
refreshBGUI();
applyGlobalMode();

// default object
addSphere(matColorEl.value, emColorEl.value);

// Sidebar toggle
initSidebarToggle();

observeSize(canvas, resize);
resize();
loop();
