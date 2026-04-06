// ARCHIVO CORREGIDO: apps/eter-web3d-editor/src/ui/background.ts
// Cambios:
// 1. Prefijado parámetro _renderer no usado en initBGHandlers

import * as THREE from "three";
import { addSlider } from "./addSlider";
import { slidersBG, bgColorEl, accentColorEl } from "./dom";

// Debes importar o recibir estas referencias desde el contexto principal
// scene, ground, keyL, fillL, ambL, renderer

export const bg = { exposure: 1.0, lightIntensity: 1.0 };

export function applyBG(
  scene: THREE.Scene,
  ground: THREE.Mesh,
  keyL: THREE.DirectionalLight,
  fillL: THREE.DirectionalLight,
  ambL: THREE.AmbientLight,
  renderer: THREE.WebGLRenderer,
) {
  scene.background = new THREE.Color(bgColorEl.value);
  (ground.material as THREE.MeshStandardMaterial).color.set(bgColorEl.value);

  const ac = new THREE.Color(accentColorEl.value);
  keyL.color = ac.clone().lerp(new THREE.Color(0xffffff), 0.65);
  fillL.color = ac.clone().lerp(new THREE.Color(0xffffff), 0.8);

  keyL.intensity = 1.25 * bg.lightIntensity;
  fillL.intensity = 0.65 * bg.lightIntensity;
  ambL.intensity = 0.35 * bg.lightIntensity;

  renderer.toneMappingExposure = bg.exposure;
}

export function setupBGEvents(
  scene: THREE.Scene,
  ground: THREE.Mesh,
  keyL: THREE.DirectionalLight,
  fillL: THREE.DirectionalLight,
  ambL: THREE.AmbientLight,
  renderer: THREE.WebGLRenderer,
) {
  const handler = () => applyBG(scene, ground, keyL, fillL, ambL, renderer);
  bgColorEl.addEventListener("input", handler);
  accentColorEl.addEventListener("input", handler);
}

export function refreshBGUI() {
  slidersBG.innerHTML = "";
  addSlider(slidersBG, {
    label: "Exposure",
    tip: "Exposición global (brillo) del render (tone mapping).",
    min: 0.2,
    max: 2.0,
    step: 0.01,
    get: () => bg.exposure,
    set: (v: number) => {
      bg.exposure = v;
    },
    fmt: (v: number) => v.toFixed(2),
  });
  addSlider(slidersBG, {
    label: "Light Intensity",
    tip: "Multiplicador de intensidad de luces de la escena.",
    min: 0.0,
    max: 2.0,
    step: 0.01,
    get: () => bg.lightIntensity,
    set: (v: number) => {
      bg.lightIntensity = v;
    },
    fmt: (v: number) => v.toFixed(2),
  });
}

/**
 * Inicializa los handlers de background
 * Nota: _renderer prefijado porque no se usa en la implementación simplificada actual
 */
export function initBGHandlers(scene: THREE.Scene, _renderer: THREE.WebGLRenderer) {
  // Simplified version - solo conecta los event listeners básicos
  bgColorEl.addEventListener("input", () => {
    scene.background = new THREE.Color(bgColorEl.value);
  });

  accentColorEl.addEventListener("input", () => {
    // Accent color changes will be applied if there are lights
  });

  console.log("✅ Background handlers initialized");
}
