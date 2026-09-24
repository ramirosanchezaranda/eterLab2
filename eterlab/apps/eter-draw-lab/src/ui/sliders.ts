// eter-draw-lab — slider helper + refresh UI functions

import type * as THREE from "three";
import {
  slidersMat,
  slidersDof,
  slidersLight,
  slidersExtrude,
  slidersSmooth,
  matColorEl,
  bgColorEl,
  smoothOnEl,
} from "./dom";
import { selected } from "../core/objects";
import {
  scene,
  backPlate,
  dof,
  bokehPass,
  key,
  fill,
  rim,
  amb,
  shadowCatcherMat,
} from "../core/scene";
import { firstPhysicalMaterial } from "../core/materials";
import { draw, drawOverlayAll } from "../core/draw";

interface SliderConfig {
  label: string;
  min: number;
  max: number;
  step: number;
  get: () => number;
  set: (v: number) => void;
  fmt?: (v: number) => string;
}

// ── Generic slider builder ────────────────────────
export function addSlider(
  container: HTMLElement,
  { label, min, max, step, get, set, fmt = (v) => v.toFixed(2) }: SliderConfig,
) {
  const wrap = document.createElement("div");
  wrap.className = "slider";
  const meta = document.createElement("div");
  meta.className = "meta";
  const k = document.createElement("div");
  k.className = "k";
  k.textContent = label;
  const v = document.createElement("div");
  v.className = "v";
  v.textContent = fmt(get());
  meta.append(k, v);
  const r = document.createElement("input");
  r.type = "range";
  r.min = String(min);
  r.max = String(max);
  r.step = String(step);
  r.value = String(get());
  r.oninput = () => {
    set(parseFloat(r.value));
    v.textContent = fmt(get());
  };
  wrap.append(meta, r);
  container.appendChild(wrap);
}

