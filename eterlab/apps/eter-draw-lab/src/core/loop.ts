// eter-draw-lab — resize handler + render loop

import { observeSize } from "@shared/dom/observe-size";
import { canvas, overlay, statusText } from "../ui/dom";
import { renderer, camera, composer, fxaaPass, orbit } from "./scene";
import { resizeOverlay, drawOverlayAll } from "./draw";

// ── Resize ────────────────────────────────────────
export function resize() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  composer.setSize(w, h);
  fxaaPass.material.uniforms["resolution"].value.set(
    1 / (w * renderer.getPixelRatio()),
    1 / (h * renderer.getPixelRatio()),
  );
  overlay.style.width = w + "px";
  overlay.style.height = h + "px";
  resizeOverlay();
  statusText.textContent = `WebGL: OK | ${w}×${h}`;
  drawOverlayAll();
}

// ── Loop ──────────────────────────────────────────
function frame() {
  orbit.update();
  composer.render();
  requestAnimationFrame(frame);
}

export function startLoop() {
  observeSize(canvas, resize);
  resize();
  frame();
}
