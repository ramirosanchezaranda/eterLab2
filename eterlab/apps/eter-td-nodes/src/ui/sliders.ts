// ── Sliders de Render y Background ──

import { slidersRender, slidersBG } from "./dom";
import { addSlider } from "./helpers";
import { settings } from "../state/settings";

let onResize: (() => void) | null = null;
export function setOnResize(cb: () => void): void {
  onResize = cb;
}

export function refreshRenderUI(): void {
  slidersRender.innerHTML = "";
  addSlider(slidersRender, {
    label: "Render Quality",
    tip: "Sube el pixel ratio (más nítido, más GPU).",
    min: 0.75,
    max: 2.5,
    step: 0.01,
    get: () => settings.renderQuality,
    set: (v) => {
      settings.renderQuality = v;
      onResize?.();
    },
    fmt: (v) => v.toFixed(2) + "×",
  });
}

export function refreshBGUI(): void {
  slidersBG.innerHTML = "";
  addSlider(slidersBG, {
    label: "Mix A/B",
    tip: "Mezcla entre Color A y Color B en el fondo.",
    min: 0,
    max: 1,
    step: 0.01,
    get: () => settings.bg.mix,
    set: (v) => {
      settings.bg.mix = v;
    },
    fmt: (v) => v.toFixed(2),
  });
  addSlider(slidersBG, {
    label: "BG Vignette",
    tip: "Oscurece bordes del background (solo fondo).",
    min: 0,
    max: 1,
    step: 0.01,
    get: () => settings.bg.vignette,
    set: (v) => {
      settings.bg.vignette = v;
    },
    fmt: (v) => v.toFixed(2),
  });
  addSlider(slidersBG, {
    label: "Noise",
    tip: "Cantidad de ruido fino (anti-banding).",
    min: 0,
    max: 0.5,
    step: 0.001,
    get: () => settings.bg.noise,
    set: (v) => {
      settings.bg.noise = v;
    },
    fmt: (v) => v.toFixed(3),
  });
  addSlider(slidersBG, {
    label: "Noise Scale",
    tip: "Escala del ruido (más alto = más fino).",
    min: 0.5,
    max: 8,
    step: 0.01,
    get: () => settings.bg.noiseScale,
    set: (v) => {
      settings.bg.noiseScale = v;
    },
    fmt: (v) => v.toFixed(2),
  });
  addSlider(slidersBG, {
    label: "Flow",
    tip: "Animación suave del background (si no está pausado).",
    min: 0,
    max: 1,
    step: 0.01,
    get: () => settings.bg.flow,
    set: (v) => {
      settings.bg.flow = v;
    },
    fmt: (v) => v.toFixed(2),
  });
}
