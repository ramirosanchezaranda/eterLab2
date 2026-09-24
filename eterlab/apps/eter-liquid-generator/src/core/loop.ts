// ── Resize + render loop ──

import { observeSize } from "@shared/dom/observe-size";
import { Clock } from "three";
import { params } from "../state/params";
import { canvas, overlay, statusText } from "../ui/dom";
import { renderer, scene, cam, uniforms } from "./renderer";
import { pushPinsToUniforms, drawOverlay } from "./pins";

// ── Resize ──
let needsResize = true;

export function requestResize(): void {
  needsResize = true;
}

function resize(): void {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  renderer.setPixelRatio(Math.min(3.0, Math.max(0.5, params.renderQuality)));
  renderer.setSize(w, h, false);

  // overlay en sync
  overlay.width = Math.floor(w * renderer.getPixelRatio());
  overlay.height = Math.floor(h * renderer.getPixelRatio());
  overlay.style.width = w + "px";
  overlay.style.height = h + "px";

  uniforms.uRes.value.set(w, h);
  statusText.textContent = `WebGL: OK | ${w}×${h} | DPR ${renderer.getPixelRatio().toFixed(2)}`;

  needsResize = false;
}

observeSize(canvas, requestResize);
requestResize();

// ── Clock ──
const clock = new Clock();
let tAcc = 0;

// ── Loop principal ──
export function loop(): void {
  if (needsResize) resize();

  const dt = clock.getDelta();
  if (!params.paused) tAcc += dt;
  uniforms.uTime.value = tAcc;

  pushPinsToUniforms();
  renderer.render(scene, cam);
  drawOverlay();

  requestAnimationFrame(loop);
}
