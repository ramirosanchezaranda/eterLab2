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
import { matColorEl, emColorEl } from "./ui/dom";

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

window.addEventListener("resize", () => resize());
resize();
loop();
