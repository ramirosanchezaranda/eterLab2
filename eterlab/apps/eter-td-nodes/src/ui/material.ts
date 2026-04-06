// ── UI de Material PBR ──

import { slidersMat, matColorEl, emColorEl } from "./dom";
import { addSlider } from "./helpers";
import { firstEditableMaterial, getSelected } from "../core/objects";

export function refreshMaterialUI(): void {
  slidersMat.innerHTML = "";
  const m = firstEditableMaterial(getSelected());
  if (!m) {
    slidersMat.innerHTML = `<div class="hint">Seleccioná un Mesh con material PBR.</div>`;
    return;
  }
  matColorEl.value = "#" + m.color.getHexString();
  emColorEl.value = "#" + m.emissive.getHexString();

  addSlider(slidersMat, {
    label: "Env Intensity",
    tip: "Cuánta energía aporta el environment (reflejos).",
    min: 0,
    max: 3,
    step: 0.01,
    get: () => m.envMapIntensity ?? 1,
    set: (v) => {
      m.envMapIntensity = v;
      m.needsUpdate = true;
    },
    fmt: (v) => v.toFixed(2),
  });
  addSlider(slidersMat, {
    label: "Metalness",
    tip: "Metalness del PBR (0 dieléctrico, 1 metal).",
    min: 0,
    max: 1,
    step: 0.01,
    get: () => m.metalness ?? 0,
    set: (v) => {
      m.metalness = v;
      m.needsUpdate = true;
    },
    fmt: (v) => v.toFixed(2),
  });
  addSlider(slidersMat, {
    label: "Roughness",
    tip: "Rugosidad (más alto = más matte).",
    min: 0,
    max: 1,
    step: 0.01,
    get: () => m.roughness ?? 0.2,
    set: (v) => {
      m.roughness = v;
      m.needsUpdate = true;
    },
    fmt: (v) => v.toFixed(2),
  });
  addSlider(slidersMat, {
    label: "Transmission",
    tip: "Transparencia física (vidrio).",
    min: 0,
    max: 1,
    step: 0.01,
    get: () => m.transmission ?? 0,
    set: (v) => {
      m.transmission = v;
      m.needsUpdate = true;
    },
    fmt: (v) => v.toFixed(2),
  });
  addSlider(slidersMat, {
    label: "Thickness",
    tip: "Espesor del vidrio (afecta refracción/absorción).",
    min: 0,
    max: 2,
    step: 0.01,
    get: () => m.thickness ?? 0,
    set: (v) => {
      m.thickness = v;
      m.needsUpdate = true;
    },
    fmt: (v) => v.toFixed(2),
  });
  addSlider(slidersMat, {
    label: "IOR",
    tip: "Índice de refracción del material (1.0–1.8 típicamente).",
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
  addSlider(slidersMat, {
    label: "Clearcoat",
    tip: "Capa transparente extra (tipo barniz).",
    min: 0,
    max: 1,
    step: 0.01,
    get: () => m.clearcoat ?? 0,
    set: (v) => {
      m.clearcoat = v;
      m.needsUpdate = true;
    },
    fmt: (v) => v.toFixed(2),
  });
  addSlider(slidersMat, {
    label: "CC Roughness",
    tip: "Rugosidad del clearcoat (barniz).",
    min: 0,
    max: 1,
    step: 0.01,
    get: () => m.clearcoatRoughness ?? 0,
    set: (v) => {
      m.clearcoatRoughness = v;
      m.needsUpdate = true;
    },
    fmt: (v) => v.toFixed(2),
  });
}

export function bindMaterialInputs(): void {
  matColorEl.oninput = () => {
    const m = firstEditableMaterial(getSelected());
    if (!m) return;
    m.color.set(matColorEl.value);
    m.needsUpdate = true;
  };

  emColorEl.oninput = () => {
    const m = firstEditableMaterial(getSelected());
    if (!m) return;
    m.emissive.set(emColorEl.value);
    m.needsUpdate = true;
  };
}
