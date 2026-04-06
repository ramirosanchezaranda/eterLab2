// ── Estado global y presets ──

export const settings = {
  renderQuality: Math.min(2.0, window.devicePixelRatio || 1),
  bg: {
    mix: 0.55,
    vignette: 0.25,
    noise: 0.12,
    noiseScale: 2.2,
    flow: 0.12,
  },
  post: {
    exposure: 1.0,
    dither: 1.0,
  },
};

export const SCOPE = { BG: "bg", OBJ: "obj", POST: "post" } as const;
export const MODE = { subtle: "subtle", editorial: "editorial", intense: "intense" } as const;

export type NodeScope = (typeof SCOPE)[keyof typeof SCOPE];
export type ModeName = (typeof MODE)[keyof typeof MODE];

export const presetsByMode = {
  subtle: {
    bloom: { threshold: 1.2, knee: 0.35, intensity: 1.0, gain: 0.55, mips: 5, sigma: 2.6 },
    chrom: { amount: 0.0004, edgeBoost: 0.45 },
    grain: { amount: 0.012 },
    vignette: { amount: 0.18, soft: 0.24 },
  },
  editorial: {
    bloom: { threshold: 1.0, knee: 0.55, intensity: 1.0, gain: 0.85, mips: 6, sigma: 3.0 },
    chrom: { amount: 0.0008, edgeBoost: 0.6 },
    grain: { amount: 0.02 },
    vignette: { amount: 0.25, soft: 0.22 },
  },
  intense: {
    bloom: { threshold: 0.8, knee: 0.7, intensity: 1.1, gain: 1.2, mips: 6, sigma: 3.4 },
    chrom: { amount: 0.0012, edgeBoost: 0.85 },
    grain: { amount: 0.03 },
    vignette: { amount: 0.35, soft: 0.2 },
  },
};

export const nodeDefs = [
  { id: "bloom", title: "BLOOM", badge: "HDR", scope: SCOPE.POST as NodeScope, enabled: true },
  { id: "chrom", title: "CHROM AB", badge: "LENS", scope: SCOPE.POST as NodeScope, enabled: true },
  { id: "grain", title: "GRAIN", badge: "FILM", scope: SCOPE.POST as NodeScope, enabled: true },
  {
    id: "vignette",
    title: "VIGNETTE",
    badge: "FRAME",
    scope: SCOPE.POST as NodeScope,
    enabled: true,
  },
];

export const nodeState = {
  bloom: {
    threshold: 1.0,
    knee: 0.55,
    intensity: 1.0,
    gain: 0.85,
    mips: 6,
    sigma: 3.0,
    mode: "global",
  },
  chrom: { amount: 0.0008, edgeBoost: 0.6, centerX: 0.5, centerY: 0.5, mode: "global" },
  grain: { amount: 0.02, mode: "global" },
  vignette: { amount: 0.25, soft: 0.22, mode: "global" },
};

export const nodePos: Record<string, { x: number; y: number }> = {
  input: { x: 40, y: 40 },
  bloom: { x: 320, y: 40 },
  chrom: { x: 600, y: 40 },
  grain: { x: 880, y: 40 },
  vignette: { x: 1160, y: 40 },
  output: { x: 1440, y: 40 },
};
