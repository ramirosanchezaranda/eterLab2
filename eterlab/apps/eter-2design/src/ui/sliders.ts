// eter-2design — Slider UI, effect rows, panels, accessibility
// --------------------------------------------------------------

import { state, defaults, saveState } from "../state/defaults";
import { slidersEl, effectsBase, effectsAdv } from "./dom";
import { setRequestHistoryClear } from "../core/textures";

// ---- Value formatter ----
function fmt(v: number): string {
  const n = Number(v);
  if (!Number.isFinite(n)) return String(v);
  if (Math.abs(n) >= 10) return n.toFixed(1);
  if (Math.abs(n) >= 1) return n.toFixed(2);
  return n.toFixed(3);
}

// ---- Slider builder ----
function makeSlider(groupEl: HTMLElement, def: any) {
  const wrap = document.createElement("div");
  wrap.className = "slider";

  const meta = document.createElement("div");
  meta.className = "meta";

  const k = document.createElement("div");
  k.className = "k";
  k.title = def.tip || "";
  k.innerHTML = `<span class="keyText">${def.label}</span>`;

  const v = document.createElement("div");
  v.className = "v";
  v.innerHTML = `<span>value</span> <code id="val_${def.key}">${fmt(state.params[def.key])}</code>`;

  meta.appendChild(k);
  meta.appendChild(v);

  const controls = document.createElement("div");
  controls.className = "sliderControls";

  const r = document.createElement("input") as HTMLInputElement;
  r.type = "range";
  r.min = def.min;
  r.max = def.max;
  r.step = def.step;
  r.value = state.params[def.key];
  r.title = def.tip || "";
  r.dataset.key = def.key;

  const n = document.createElement("input") as HTMLInputElement;
  n.type = "number";
  n.min = def.min;
  n.max = def.max;
  n.step = def.step;
  n.value = state.params[def.key];
  n.title = def.tip || "";
  n.dataset.key = def.key;

  const reset = document.createElement("button");
  reset.className = "miniBtn";
  reset.textContent = "↺";
  reset.title = `Reset: ${def.def}`;

  function setVal(x: string | number) {
    const prev = state.params[def.key];
    let val = parseFloat(String(x));
    if (!Number.isFinite(val)) return;
    val = Math.max(def.min, Math.min(def.max, val));
    state.params[def.key] = val;
    r.value = String(val);
    n.value = String(val);
    const vv = wrap.querySelector(`#val_${def.key}`);
    if (vv) vv.textContent = fmt(val);
    saveState();

    // Intelligent history reset
    if (state.toggles.feedback && def.key !== "history_reset") {
      const range = parseFloat(def.max) - parseFloat(def.min) || 1.0;
      const thr = range * (state.params.history_reset || 0.12);
      if (Math.abs(val - prev) > thr) setRequestHistoryClear(true);
    }
  }

  r.addEventListener("input", () => setVal(r.value));
  n.addEventListener("change", () => setVal(n.value));
  reset.addEventListener("click", () => setVal(def.def));

  controls.appendChild(r);
  controls.appendChild(n);
  controls.appendChild(reset);

  wrap.appendChild(meta);
  wrap.appendChild(controls);

  groupEl.appendChild(wrap);
}

// ---- Group builder ----
function makeGroup(title: string, rightTag?: string) {
  const g = document.createElement("div");
  g.className = "group";
  const t = document.createElement("div");
  t.className = "groupTitle";
  t.innerHTML = `<div>${title}</div><span class="pill">${rightTag || "controls"}</span>`;
  g.appendChild(t);
  return g;
}

// ---- FX accordion rows ----
export function setupFxRows() {
  (document.querySelectorAll(".effects label.fx") as NodeListOf<HTMLElement>).forEach((label) => {
    const cb = label.querySelector('input[type="checkbox"][data-fx]') as HTMLInputElement | null;
    if (!cb) return;
    const fx = cb.dataset.fx!;
    if (label.parentElement && label.parentElement.classList.contains("fxRow")) return;
    const row = document.createElement("div");
    row.className = "fxRow";
    row.dataset.fx = fx;
    label.parentElement!.insertBefore(row, label);
    row.appendChild(label);
    const panel = document.createElement("div");
    panel.className = "fxPanel";
    panel.dataset.fxPanel = fx;
    row.appendChild(panel);
  });
}

