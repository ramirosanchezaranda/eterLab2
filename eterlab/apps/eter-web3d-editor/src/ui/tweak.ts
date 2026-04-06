/**
 * Tweak rápido de parámetros con Shift+drag
 */

import * as THREE from "three";
import { selected } from "../core/selection";
import { firstPhysicalMaterial } from "./addSlider";
import { refreshMaterialUI } from "./material";
import { refreshPostUI } from "./post";

let tweaking = false;
let lastX = 0;
let lastY = 0;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function initTweakControls(
  canvas: HTMLCanvasElement,
  bloomPass: any,
  caPass: any
) {
  canvas.addEventListener("pointerdown", (e) => {
    if (!e.shiftKey) return;
    tweaking = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener("pointerup", (e) => {
    tweaking = false;
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {}
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!tweaking) return;

    const dx = (e.clientX - lastX) / 260;
    const dy = (e.clientY - lastY) / 260;
    lastX = e.clientX;
    lastY = e.clientY;

    const m = firstPhysicalMaterial(selected) as any;
    if (m) {
      m.roughness = clamp((m.roughness ?? 0.3) + dx, 0, 1);
      if ("transmission" in m) {
        m.transmission = clamp((m.transmission ?? 0) - dy, 0, 1);
      } else {
        m.metalness = clamp((m.metalness ?? 0) - dy, 0, 1);
      }
      m.needsUpdate = true;
      refreshMaterialUI();
    } else {
      bloomPass.strength = clamp(bloomPass.strength + dx, 0, 2.5);
      caPass.uniforms.uAmount.value = clamp(
        caPass.uniforms.uAmount.value - dy * 0.002,
        0,
        0.01
      );
      refreshPostUI();
    }
  });

  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!e.shiftKey) return;
      e.preventDefault();
      const delta = Math.sign(e.deltaY) * 0.06;
      bloomPass.strength = clamp(bloomPass.strength - delta, 0, 2.5);
      refreshPostUI();
    },
    { passive: false }
  );

  console.log('✅ Tweak controls initialized');
}