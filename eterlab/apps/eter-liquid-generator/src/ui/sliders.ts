// ── Paneles de sliders: shape, pin seleccionado, render ──

import { params } from "../state/params";
import { addSlider, clearEl } from "./helpers";
import { slidersShape, slidersPin, slidersRender } from "./dom";
import { uniforms } from "../core/renderer";
import { pins, getSelectedPin, refreshPinsList } from "../core/pins";
import { requestResize } from "../core/loop";

// ── Shape sliders ──
export function renderShapeSliders(): void {
  clearEl(slidersShape);

  addSlider(slidersShape, {
    key: "smoothUnion",
    label: "Smooth Union",
    min: 0.0,
    max: 0.9,
    step: 0.01,
    tip: "Solo en Metaballs: suaviza la unión entre esferas (smin). 0 = hard union.",
    onInput: (v) => {
      uniforms.uSmoothUnion.value = v;
      requestResize();
    },
  });

  addSlider(slidersShape, {
    key: "shapeSize",
    label: "Size",
    min: 0.25,
    max: 1.25,
    step: 0.01,
    tip: "Tamaño de la forma base (sphere/box) o escala general del objeto.",
    onInput: (v) => {
      uniforms.uShapeSize.value = v;
      requestResize();
    },
  });

  addSlider(slidersShape, {
    key: "shapeRound",
    label: "Roundness",
    min: 0.0,
    max: 0.5,
    step: 0.01,
    tip: "Solo en Round Box: redondeo de bordes.",
    onInput: (v) => {
      uniforms.uShapeRound.value = v;
      requestResize();
    },
  });

  addSlider(slidersShape, {
    key: "torusR1",
    label: "Torus R1",
    min: 0.15,
    max: 1.1,
    step: 0.01,
    tip: "Solo en Torus: radio principal.",
    onInput: () => {
      uniforms.uTorus.value.set(params.torusR1, params.torusR2);
      requestResize();
    },
  });

  addSlider(slidersShape, {
    key: "torusR2",
    label: "Torus R2",
    min: 0.04,
    max: 0.5,
    step: 0.01,
    tip: "Solo en Torus: radio del tubo.",
    onInput: () => {
      uniforms.uTorus.value.set(params.torusR1, params.torusR2);
      requestResize();
    },
  });

  addSlider(slidersShape, {
    key: "capsuleLen",
    label: "Capsule Len",
    min: 0.25,
    max: 1.8,
    step: 0.01,
    tip: "Solo en Capsule: largo.",
    onInput: () => {
      uniforms.uCapsule.value.set(params.capsuleLen, params.capsuleRad);
      requestResize();
    },
  });

  addSlider(slidersShape, {
    key: "capsuleRad",
    label: "Capsule Rad",
    min: 0.05,
    max: 0.5,
    step: 0.01,
    tip: "Solo en Capsule: radio.",
    onInput: () => {
      uniforms.uCapsule.value.set(params.capsuleLen, params.capsuleRad);
      requestResize();
    },
  });

  // pins global deform controls
  addSlider(slidersShape, {
    key: "pinGlobal",
    label: "Pin Strength",
    min: 0.0,
    max: 2.0,
    step: 0.01,
    tip: "En modos NO metaballs: cuánto empujan/meten los pins (deformación).",
    onInput: (v) => {
      uniforms.uPinGlobal.value = v;
      requestResize();
    },
  });

  addSlider(slidersShape, {
    key: "pinFalloff",
    label: "Pin Falloff",
    min: 0.3,
    max: 5.0,
    step: 0.01,
    tip: "En modos NO metaballs: cómo cae la influencia del pin con la distancia. Más alto = más localizado.",
    onInput: (v) => {
      uniforms.uPinFalloff.value = v;
      requestResize();
    },
  });
}

// ── Pin seleccionado sliders ──
export function renderPinSliders(): void {
  clearEl(slidersPin);
  const sel = getSelectedPin();
  if (sel < 0 || !pins[sel]) {
    slidersPin.innerHTML = `<div class="hint">Seleccioná un pin para editar Radius/Weight.</div>`;
    return;
  }
  const p = pins[sel];

  const make = (
    label: string,
    min: number,
    max: number,
    step: number,
    get: () => number,
    set: (v: number) => void,
    tip?: string,
    fmt?: (v: number) => string,
  ) => {
    const wrap = document.createElement("div");
    wrap.className = "slider";
    if (tip) wrap.title = tip;

    const meta = document.createElement("div");
    meta.className = "meta";
    const k = document.createElement("div");
    k.className = "k";
    k.textContent = label;
    const v = document.createElement("div");
    v.className = "v";
    const format = fmt || ((x: number) => (Math.abs(x) >= 10 ? x.toFixed(1) : x.toFixed(3)));
    v.textContent = format(get());
    meta.append(k, v);

    const r = document.createElement("input");
    r.type = "range";
    r.min = String(min);
    r.max = String(max);
    r.step = String(step);
    r.value = String(get());
    r.addEventListener("input", () => {
      set(parseFloat(r.value));
      v.textContent = format(get());
      refreshPinsList();
    });

    wrap.append(meta, r);
    slidersPin.appendChild(wrap);
  };

  make(
    "Radius",
    0.05,
    1.2,
    0.01,
    () => p.r,
    (v) => {
      p.r = v;
    },
    "En Metaballs: radio de la esfera. En Deform: radio de influencia.",
  );
  make(
    "Weight",
    -2.0,
    2.0,
    0.01,
    () => p.w,
    (v) => {
      p.w = v;
    },
    "Metaballs: escala radio (+/-). Deform: + empuja afuera, - mete hacia adentro.",
  );
  make(
    "Depth (Z)",
    -0.8,
    0.8,
    0.01,
    () => p.z,
    (v) => {
      p.z = v;
    },
    "Mueve el pin en Z (profundidad). Puede cambiar la lectura del volumen.",
  );
}