export function syncFxPanels() {
  (document.querySelectorAll(".fxRow") as NodeListOf<HTMLElement>).forEach((row) => {
    const key = row.dataset.fx!;
    const panel = row.querySelector(".fxPanel") as HTMLElement | null;
    if (!panel || !key) return;
    const open = !!state.toggles[key] && panel.childElementCount > 0;
    row.classList.toggle("is-open", open);
    panel.style.maxHeight = open ? `${panel.scrollHeight}px` : "0px";
  });
}

// ---- Accessibility helpers ----
export function ensureFormIds() {
  let n = 0;
  (document.querySelectorAll("input,select,textarea") as NodeListOf<HTMLElement>).forEach((el) => {
    const type = (el.getAttribute("type") || "").toLowerCase();
    const key =
      el.dataset && el.dataset.fx
        ? `fx_${el.dataset.fx}`
        : el.dataset && el.dataset.key
          ? `${el.dataset.key}_${type || "x"}`
          : null;
    if (!el.id) el.id = key || `fld_${++n}`;
    if (!(el as any).name) (el as any).name = el.id;
    if (!el.getAttribute("aria-label")) {
      const fxLabel = el.closest("label.fx");
      if (fxLabel) {
        const nameEl = fxLabel.querySelector(".fxName");
        if (nameEl) el.setAttribute("aria-label", nameEl.textContent!.trim());
      }
    }
  });
}

// ---- Checkbox sync ----
export function syncCheckboxes() {
  (
    document.querySelectorAll('input[type="checkbox"][data-fx]') as NodeListOf<HTMLInputElement>
  ).forEach((cb) => {
    const k = cb.dataset.fx!;
    cb.checked = !!state.toggles[k];
  });
}

// ---- Toggle change handler ----
export function onToggleChange(e: Event) {
  const cb = e.target as HTMLInputElement;
  if (cb && cb.matches('input[type="checkbox"][data-fx]')) {
    const k = cb.dataset.fx!;
    state.toggles[k] = cb.checked ? 1 : 0;
    saveState();
    renderSliders();
    if (state.toggles.feedback || state.toggles.analog) setRequestHistoryClear(true);
  }
}

