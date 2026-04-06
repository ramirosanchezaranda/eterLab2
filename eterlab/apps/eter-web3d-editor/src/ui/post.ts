import { addSlider } from "./addSlider";
import { slidersPost } from "./dom";
import { bloomPass, caPass, grainPass } from "../core/fx";

/**
 * Sliders para efectos de postprocesado (bloom, aberración, grano)
 */
export function refreshPostUI() {
  slidersPost.innerHTML = "";
  addSlider(slidersPost, {
    label: "Bloom Strength",
    tip: "Intensidad del bloom (glow) en zonas brillantes.",
    min: 0,
    max: 2.5,
    step: 0.01,
    get: () => bloomPass.strength,
    set: (v: number) => {
      bloomPass.strength = v;
    },
  });
  addSlider(slidersPost, {
    label: "Bloom Radius",
    tip: "Extensión/suavidad del bloom alrededor de highlights.",
    min: 0,
    max: 1.5,
    step: 0.01,
    get: () => bloomPass.radius,
    set: (v: number) => {
      bloomPass.radius = v;
    },
  });
  addSlider(slidersPost, {
    label: "Bloom Threshold",
    tip: "Umbral del bloom: más alto = solo brilla lo muy brillante.",
    min: 0,
    max: 1.0,
    step: 0.01,
    get: () => bloomPass.threshold,
    set: (v: number) => {
      bloomPass.threshold = v;
    },
  });
  addSlider(slidersPost, {
    label: "Chromatic Amount",
    tip: "Cantidad de aberración cromática (separación RGB en bordes).",
    min: 0,
    max: 0.01,
    step: 0.0001,
    get: () => caPass.uniforms.uAmount.value,
    set: (v: number) => {
      caPass.uniforms.uAmount.value = v;
    },
    fmt: (v: number) => v.toFixed(4),
  });
  addSlider(slidersPost, {
    label: "Chromatic Angle",
    tip: "Dirección/ángulo de la aberración cromática.",
    min: 0,
    max: 6.283,
    step: 0.001,
    get: () => caPass.uniforms.uAngle.value,
    set: (v: number) => {
      caPass.uniforms.uAngle.value = v;
    },
    fmt: (v: number) => v.toFixed(3),
  });
  addSlider(slidersPost, {
    label: "Grain Amount",
    tip: "Cantidad de grano/ruido cinematográfico.",
    min: 0,
    max: 0.25,
    step: 0.001,
    get: () => grainPass.uniforms.uAmount.value,
    set: (v: number) => {
      grainPass.uniforms.uAmount.value = v;
    },
    fmt: (v: number) => v.toFixed(3),
  });
  addSlider(slidersPost, {
    label: "Grain Scale",
    tip: "Tamaño del grano (más alto = grano más fino).",
    min: 200,
    max: 2000,
    step: 10,
    get: () => grainPass.uniforms.uScale.value,
    set: (v: number) => {
      grainPass.uniforms.uScale.value = v;
    },
    fmt: (v: number) => Math.round(v).toString(),
  });
}
