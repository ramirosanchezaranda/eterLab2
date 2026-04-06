import { slidersMaterial, matColorEl, emColorEl } from "./dom";
import { firstPhysicalMaterial } from "./addSlider";
import { addSlider } from "./addSlider";
import { selected } from "../core/selection";

/**
 * Sincroniza sliders y color pickers con el material seleccionado.
 */
export function refreshMaterialUI() {
  slidersMaterial.innerHTML = "";
  const m = firstPhysicalMaterial(selected) as
    | {
        color?: { getHexString?: () => string; set?: (v: string) => void };
        emissive?: { getHexString?: () => string; set?: (v: string) => void };
        envMapIntensity?: number;
        metalness?: number;
        roughness?: number;
        transmission?: number;
        thickness?: number;
        ior?: number;
        clearcoat?: number;
        clearcoatRoughness?: number;
        iridescence?: number;
        iridescenceIOR?: number;
        needsUpdate?: boolean;
        [key: string]: any;
      }
    | undefined;

  if (!m) {
    slidersMaterial.innerHTML = `<div class="hint">Seleccioná un objeto con material editable.</div>`;
    matColorEl.disabled = true;
    emColorEl.disabled = true;
    return;
  }

  matColorEl.disabled = false;
  emColorEl.disabled = false;
  matColorEl.value =
    "color" in m && m.color && typeof m.color.getHexString === "function"
      ? "#" + m.color.getHexString()
      : "#ffffff";
  emColorEl.value =
    "emissive" in m && m.emissive && typeof m.emissive.getHexString === "function"
      ? "#" + m.emissive.getHexString()
      : "#000000";

  addSlider(slidersMaterial, {
    label: "Env Intensity",
    tip: "Intensidad del environment map en el material: controla cuánta reflexión/iluminación PBR recibe.",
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
    tip: "Cuán metálico se ve el material. 0 = dieléctrico (plástico/vidrio), 1 = metal.",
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
    tip: "Rugosidad microscópica: 0 = espejo, 1 = mate.",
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
    tip: "Transparencia tipo vidrio (PBR). 0 = opaco, 1 = vidrio.",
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
    tip: "Grosor óptico del vidrio (afecta absorción/refracción).",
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
    tip: "Índice de refracción (1.0 aire, ~1.33 agua, ~1.5 vidrio).",
    min: 1.0,
    max: 1.8,
    step: 0.001,
    get: () => m.ior ?? 1.35,
    set: (v) => {
      m.ior = v;
      m.needsUpdate = true;
    },
    fmt: (v) => v.toFixed(3),
  });
  addSlider(slidersMaterial, {
    label: "Clearcoat",
    tip: "Capa extra brillante encima (barniz) para highlights limpios.",
    min: 0,
    max: 1,
    step: 0.01,
    get: () => m.clearcoat ?? 0,
    set: (v) => {
      m.clearcoat = v;
      m.needsUpdate = true;
    },
  });
  addSlider(slidersMaterial, {
    label: "Clearcoat Rough",
    tip: "Rugosidad del clearcoat: más alto = barniz más difuso.",
    min: 0,
    max: 1,
    step: 0.01,
    get: () => m.clearcoatRoughness ?? 0,
    set: (v) => {
      m.clearcoatRoughness = v;
      m.needsUpdate = true;
    },
  });
  if ("iridescence" in m) {
    addSlider(slidersMaterial, {
      label: "Iridescence",
      tip: "Efecto tornasolado (cambia con el ángulo).",
      min: 0,
      max: 1,
      step: 0.01,
      get: () => m.iridescence ?? 0,
      set: (v) => {
        m.iridescence = v;
        m.needsUpdate = true;
      },
    });
    addSlider(slidersMaterial, {
      label: "Iridescence IOR",
      tip: "IOR usado para calcular el tornasol (interferencia).",
      min: 1.0,
      max: 1.8,
      step: 0.001,
      get: () => m.iridescenceIOR ?? 1.3,
      set: (v) => {
        m.iridescenceIOR = v;
        m.needsUpdate = true;
      },
      fmt: (v) => v.toFixed(3),
    });
  }
}

// Color pickers
matColorEl.addEventListener("input", () => {
  const m = firstPhysicalMaterial(selected);
  if (
    !m ||
    !("color" in m) ||
    !m.color ||
    typeof (m.color as { set?: (v: string) => void }).set !== "function"
  )
    return;
  (m.color as { set: (v: string) => void }).set(matColorEl.value);
  m.needsUpdate = true;
});

emColorEl.addEventListener("input", () => {
  const m = firstPhysicalMaterial(selected);
  if (
    !m ||
    !("emissive" in m) ||
    !m.emissive ||
    typeof (m.emissive as { set?: (v: string) => void }).set !== "function"
  )
    return;
  (m.emissive as { set: (v: string) => void }).set(emColorEl.value);
  m.needsUpdate = true;
});
