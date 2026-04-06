// eter-2design — state defaults, state object, persistence
// -------------------------------------------------------

export const STORAGE_KEY = "eter-2design-v2";
export const THEME_KEY = "eter-2design-theme";

export const defaults = {
  toggles: {
    // base
    stippling: 0,
    dots: 0,
    patterns: 0,
    edge: 0,
    distort: 0,
    displace: 0,
    dither: 0,
    recolor: 0,
    crt: 0,
    ascii: 0,
    // advanced
    feedback: 0,
    curl: 0,
    advect: 0,
    halftone: 0,
    film: 0,
    analog: 0,
    ca: 0,
    bloom: 0,
    portal: 0,
    refract: 0,
    glitch: 0,
    fog: 0,
    lut: 0,
    dof: 0,
    taa: 0,
    disp: 0,
    glassWet: 0,
    glassFrost: 0,
    glassPattern: 0,
    glassLens: 0,
    glassMelt: 0,
  },
  params: {
    // global
    quality: 1.0,
    intensity: 0.0,
    scale: 0.0,

    // grade (lift/gamma/gain) — neutral = no color change
    grade_lift: 0.0,
    grade_gamma: 1.0,
    grade_gain: 1.0,

    // feedback tuning hygiene
    history_reset: 0.0,

    // base shared
    threshold: 0.0,
    noise: 0.0,
    warp: 0.0,
    dotSize: 0.0,
    palette: 0.0,
    scan: 0.0,
    pixel: 0.0,

    // advanced
    fb_decay: 0.0,
    fb_mix: 0.0,
    fb_smear: 0.0,

    curl_strength: 0.0,
    curl_scale: 0.0,
    curl_speed: 0.0,

    adv_strength: 0.0,
    adv_detail: 0.0,

    ht_size: 0.0,
    ht_amount: 0.0,
    ht_temporal: 0.0,

    film_grain: 0.0,
    film_vignette: 0.0,
    film_gate: 0.0,

    solar_amount: 0.0,
    solar_threshold: 0.0,
    solar_soft: 0.0,
    analog_amount: 0.0,
    double_amount: 0.0,
    motion_x: 0.0,
    motion_y: 0.0,
    dust_amount: 0.0,

    ca_amount: 0.0,
    soft_amount: 0.0,

    bloom_thr: 0.0,
    bloom_int: 0.0,
    bloom_rad: 0.0,

    portal_int: 0.0,
    portal_scale: 0.0,

    refr_strength: 0.0,
    refr_blur: 0.0,

    glitch_amt: 0.0,
    glitch_rate: 0.0,

    // next-level
    fog_amount: 0.0,
    fog_depth: 0.0,
    fog_tint: 0.0,

    lut_amount: 0.0,
    lut_style: 0.0,

    dof_amount: 0.0,
    dof_radius: 0.0,

    taa_amount: 0.0,

    disp_amount: 0.0,

    // ---- glass ----
    gw_amount: 0.0,
    gw_size: 0.0,
    gw_density: 0.0,
    gw_refract: 0.0,
    gw_blur: 0.0,
    gf_amount: 0.0,
    gf_scale: 0.0,
    gf_blur: 0.0,
    gf_edge: 0.0,
    gp_amount: 0.0,
    gp_scale: 0.0,
    gp_depth: 0.0,
    gp_rot: 0.0,
    lens_amount: 0.0,
    lens_power: 0.0,
    lens_thick: 0.0,
    lens_disp: 0.0,
    gm_amount: 0.0,
    gm_flow: 0.0,
    gm_chaos: 0.0,
    gm_blur: 0.0,
  },
};

export const state = {
  paused: false,
  viewMode: "editorial" as "raw" | "editorial",
  autoQuality: true,
  pins: [] as { x: number; y: number }[],
  pinDrag: -1,
  pinPlacing: false,
  pinNew: [0, 0] as [number, number],
  mouse: [0.5, 0.5] as [number, number],
  toggles: JSON.parse(JSON.stringify(defaults.toggles)),
  params: JSON.parse(JSON.stringify(defaults.params)),
};

// Track whether user already has a saved session
export let hasSavedState = false;

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    hasSavedState = true;
    const obj = JSON.parse(raw);
    if (obj && obj.toggles && obj.params) {
      state.toggles = { ...state.toggles, ...obj.toggles };
      state.params = { ...state.params, ...obj.params };
    }
  } catch (e) {
    console.warn("[eter-2design] Failed to load state from localStorage:", e);
  }
}

export function saveState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ toggles: state.toggles, params: state.params }),
    );
  } catch (e) {
    console.warn("[eter-2design] Failed to save state to localStorage:", e);
  }
}