// ── Refresh functions ─────────────────────────────
export function refreshMaterialUI() {
  slidersMat.innerHTML = "";
  const m = firstPhysicalMaterial(selected) as THREE.MeshPhysicalMaterial | null;
  if (!m) {
    slidersMat.innerHTML = `<div class="hint">Seleccioná un mesh para editar material.</div>`;
    return;
  }

  matColorEl.value = "#" + m.color.getHexString();

  addSlider(slidersMat, {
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
  addSlider(slidersMat, {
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
  addSlider(slidersMat, {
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
  addSlider(slidersMat, {
    label: "Clearcoat",
    min: 0,
    max: 1,
    step: 0.01,
    get: () => m.clearcoat ?? 0,
    set: (v) => {
      m.clearcoat = v;
      m.needsUpdate = true;
    },
  });
  addSlider(slidersMat, {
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
  addSlider(slidersMat, {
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
  addSlider(slidersMat, {
    label: "IOR",
    min: 1,
    max: 1.8,
    step: 0.001,
    get: () => m.ior ?? 1.45,
    set: (v) => {
      m.ior = v;
      m.needsUpdate = true;
    },
    fmt: (v) => v.toFixed(3),
  });
}

export function refreshDofUI() {
  slidersDof.innerHTML = "";
  addSlider(slidersDof, {
    label: "Focus",
    min: 1,
    max: 20,
    step: 0.01,
    get: () => dof.focus,
    set: (v) => {
      dof.focus = v;
      bokehPass.materialBokeh.uniforms.focus.value = v;
    },
  });
  addSlider(slidersDof, {
    label: "Aperture",
    min: 0.0001,
    max: 0.01,
    step: 0.0001,
    get: () => dof.aperture,
    set: (v) => {
      dof.aperture = v;
      bokehPass.materialBokeh.uniforms.aperture.value = v;
    },
    fmt: (v) => v.toFixed(4),
  });
  addSlider(slidersDof, {
    label: "Max Blur",
    min: 0.0,
    max: 0.02,
    step: 0.0001,
    get: () => dof.maxblur,
    set: (v) => {
      dof.maxblur = v;
      bokehPass.materialBokeh.uniforms.maxblur.value = v;
    },
    fmt: (v) => v.toFixed(4),
  });
}

export function refreshLightUI() {
  slidersLight.innerHTML = "";
  addSlider(slidersLight, {
    label: "Key Intensity",
    min: 0,
    max: 6,
    step: 0.01,
    get: () => key.intensity,
    set: (v) => (key.intensity = v),
  });
  addSlider(slidersLight, {
    label: "Fill Intensity",
    min: 0,
    max: 4,
    step: 0.01,
    get: () => fill.intensity,
    set: (v) => (fill.intensity = v),
  });
  addSlider(slidersLight, {
    label: "Rim Intensity",
    min: 0,
    max: 4,
    step: 0.01,
    get: () => rim.intensity,
    set: (v) => (rim.intensity = v),
  });
  addSlider(slidersLight, {
    label: "Ambient",
    min: 0,
    max: 1,
    step: 0.01,
    get: () => amb.intensity,
    set: (v) => (amb.intensity = v),
  });
  addSlider(slidersLight, {
    label: "Shadow Darkness",
    min: 0,
    max: 1,
    step: 0.01,
    get: () => shadowCatcherMat.opacity,
    set: (v) => (shadowCatcherMat.opacity = v),
  });
}

export function refreshExtrudeUI() {
  slidersExtrude.innerHTML = "";
  addSlider(slidersExtrude, {
    label: "Depth",
    min: 0.02,
    max: 1.2,
    step: 0.01,
    get: () => draw.depth,
    set: (v) => (draw.depth = v),
  });
  addSlider(slidersExtrude, {
    label: "Bevel",
    min: 0.0,
    max: 0.25,
    step: 0.005,
    get: () => draw.bevel,
    set: (v) => (draw.bevel = v),
    fmt: (v) => v.toFixed(3),
  });
  addSlider(slidersExtrude, {
    label: "Bevel Segments",
    min: 0,
    max: 8,
    step: 1,
    get: () => draw.bevelSegments,
    set: (v) => (draw.bevelSegments = v),
    fmt: (v) => Math.round(v) + "",
  });
  addSlider(slidersExtrude, {
    label: "Steps",
    min: 1,
    max: 6,
    step: 1,
    get: () => draw.steps,
    set: (v) => (draw.steps = v),
    fmt: (v) => Math.round(v) + "",
  });
}

export function refreshSmoothUI() {
  slidersSmooth.innerHTML = "";
  addSlider(slidersSmooth, {
    label: "Tension",
    min: 0,
    max: 1,
    step: 0.01,
    get: () => draw.smoothTension,
    set: (v) => {
      draw.smoothTension = v;
      drawOverlayAll();
    },
  });
  addSlider(slidersSmooth, {
    label: "Samples",
    min: 40,
    max: 360,
    step: 1,
    get: () => draw.smoothSamples,
    set: (v) => {
      draw.smoothSamples = v;
      drawOverlayAll();
    },
    fmt: (v) => Math.round(v) + "",
  });
}

// ── Master refresh ────────────────────────────────
export function refreshAllUI() {
  refreshMaterialUI();
  refreshDofUI();
  refreshLightUI();
  refreshExtrudeUI();
  refreshSmoothUI();
  smoothOnEl.checked = !!draw.smoothEnabled;
}

// ── Input listeners (color / smooth toggle / bg) ──
matColorEl.addEventListener("input", () => {
  const m = firstPhysicalMaterial(selected) as THREE.MeshPhysicalMaterial | null;
  if (!m) return;
  m.color.set(matColorEl.value);
  m.needsUpdate = true;
});

bgColorEl.addEventListener("input", () => {
  (scene.background as THREE.Color).set(bgColorEl.value);
  (backPlate.material as THREE.MeshStandardMaterial).color.set(bgColorEl.value);
});

smoothOnEl.addEventListener("change", () => {
  draw.smoothEnabled = !!smoothOnEl.checked;
  drawOverlayAll();
});
