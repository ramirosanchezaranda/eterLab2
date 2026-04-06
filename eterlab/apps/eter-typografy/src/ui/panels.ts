// ── Paneles UI: material, text, post, background ──

import * as THREE from "three";
import { MarchingCubes } from "three/addons/objects/MarchingCubes.js";

import {
  slidersMaterial,
  slidersText,
  slidersPost,
  matColorEl,
  emColorEl,
  textValueEl,
  textColorEl,
  bgColorEl,
  accentColorEl,
} from "./dom";
import { addSlider } from "./helpers";
import { getSelected } from "../core/objects";
import { scene, ground, keyL, fillL, ambL } from "../core/scene";
import { bloomPass, caPass, grainPass } from "../core/post";
import { appState } from "../state/app";

function firstPhysicalMaterial(obj: THREE.Object3D | null): THREE.MeshPhysicalMaterial | null {
  if (!obj) return null;
  if (obj instanceof MarchingCubes && (obj as any).material?.isMeshPhysicalMaterial)
    return (obj as any).material;
  let found: THREE.MeshPhysicalMaterial | null = null;
  (obj as any).traverse?.((n: any) => {
    if (found) return;
    if (n.isMesh) {
      const m = Array.isArray(n.material) ? n.material[0] : n.material;
      if (m && m.isMeshPhysicalMaterial) found = m;
    }
  });
  return found;
}

export function refreshMaterialUI(): void {
  slidersMaterial.innerHTML = "";
  const m = firstPhysicalMaterial(getSelected());
  if (!m) {
    slidersMaterial.innerHTML = `<div class="hint">Selecciona un objeto con material editable.</div>`;
    return;
  }

  matColorEl.value = "#" + m.color.getHexString();
  emColorEl.value = "#" + (m.emissive ? m.emissive.getHexString() : "000000");

  addSlider(slidersMaterial, {
    label: "Env Intensity",
    min: 0,
    max: 3,
    step: 0.01,
    get: () => m.envMapIntensity ?? 1,
    set: (v) => {
      m.envMapIntensity = v;
      m.needsUpdate = true;
    },
  });
  addSlider(slidersMaterial, {
    label: "Metalness",
    min: 0,
    max: 1,
    step: 0.01,
    get: () => m.metalness ?? 0,
    set: (v) => {
      m.metalness = v;
      m.needsUpdate = true;
    },
  });
  addSlider(slidersMaterial, {
    label: "Roughness",
    min: 0,
    max: 1,
    step: 0.01,
    get: () => m.roughness ?? 0.3,
    set: (v) => {
      m.roughness = v;
      m.needsUpdate = true;
    },
  });
  addSlider(slidersMaterial, {
    label: "Transmission",
    min: 0,
    max: 1,
    step: 0.01,
    get: () => m.transmission ?? 0,
    set: (v) => {
      m.transmission = v;
      m.needsUpdate = true;
    },
  });
  addSlider(slidersMaterial, {
    label: "Thickness",
    min: 0,
    max: 2,
    step: 0.01,
    get: () => m.thickness ?? 0,
    set: (v) => {
      m.thickness = v;
      m.needsUpdate = true;
    },
  });
  addSlider(slidersMaterial, {
    label: "IOR",
    min: 1,
    max: 1.8,
    step: 0.001,
    get: () => m.ior ?? 1.35,
    set: (v) => {
      m.ior = v;
      m.needsUpdate = true;
    },
    fmt: (v) => v.toFixed(3),
  });

  if ((m as any).userData?._shader) {
    addSlider(slidersMaterial, {
      label: "Liquid Distortion",
      min: 0,
      max: 0.8,
      step: 0.01,
      get: () => appState.liquid.distortion,
      set: (v) => {
        appState.liquid.distortion = v;
      },
    });
    addSlider(slidersMaterial, {
      label: "Liquid Scale",
      min: 0.5,
      max: 10,
      step: 0.01,
      get: () => appState.liquid.scale,
      set: (v) => {
        appState.liquid.scale = v;
      },
    });
    addSlider(slidersMaterial, {
      label: "Liquid Speed",
      min: 0,
      max: 3,
      step: 0.01,
      get: () => appState.liquid.speed,
      set: (v) => {
        appState.liquid.speed = v;
      },
    });
  }
}

export function refreshTextUI(): void {
  slidersText.innerHTML = "";
  const sel = getSelected() as any;
  if (!(sel && sel.userData?._isTextSprite)) {
    slidersText.innerHTML = `<div class="hint">Selecciona un Text para editar.</div>`;
    return;
  }
  const st = sel.userData._textState;

  textValueEl.value = st.text;
  textColorEl.value = st.color;

  addSlider(slidersText, {
    label: "Text Size",
    min: 18,
    max: 140,
    step: 1,
    get: () => st.fontPx,
    set: (v) => {
      st.fontPx = v;
      sel.userData._redraw();
    },
    fmt: (v) => Math.round(v) + "",
  });
  addSlider(slidersText, {
    label: "Padding",
    min: 0,
    max: 90,
    step: 1,
    get: () => st.padding,
    set: (v) => {
      st.padding = v;
      sel.userData._redraw();
    },
    fmt: (v) => Math.round(v) + "",
  });
  addSlider(slidersText, {
    label: "Radius",
    min: 0,
    max: 120,
    step: 1,
    get: () => st.radius,
    set: (v) => {
      st.radius = v;
      sel.userData._redraw();
    },
    fmt: (v) => Math.round(v) + "",
  });
  addSlider(slidersText, {
    label: "BG Alpha",
    min: 0,
    max: 0.9,
    step: 0.01,
    get: () => st.bgAlpha,
    set: (v) => {
      st.bgAlpha = v;
      sel.userData._redraw();
    },
    fmt: (v) => v.toFixed(2),
  });
}

export function refreshPostUI(): void {
  slidersPost.innerHTML = "";
  addSlider(slidersPost, {
    label: "Bloom Strength",
    min: 0,
    max: 2.5,
    step: 0.01,
    get: () => bloomPass.strength,
    set: (v) => {
      bloomPass.strength = v;
    },
  });
  addSlider(slidersPost, {
    label: "Bloom Radius",
    min: 0,
    max: 1.5,
    step: 0.01,
    get: () => bloomPass.radius,
    set: (v) => {
      bloomPass.radius = v;
    },
  });
  addSlider(slidersPost, {
    label: "Chromatic",
    min: 0,
    max: 0.01,
    step: 0.0001,
    get: () => caPass.uniforms.uAmount.value,
    set: (v) => {
      caPass.uniforms.uAmount.value = v;
    },
    fmt: (v) => v.toFixed(4),
  });
  addSlider(slidersPost, {
    label: "Grain",
    min: 0,
    max: 0.1,
    step: 0.001,
    get: () => grainPass.uniforms.uAmount.value,
    set: (v) => {
      grainPass.uniforms.uAmount.value = v;
    },
    fmt: (v) => v.toFixed(3),
  });
}

export function applyBG(): void {
  scene.background = new THREE.Color(bgColorEl.value);
  (ground.material as THREE.MeshStandardMaterial).color.set(bgColorEl.value);

  const ac = new THREE.Color(accentColorEl.value);
  keyL.color = ac.clone().lerp(new THREE.Color(0xffffff), 0.6);
  fillL.color = ac.clone().lerp(new THREE.Color(0xffffff), 0.75);

  keyL.intensity = 1.4;
  fillL.intensity = 0.7;
  ambL.intensity = 0.25;
}

export function refreshAllUI(): void {
  refreshMaterialUI();
  refreshTextUI();
  refreshPostUI();
  applyBG();
}
