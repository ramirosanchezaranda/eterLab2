// ── Helpers de UI: slider genérico, utilidades ──

import { Color } from "three";
import { params, type ParamKey } from "../state/params";

type NumericParamKey = {
  [K in ParamKey]: (typeof params)[K] extends number ? K : never;
}[ParamKey];

export interface SliderConfig {
  key: NumericParamKey;
  label: string;
  min: number;
  max: number;
  step: number;
  fmt?: (v: number) => string;
  onInput?: (v: number) => void;
  tip?: string;
}

/**
 * Crea un slider genérico ligado a params[key].
 * No llama requestResize — el caller debe incluirlo en onInput si lo necesita.
 */
export function addSlider(container: HTMLElement, cfg: SliderConfig): void {
  const { key, label, min, max, step, fmt, onInput, tip } = cfg;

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
  v.textContent = format(params[key] as number);

  meta.appendChild(k);
  meta.appendChild(v);

  const r = document.createElement("input");
  r.type = "range";
  r.min = String(min);
  r.max = String(max);
  r.step = String(step);
  r.value = String(params[key]);

  r.addEventListener("input", () => {
    params[key] = parseFloat(r.value);
    v.textContent = format(params[key] as number);
    if (onInput) onInput(params[key] as number);
  });

  wrap.appendChild(meta);
  wrap.appendChild(r);
  container.appendChild(wrap);
}

/** Vacía un elemento DOM */
export function clearEl(el: HTMLElement): void {
  el.innerHTML = "";
}

/** Convierte hex (#rrggbb) a [r,g,b] en rango 0-1 */
export function hexToRgb01(hex: string): [number, number, number] {
  const c = new Color(hex);
  return [c.r, c.g, c.b];
}
