// ── Estado y parámetros globales del Liquid Generator ──

export interface Pin {
  x: number;
  y: number;
  z: number;
  r: number;
  w: number;
}

export const MAX_PINS = 64;

export const params = {
  seed: Math.random() * 1000,
  paused: false,

  // render
  renderQuality: Math.min(2.0, (window.devicePixelRatio || 1) * 1.25),
  exposure: 1.05,
  qualitySteps: 1.0,

  // motion + glass
  speed: 0.35,
  warp: 0.65,
  thickness: 0.65,
  ior: 1.35,
  dispersion: 0.85,
  film: 0.85,

  // post
  contrast: 1.05,
  saturation: 1.15,
  vignette: 0.25,

  // shape
  shapeType: 0,
  shapeSize: 0.70,
  shapeRound: 0.18,
  torusR1: 0.55,
  torusR2: 0.18,
  capsuleLen: 0.95,
  capsuleRad: 0.22,
  smoothUnion: 0.35,

  // pins
  pinGlobal: 0.55,
  pinFalloff: 2.25,
  defaultPinRadius: 0.45,
  defaultPinWeight: 1.00,

  // light
  lightYaw: 0.65,
  lightElev: 0.95,
  lightPower: 1.20,
};

export type Params = typeof params;
export type ParamKey = keyof Params;

/** Valores por defecto para reset (capturados al cargar) */
const DEFAULTS: Params = { ...params };

/**
 * Reinicia todos los parámetros a sus valores default.
 * Conserva el seed actual (el usuario lo cambia manualmente).
 */
export function resetParamsToDefaults(): void {
  const keepSeed = params.seed;
  Object.assign(params, DEFAULTS);
  params.seed = keepSeed;
  // recalcular renderQuality por si el DPR cambiara (raro, pero correcto)
  params.renderQuality = Math.min(2.0, (window.devicePixelRatio || 1) * 1.25);
}