// ── Render sliders ──
export function renderRenderSliders(): void {
  clearEl(slidersRender);

  addSlider(slidersRender, {
    key: "renderQuality",
    label: "Render Quality",
    min: 0.75,
    max: 2.75,
    step: 0.01,
    tip: "Sube/baja la nitidez cambiando el pixel ratio (DPR). Más alto = más nítido y más pesado.",
    fmt: (v) => v.toFixed(2),
    onInput: () => requestResize(),
  });

  addSlider(slidersRender, {
    key: "qualitySteps",
    label: "Ray Steps",
    min: 0.6,
    max: 1.8,
    step: 0.01,
    tip: "Cantidad de iteraciones de raymarch. Más = menos banding/fugas, más lento.",
    onInput: (v) => {
      uniforms.uQualitySteps.value = v;
      requestResize();
    },
  });

  addSlider(slidersRender, {
    key: "exposure",
    label: "Exposure",
    min: 0.6,
    max: 1.8,
    step: 0.01,
    tip: "Brillo general (se aplica al final).",
    onInput: (v) => {
      uniforms.uExposure.value = v;
      requestResize();
    },
  });

  addSlider(slidersRender, {
    key: "speed",
    label: "Speed",
    min: 0.0,
    max: 2.0,
    step: 0.01,
    tip: "Velocidad de animación de la escena (drift + fallback metaballs).",
    onInput: (v) => {
      uniforms.uSpeed.value = v;
      requestResize();
    },
  });

  addSlider(slidersRender, {
    key: "warp",
    label: "Warp",
    min: 0.0,
    max: 2.0,
    step: 0.01,
    tip: 'Ondulación/ruido aplicado al volumen: look "líquido".',
    onInput: (v) => {
      uniforms.uWarp.value = v;
      requestResize();
    },
  });

  addSlider(slidersRender, {
    key: "thickness",
    label: "Thickness",
    min: 0.0,
    max: 2.0,
    step: 0.01,
    tip: "Aumenta sensación de espesor (absorción) en refracción.",
    onInput: (v) => {
      uniforms.uThickness.value = v;
      requestResize();
    },
  });

  addSlider(slidersRender, {
    key: "ior",
    label: "IOR",
    min: 1.0,
    max: 1.8,
    step: 0.001,
    tip: "Index of Refraction. Más alto = más distorsión tipo vidrio.",
    fmt: (v) => v.toFixed(3),
    onInput: (v) => {
      uniforms.uIor.value = v;
      requestResize();
    },
  });

  addSlider(slidersRender, {
    key: "dispersion",
    label: "Dispersion",
    min: 0.0,
    max: 2.0,
    step: 0.01,
    tip: "Separación RGB (chromatic dispersion) en la refracción.",
    onInput: (v) => {
      uniforms.uDispersion.value = v;
      requestResize();
    },
  });

  addSlider(slidersRender, {
    key: "film",
    label: "Iridescence",
    min: 0.0,
    max: 2.0,
    step: 0.01,
    tip: "Thin-film iridescence (colores por ángulo).",
    onInput: (v) => {
      uniforms.uFilm.value = v;
      requestResize();
    },
  });

  addSlider(slidersRender, {
    key: "contrast",
    label: "Contrast",
    min: 0.7,
    max: 1.6,
    step: 0.01,
    tip: "Contraste post (curva simple).",
    onInput: (v) => {
      uniforms.uContrast.value = v;
      requestResize();
    },
  });

  addSlider(slidersRender, {
    key: "saturation",
    label: "Saturation",
    min: 0.0,
    max: 2.0,
    step: 0.01,
    tip: "Saturación post.",
    onInput: (v) => {
      uniforms.uSaturation.value = v;
      requestResize();
    },
  });

  addSlider(slidersRender, {
    key: "vignette",
    label: "Vignette",
    min: 0.0,
    max: 1.0,
    step: 0.01,
    tip: "Oscurece bordes.",
    onInput: (v) => {
      uniforms.uVignette.value = v;
      requestResize();
    },
  });

  addSlider(slidersRender, {
    key: "lightYaw",
    label: "Light Yaw",
    min: 0.0,
    max: 6.283,
    step: 0.001,
    tip: "Dirección de luz: giro horizontal.",
    fmt: (v) => v.toFixed(3),
    onInput: (v) => {
      uniforms.uLightYaw.value = v;
      requestResize();
    },
  });

  addSlider(slidersRender, {
    key: "lightElev",
    label: "Light Elev",
    min: 0.05,
    max: 1.35,
    step: 0.001,
    tip: "Dirección de luz: elevación (Y).",
    fmt: (v) => v.toFixed(3),
    onInput: (v) => {
      uniforms.uLightElev.value = v;
      requestResize();
    },
  });

  addSlider(slidersRender, {
    key: "lightPower",
    label: "Light Power",
    min: 0.0,
    max: 2.5,
    step: 0.01,
    tip: "Intensidad de highlights / sol.",
    onInput: (v) => {
      uniforms.uLightPower.value = v;
      requestResize();
    },
  });
}