// ---- Main renderSliders ----
export function renderSliders() {
  if (!slidersEl) return;
  slidersEl.innerHTML = "";

  // GLOBAL group
  const g0 = makeGroup("GLOBAL", "always");
  slidersEl.appendChild(g0);
  makeSlider(g0, {
    key: "quality",
    label: "Render Quality",
    min: 0.5,
    max: 2.0,
    step: 0.05,
    def: defaults.params.quality,
    tip: "Multiplica devicePixelRatio. Más alto = más nítido, más GPU.",
  });
  makeSlider(g0, {
    key: "intensity",
    label: "Master Intensity",
    min: 0.0,
    max: 1.0,
    step: 0.01,
    def: defaults.params.intensity,
    tip: "Intensidad global de mezcla/contraste del stack.",
  });
  makeSlider(g0, {
    key: "scale",
    label: "Master Scale",
    min: 0.0,
    max: 1.0,
    step: 0.01,
    def: defaults.params.scale,
    tip: "Escala global (afecta densidades/patrones).",
  });

  // Grade group
  const gGrade = makeGroup("GRADE", "lgg");
  slidersEl.appendChild(gGrade);
  makeSlider(gGrade, {
    key: "grade_lift",
    label: "Lift",
    min: -0.08,
    max: 0.08,
    step: 0.001,
    def: defaults.params.grade_lift,
    tip: "Levanta/baja sombras (paper black).",
  });
  makeSlider(gGrade, {
    key: "grade_gamma",
    label: "Gamma",
    min: 0.65,
    max: 1.45,
    step: 0.005,
    def: defaults.params.grade_gamma,
    tip: "Contraste de medios (editorial).",
  });
  makeSlider(gGrade, {
    key: "grade_gain",
    label: "Gain",
    min: 0.75,
    max: 1.35,
    step: 0.005,
    def: defaults.params.grade_gain,
    tip: "Empuja highlights sin clipear (antes de tonemap).",
  });
  makeSlider(gGrade, {
    key: "history_reset",
    label: "History Reset",
    min: 0.02,
    max: 0.25,
    step: 0.005,
    def: defaults.params.history_reset,
    tip: "Umbral de cambio: si movés sliders fuerte, limpia history para no ensuciar feedback.",
  });

  // Build FX panel map
  const panelMap = new Map<string, HTMLElement>();
  (document.querySelectorAll(".fxPanel[data-fx-panel]") as NodeListOf<HTMLElement>).forEach(
    (panel) => {
      panel.innerHTML = "";
      panelMap.set(panel.dataset.fxPanel!, panel);
    },
  );

  const addFx = (key: string, defs: any[]) => {
    const panel = panelMap.get(key);
    if (!panel || !state.toggles[key]) return;
    defs.forEach((def) => {
      makeSlider(panel, def);
    });
  };

  addFx("stippling", [
    {
      key: "threshold",
      label: "Threshold",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.threshold,
      tip: "Umbral de tinta (Stippling).",
    },
    {
      key: "noise",
      label: "Noise",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.noise,
      tip: "Variación de grano del stipple.",
    },
    {
      key: "dotSize",
      label: "Dot Size",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.dotSize,
      tip: "Tamaño relativo de puntos.",
    },
  ]);

  addFx("dots", [
    {
      key: "dotSize",
      label: "Dot Size",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.dotSize,
      tip: "Tamaño relativo de dots.",
    },
  ]);

  addFx("patterns", [
    {
      key: "scale",
      label: "Pattern Scale",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.scale,
      tip: "Escala global del patrón.",
    },
  ]);

  addFx("edge", [
    {
      key: "threshold",
      label: "Threshold",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.threshold,
      tip: "Umbral de borde (Edge).",
    },
  ]);

  addFx("distort", [
    {
      key: "warp",
      label: "Warp",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.warp,
      tip: "Fuerza de distorsion UV.",
    },
  ]);

  addFx("displace", [
    {
      key: "warp",
      label: "Warp",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.warp,
      tip: "Fuerza de desplazamiento band.",
    },
  ]);

  addFx("dither", [
    {
      key: "threshold",
      label: "Threshold",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.threshold,
      tip: "Umbral de dither.",
    },
    {
      key: "noise",
      label: "Noise",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.noise,
      tip: "Ruido del dither.",
    },
  ]);

  addFx("recolor", [
    {
      key: "palette",
      label: "Palette",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.palette,
      tip: "Selector de paleta (Recolor).",
    },
  ]);

  addFx("crt", [
    {
      key: "scan",
      label: "Scanlines",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.scan,
      tip: "Intensidad de scanlines.",
    },
  ]);

  addFx("ascii", [
    {
      key: "pixel",
      label: "Pixel/ASCII",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.pixel,
      tip: "Tamaño de celda ASCII/pixel.",
    },
  ]);

  addFx("feedback", [
    {
      key: "fb_decay",
      label: "Decay",
      min: 0.7,
      max: 0.99,
      step: 0.005,
      def: defaults.params.fb_decay,
      tip: "Persistencia del frame anterior.",
    },
    {
      key: "fb_mix",
      label: "New Frame Mix",
      min: 0.05,
      max: 0.9,
      step: 0.01,
      def: defaults.params.fb_mix,
      tip: "Cuanto entra el frame nuevo.",
    },
    {
      key: "fb_smear",
      label: "Smear/Displace",
      min: 0.0,
      max: 0.75,
      step: 0.01,
      def: defaults.params.fb_smear,
      tip: "Desplazamiento del feedback.",
    },
  ]);

  addFx("curl", [
    {
      key: "curl_strength",
      label: "Strength",
      min: 0.0,
      max: 0.65,
      step: 0.01,
      def: defaults.params.curl_strength,
      tip: "Fuerza del campo vectorial.",
    },
    {
      key: "curl_scale",
      label: "Scale",
      min: 0.6,
      max: 6.0,
      step: 0.05,
      def: defaults.params.curl_scale,
      tip: "Escala del noise.",
    },
    {
      key: "curl_speed",
      label: "Speed",
      min: 0.0,
      max: 2.0,
      step: 0.02,
      def: defaults.params.curl_speed,
      tip: "Velocidad del campo.",
    },
  ]);

  addFx("advect", [
    {
      key: "adv_strength",
      label: "Flow Strength",
      min: 0.0,
      max: 0.8,
      step: 0.01,
      def: defaults.params.adv_strength,
      tip: "Cuanto empuja el flujo.",
    },
    {
      key: "adv_detail",
      label: "Flow Detail",
      min: 0.6,
      max: 4.0,
      step: 0.05,
      def: defaults.params.adv_detail,
      tip: "Detalle/turbulencia del flujo.",
    },
  ]);

  addFx("halftone", [
    {
      key: "ht_size",
      label: "Dot Size",
      min: 1.0,
      max: 10.0,
      step: 0.1,
      def: defaults.params.ht_size,
      tip: "Tamano del patron.",
    },
    {
      key: "ht_amount",
      label: "Amount",
      min: 0.0,
      max: 0.8,
      step: 0.01,
      def: defaults.params.ht_amount,
      tip: "Intensidad del halftone.",
    },
    {
      key: "ht_temporal",
      label: "Temporal Dither",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.ht_temporal,
      tip: "Dither temporal suave.",
    },
  ]);

  addFx("film", [
    {
      key: "film_grain",
      label: "Grain",
      min: 0.0,
      max: 0.5,
      step: 0.005,
      def: defaults.params.film_grain,
      tip: "Grano fino (pro = sutil).",
    },
    {
      key: "film_vignette",
      label: "Vignette",
      min: 0.0,
      max: 0.6,
      step: 0.01,
      def: defaults.params.film_vignette,
      tip: "Vigneta suave.",
    },
    {
      key: "film_gate",
      label: "Gate Weave",
      min: 0.0,
      max: 0.5,
      step: 0.01,
      def: defaults.params.film_gate,
      tip: "Micro-jitter tipo film.",
    },
  ]);

  addFx("analog", [
    {
      key: "solar_amount",
      label: "Solar Amount",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.solar_amount,
      tip: "Fuerza de solarizacion parcial.",
    },
    {
      key: "solar_threshold",
      label: "Solar Threshold",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.solar_threshold,
      tip: "Umbral para invertir tonos.",
    },
    {
      key: "solar_soft",
      label: "Solar Softness",
      min: 0.0,
      max: 0.5,
      step: 0.01,
      def: defaults.params.solar_soft,
      tip: "Suavidad del umbral.",
    },
    {
      key: "analog_amount",
      label: "Analog Amount",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.analog_amount,
      tip: "Fuerza del mapeo analogico.",
    },
    {
      key: "double_amount",
      label: "Double Exposure",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.double_amount,
      tip: "Mezcla con frame previo.",
    },
    {
      key: "motion_x",
      label: "Motion X",
      min: -1.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.motion_x,
      tip: "Desplazamiento horizontal del smear.",
    },
    {
      key: "motion_y",
      label: "Motion Y",
      min: -1.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.motion_y,
      tip: "Desplazamiento vertical del smear.",
    },
    {
      key: "dust_amount",
      label: "Dust",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.dust_amount,
      tip: "Polvo/artefactos de escaneo.",
    },
  ]);

  addFx("ca", [
    {
      key: "ca_amount",
      label: "CA Amount",
      min: 0.0,
      max: 0.8,
      step: 0.01,
      def: defaults.params.ca_amount,
      tip: "Aberracion cromatica micro.",
    },
    {
      key: "soft_amount",
      label: "Lens Softness",
      min: 0.0,
      max: 0.8,
      step: 0.01,
      def: defaults.params.soft_amount,
      tip: "Suavidad tipo lente.",
    },
  ]);

  addFx("bloom", [
    {
      key: "bloom_thr",
      label: "Threshold",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.bloom_thr,
      tip: "Que tan brillante para bloom.",
    },
    {
      key: "bloom_int",
      label: "Intensity",
      min: 0.0,
      max: 1.2,
      step: 0.01,
      def: defaults.params.bloom_int,
      tip: "Intensidad del bloom.",
    },
    {
      key: "bloom_rad",
      label: "Radius",
      min: 0.5,
      max: 4.0,
      step: 0.05,
      def: defaults.params.bloom_rad,
      tip: "Radio del glow.",
    },
  ]);

  addFx("portal", [
    {
      key: "portal_int",
      label: "Intensity",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.portal_int,
      tip: "Cuanto se superpone el portal.",
    },
    {
      key: "portal_scale",
      label: "Scale",
      min: 0.6,
      max: 2.2,
      step: 0.01,
      def: defaults.params.portal_scale,
      tip: "Escala del portal.",
    },
  ]);

  addFx("refract", [
    {
      key: "refr_strength",
      label: "Strength",
      min: 0.0,
      max: 0.9,
      step: 0.01,
      def: defaults.params.refr_strength,
      tip: "Fuerza de refraccion.",
    },
    {
      key: "refr_blur",
      label: "Blur",
      min: 0.0,
      max: 1.2,
      step: 0.01,
      def: defaults.params.refr_blur,
      tip: "Blur dentro del vidrio.",
    },
  ]);

  addFx("glitch", [
    {
      key: "glitch_amt",
      label: "Amount",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.glitch_amt,
      tip: "Cantidad de glitch.",
    },
    {
      key: "glitch_rate",
      label: "Rate",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.glitch_rate,
      tip: "Frecuencia de glitch.",
    },
  ]);

  addFx("fog", [
    {
      key: "fog_amount",
      label: "Amount",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.fog_amount,
      tip: "Cantidad de atmosfera.",
    },
    {
      key: "fog_depth",
      label: "Depth",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.fog_depth,
      tip: "Donde empieza a actuar.",
    },
    {
      key: "fog_tint",
      label: "Tint",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.fog_tint,
      tip: "Tinte frio/calido.",
    },
  ]);

  addFx("lut", [
    {
      key: "lut_amount",
      label: "Amount",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.lut_amount,
      tip: "Fuerza del gradient-map.",
    },
    {
      key: "lut_style",
      label: "Style",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.lut_style,
      tip: "Variacion de paleta.",
    },
  ]);

  addFx("dof", [
    {
      key: "dof_amount",
      label: "Amount",
      min: 0.0,
      max: 0.6,
      step: 0.01,
      def: defaults.params.dof_amount,
      tip: "Fuerza del desenfoque.",
    },
    {
      key: "dof_radius",
      label: "Focus Radius",
      min: 0.15,
      max: 1.4,
      step: 0.01,
      def: defaults.params.dof_radius,
      tip: "Radio de foco.",
    },
  ]);

  addFx("taa", [
    {
      key: "taa_amount",
      label: "Amount",
      min: 0.0,
      max: 0.95,
      step: 0.01,
      def: defaults.params.taa_amount,
      tip: "Acumulacion temporal.",
    },
  ]);

  addFx("disp", [
    {
      key: "disp_amount",
      label: "Amount",
      min: 0.0,
      max: 1.0,
      step: 0.01,
      def: defaults.params.disp_amount,
      tip: "Separacion RGB en highlights.",
    },
  ]);

  addFx("glassWet", [
    {
      key: "gw_amount",
      label: "Wet Amount",
      min: 0,
      max: 1.5,
      step: 0.001,
      def: defaults.params.gw_amount,
      tip: "Fuerza de gotas/condensacion.",
    },
    {
      key: "gw_density",
      label: "Droplet Density",
      min: 0,
      max: 1,
      step: 0.001,
      def: defaults.params.gw_density,
      tip: "Cantidad de gotas.",
    },
    {
      key: "gw_size",
      label: "Droplet Size",
      min: 0,
      max: 1,
      step: 0.001,
      def: defaults.params.gw_size,
      tip: "Tamano promedio de gotas.",
    },
    {
      key: "gw_refract",
      label: "Droplet Refraction",
      min: 0,
      max: 3,
      step: 0.001,
      def: defaults.params.gw_refract,
      tip: "Refraccion de gotas.",
    },
    {
      key: "gw_blur",
      label: "Droplet Blur",
      min: 0,
      max: 1,
      step: 0.001,
      def: defaults.params.gw_blur,
      tip: "Blur detras del vidrio.",
    },
  ]);

  addFx("glassFrost", [
    {
      key: "gf_amount",
      label: "Frost Amount",
      min: 0,
      max: 1.5,
      step: 0.001,
      def: defaults.params.gf_amount,
      tip: "Difusion esmerilada.",
    },
    {
      key: "gf_blur",
      label: "Frost Blur",
      min: 0,
      max: 1,
      step: 0.001,
      def: defaults.params.gf_blur,
      tip: "Radio de blur del frost.",
    },
    {
      key: "gf_edge",
      label: "Edge Preserve",
      min: 0,
      max: 1,
      step: 0.001,
      def: defaults.params.gf_edge,
      tip: "Preserva bordes.",
    },
    {
      key: "gf_scale",
      label: "Frost Scale",
      min: 0,
      max: 2,
      step: 0.001,
      def: defaults.params.gf_scale,
      tip: "Escala del grano.",
    },
  ]);

  addFx("glassPattern", [
    {
      key: "gp_amount",
      label: "Pattern Amount",
      min: 0,
      max: 1.5,
      step: 0.001,
      def: defaults.params.gp_amount,
      tip: "Fuerza del patron.",
    },
    {
      key: "gp_scale",
      label: "Pattern Scale",
      min: 0,
      max: 1,
      step: 0.001,
      def: defaults.params.gp_scale,
      tip: "Tamano del patron.",
    },
    {
      key: "gp_depth",
      label: "Pattern Depth",
      min: 0,
      max: 1.5,
      step: 0.001,
      def: defaults.params.gp_depth,
      tip: "Relieve del patron.",
    },
    {
      key: "gp_rot",
      label: "Pattern Rotation",
      min: -3.1416,
      max: 3.1416,
      step: 0.0005,
      def: defaults.params.gp_rot,
      tip: "Rotacion del patron.",
    },
  ]);

  addFx("glassLens", [
    {
      key: "lens_amount",
      label: "Lens Amount",
      min: 0,
      max: 1.5,
      step: 0.001,
      def: defaults.params.lens_amount,
      tip: "Fuerza de lente.",
    },
    {
      key: "lens_power",
      label: "Lens Power",
      min: 0,
      max: 3,
      step: 0.001,
      def: defaults.params.lens_power,
      tip: "Potencia de refraccion.",
    },
    {
      key: "lens_thick",
      label: "Lens Thickness",
      min: 0,
      max: 1,
      step: 0.001,
      def: defaults.params.lens_thick,
      tip: "Espesor de lente.",
    },
    {
      key: "lens_disp",
      label: "Lens Dispersion",
      min: 0,
      max: 1.5,
      step: 0.001,
      def: defaults.params.lens_disp,
      tip: "Dispersion espectral real.",
    },
  ]);

  addFx("glassMelt", [
    {
      key: "gm_amount",
      label: "Melt Amount",
      min: 0,
      max: 1.5,
      step: 0.001,
      def: defaults.params.gm_amount,
      tip: "Intensidad del melt/ether.",
    },
    {
      key: "gm_flow",
      label: "Melt Flow",
      min: 0,
      max: 1,
      step: 0.001,
      def: defaults.params.gm_flow,
      tip: "Velocidad de flujo.",
    },
    {
      key: "gm_chaos",
      label: "Melt Chaos",
      min: 0,
      max: 1,
      step: 0.001,
      def: defaults.params.gm_chaos,
      tip: "Complejidad del campo.",
    },
    {
      key: "gm_blur",
      label: "Melt Blur",
      min: 0,
      max: 1,
      step: 0.001,
      def: defaults.params.gm_blur,
      tip: "Blur y difusion del melt.",
    },
  ]);

  ensureFormIds();
  syncFxPanels();
}

