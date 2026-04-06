// @ts-nocheck
// eter-2design — Centralized DOM element registry
// -------------------------------------------------

/** Helper: getElementById with cast */
function $<T extends HTMLElement = HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

// Canvas
export const canvas = $<HTMLCanvasElement>('c')!;
export const statusEl = $('status');
export const fpsEl = $('fps');

// File input
export const fileEl = $<HTMLInputElement>('file');
export const btnUpload = $('btnUpload');

// Toolbar
export const btnStart = $('btnStart');
export const btnPlay = $('btnPlay');
export const btnReset = $('btnReset');
export const btnExport = $('btnExport');
export const btnRecord = $('btnRecord');

// Theme
export const themeToggle = $('themeToggle');

// Settings accordion
export const settingsRow = $('settingsRow');
export const settingsBody = $('settingsBody');
export const settingsToggleBtn = $('settingsToggleBtn');

// View / quality
export const btnViewRaw = $('btnViewRaw');
export const btnViewEditorial = $('btnViewEditorial');
export const deviceBadge = $('deviceBadge');
export const chkAutoQuality = $<HTMLInputElement>('chkAutoQuality');
export const btnPinsClear = $('btnPinsClear');

// Effect sections
export const effectsBase = $('effectsBase');
export const effectsAdv = $('effectsAdv');
export const slidersEl = $('sliders');

// Preset buttons
export const presetSubtle = $('presetSubtle');
export const presetEditorial = $('presetEditorial');
export const presetAnalog = $('presetAnalog');
export const presetLiquid = $('presetLiquid');
export const presetVanguard = $('presetVanguard');

// Utility
export function setStatus(msg: string) {
  try { if (statusEl) statusEl.textContent = String(msg); } catch (_e) { }
}
