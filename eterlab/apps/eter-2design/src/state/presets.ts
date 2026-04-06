// @ts-nocheck
// eter-2design — presets map + apply
// -----------------------------------

import { defaults, state, saveState } from './defaults';

export type PresetName = 'subtle' | 'analog' | 'editorial' | 'liquid' | 'vanguard';

export const PRESETS: Record<PresetName, { toggles: Record<string, number>; params: Record<string, number> }> = {
  subtle: {
    toggles: { film: 1, analog: 0, ca: 0, bloom: 0, lut: 0, fog: 0, dof: 0, taa: 0, disp: 0, feedback: 0, curl: 0, advect: 0, halftone: 0, portal: 0, refract: 0, glitch: 0 },
    params: {
      intensity: 0.72, grade_lift: -0.012, grade_gamma: 1.02, grade_gain: 1.02, film_grain: 0.10, film_vignette: 0.14, ca_amount: 0.08, soft_amount: 0.12,
      bloom_thr: 0.78, bloom_int: 0.12, bloom_rad: 1.35, taa_amount: 0.30, lut_amount: 0.20, lut_style: 0.12, fog_amount: 0.10, fog_depth: 0.62, fog_tint: 0.20,
      dof_amount: 0.10, dof_radius: 0.72, disp_amount: 0.32
    }
  },
  analog: {
    toggles: { film: 1, analog: 1, ca: 1, bloom: 1, lut: 0, fog: 1, dof: 1, taa: 1, disp: 0, feedback: 1, curl: 0, advect: 0, halftone: 0, portal: 0, refract: 0, glitch: 0 },
    params: {
      intensity: 0.84, grade_lift: -0.020, grade_gamma: 0.96, grade_gain: 1.08,
      film_grain: 0.20, film_vignette: 0.22, film_gate: 0.16,
      ca_amount: 0.14, soft_amount: 0.26,
      bloom_thr: 0.62, bloom_int: 0.34, bloom_rad: 2.20,
      fog_amount: 0.12, fog_depth: 0.55, fog_tint: 0.10,
      dof_amount: 0.22, dof_radius: 0.62, taa_amount: 0.36,
      fb_decay: 0.92, fb_mix: 0.26, fb_smear: 0.34,
      solar_amount: 0.78, solar_threshold: 0.50, solar_soft: 0.22,
      analog_amount: 0.86, double_amount: 0.46, motion_x: 0.18, motion_y: -0.12, dust_amount: 0.28
    }
  },
  editorial: {
    toggles: { film: 1, analog: 0, ca: 1, bloom: 1, lut: 1, fog: 1, dof: 0, taa: 1, disp: 0, feedback: 0, curl: 0, advect: 0, halftone: 1, portal: 0, refract: 0, glitch: 0 },
    params: {
      intensity: 0.78, grade_lift: -0.018, grade_gamma: 0.98, grade_gain: 1.06, film_grain: 0.12, film_vignette: 0.18, ca_amount: 0.12, soft_amount: 0.18,
      bloom_thr: 0.70, bloom_int: 0.22, bloom_rad: 1.60, taa_amount: 0.38, lut_amount: 0.34, lut_style: 0.35, fog_amount: 0.20, fog_depth: 0.55, fog_tint: 0.22,
      ht_size: 2.4, ht_amount: 0.16, ht_temporal: 0.35
    }
  },
  liquid: {
    toggles: { film: 1, analog: 0, ca: 1, bloom: 1, lut: 1, fog: 1, dof: 1, taa: 1, disp: 1, feedback: 1, curl: 1, advect: 1, halftone: 0, portal: 1, refract: 1, glitch: 0 },
    params: {
      intensity: 0.82, grade_lift: -0.010, grade_gamma: 1.05, grade_gain: 1.08, film_grain: 0.10, film_vignette: 0.16, ca_amount: 0.14, soft_amount: 0.24,
      bloom_thr: 0.66, bloom_int: 0.28, bloom_rad: 2.10, taa_amount: 0.44, lut_amount: 0.18, lut_style: 0.90, fog_amount: 0.14, fog_depth: 0.50, fog_tint: 0.10,
      dof_amount: 0.26, dof_radius: 0.65, disp_amount: 0.26,
      fb_decay: 0.92, fb_mix: 0.34, fb_smear: 0.28, curl_strength: 0.22, curl_scale: 2.1, curl_speed: 0.70, adv_strength: 0.26, adv_detail: 1.85,
      portal_int: 0.38, portal_scale: 1.12, refr_strength: 0.24, refr_blur: 0.70
    }
  },
  vanguard: {
    toggles: { film: 1, analog: 0, ca: 1, bloom: 1, lut: 0, fog: 0, dof: 0, taa: 1, disp: 1, feedback: 1, curl: 1, advect: 1, halftone: 0, portal: 0, refract: 1, glitch: 1 },
    params: {
      intensity: 0.86, grade_lift: -0.006, grade_gamma: 1.08, grade_gain: 1.10, film_grain: 0.14, film_vignette: 0.14, ca_amount: 0.18, soft_amount: 0.16,
      bloom_thr: 0.62, bloom_int: 0.30, bloom_rad: 2.35, taa_amount: 0.42, disp_amount: 0.32,
      gw_amount: 0.85, gw_size: 0.55, gw_density: 0.65, gw_refract: 1.35, gw_blur: 0.55,
      gf_amount: 0.85, gf_scale: 0.75, gf_blur: 0.85, gf_edge: 0.55,
      gp_amount: 0.85, gp_scale: 0.65, gp_depth: 0.85, gp_rot: 0.0,
      lens_amount: 0.85, lens_power: 1.35, lens_thick: 0.75, lens_disp: 0.65,
      gm_amount: 0.85, gm_flow: 0.75, gm_chaos: 0.65, gm_blur: 0.55,
      fb_decay: 0.94, fb_mix: 0.30, fb_smear: 0.38, curl_strength: 0.26, curl_scale: 1.6, curl_speed: 0.95, adv_strength: 0.30, adv_detail: 2.2,
      glitch_amt: 0.30, glitch_rate: 0.55, refr_strength: 0.30, refr_blur: 0.60
    }
  }
};

/**
 * Apply a named preset — resets to defaults first, then overlays the preset values.
 * Accepts callbacks for UI sync to avoid circular imports.
 */
export function applyPreset(
  name: PresetName,
  callbacks: {
    syncCheckboxes: () => void;
    ensureFormIds: () => void;
    renderSliders: () => void;
    requestHistoryClear: () => void;
  }
) {
  const p = PRESETS[name];
  if (!p) return;

  // reset to defaults first to avoid "stale" params from other presets
  state.toggles = JSON.parse(JSON.stringify(defaults.toggles));
  state.params = JSON.parse(JSON.stringify(defaults.params));

  state.toggles = { ...state.toggles, ...(p.toggles || {}) };
  state.params = { ...state.params, ...(p.params || {}) };

  saveState();
  callbacks.syncCheckboxes();
  callbacks.ensureFormIds();
  callbacks.renderSliders();
  callbacks.requestHistoryClear();
}