// ---- Initial tag form fields IIFE ----
export function tagFormFields() {
  let n = 0;
  (document.querySelectorAll("input,select,textarea") as NodeListOf<HTMLElement>).forEach((el) => {
    if ((el as HTMLInputElement).type === "file") return;
    if (!el.id) {
      if (el.dataset && el.dataset.fx) el.id = `fx_${el.dataset.fx}`;
      else if (
        (el as HTMLInputElement).type === "range" ||
        (el as HTMLInputElement).type === "number"
      ) {
        el.id = `fld_${++n}`;
      } else {
        el.id = `fld_${++n}`;
      }
    }
    if (!(el as any).name) (el as any).name = el.id;
  });
}

// ---- Init settings accordion ----
export function initSettingsAccordion() {
  const sRow = document.getElementById("settingsRow");
  const sBody = document.getElementById("settingsBody");
  const sBtn = document.getElementById("settingsToggleBtn");
  if (sRow && sBody && sBtn) {
    sBtn.addEventListener("click", () => {
      const open = sRow.classList.toggle("is-open");
      sBody.style.maxHeight = open ? `${sBody.scrollHeight}px` : "0px";
    });
  }
}

// ---- Bind toggle change listeners ----
export function bindToggleListeners() {
  effectsBase?.addEventListener("change", onToggleChange);
  effectsAdv?.addEventListener("change", onToggleChange);
}
