// ── ETER Typografy — Orquestador ──

import "./styles/base.css";

import { Clock } from "three";

import { canvas, statusText } from "./ui/dom";
import { bindControls } from "./ui/controls";
import {
  refreshAllUI,
  refreshTextUI,
  refreshMaterialUI,
  refreshPostUI,
  applyBG,
} from "./ui/panels";
import { setOnSelectionChange, setupSelectionPicking, addGlassCard } from "./core/objects";
import { addMetaballs, updateMetaballs } from "./core/metaballs";
import { updateLiquidUniforms } from "./core/materials";
import { composer, grainPass, resizePost } from "./core/post";
import { scene, camera, renderer, orbit } from "./core/scene";
import { appState } from "./state/app";
import { observeSize } from "@shared/dom/observe-size";
import { initSidebarToggle } from "@shared/ui/sidebar-toggle";

setOnSelectionChange(() => {
  refreshMaterialUI();
  refreshTextUI();
  refreshPostUI();
});

bindControls();
setupSelectionPicking();

applyBG();
addMetaballs();
addGlassCard();
refreshAllUI();

// Sidebar toggle
initSidebarToggle();

function resize(): void {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  resizePost(w, h);
  statusText.textContent = `WebGL: OK | ${w}×${h}`;
}
observeSize(canvas, resize);
resize();

const clock = new Clock();

function loop(): void {
  orbit.update();
  const tNow = clock.getElapsedTime();
  if (!appState.paused) appState.frozenTime = tNow;
  const t = appState.paused ? appState.frozenTime : tNow;
  grainPass.uniforms.uTime.value = t;
  updateLiquidUniforms(scene, t);
  updateMetaballs(t);
  composer.render();
  requestAnimationFrame(loop);
}
loop();
