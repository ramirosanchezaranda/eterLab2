// eter-2design — Texture / FBO creation, bloom chain, resize helpers
// -------------------------------------------------------------------

import { gl } from "./renderer";
import { canvas } from "../ui/dom";

// createTexture devuelve null solo con el contexto WebGL perdido: sin él no hay app que renderizar.
function createTexture(): WebGLTexture {
  const tex = gl.createTexture();
  if (!tex) throw new Error("WebGL: no se pudo crear la textura (contexto perdido)");
  return tex;
}

// ---- Source image texture ----
export const texSrc = createTexture();

// ---- Ping-pong textures ----
export const texPing = createTexture();
export const texPong = createTexture();
export let pingIsA = true;
export let requestHistoryClear = false;

export function setRequestHistoryClear(v: boolean) {
  requestHistoryClear = v;
}

export const fbo = gl.createFramebuffer();

// ---- Bloom mip chain (A=downsample/extract, B=blurred) ----
export const BLOOM_MIPS = 5;
export const bloomA = Array.from({ length: BLOOM_MIPS }, () => createTexture());
export const bloomB = Array.from({ length: BLOOM_MIPS }, () => createTexture());
export const bloomSizes = Array.from({ length: BLOOM_MIPS }, () => ({ w: 1, h: 1 }));
export const fboBloom = gl.createFramebuffer();

// ---- Final output ping-pong for TAA / present ----
export const texFinalA = createTexture();
export const texFinalB = createTexture();
export const fboFinal = gl.createFramebuffer();
export let finalIsA = true;

// ---- TAA history ping-pong ----
export const texTaaA = createTexture();
export const texTaaB = createTexture();
export let taaIsA = true;

// ---- Source image metadata ----
export let srcW = 1400;
export let srcH = 900;

export function setSrcDimensions(w: number, h: number) {
  srcW = w;
  srcH = h;
}

// ---- Render-to-image lock ----
export const lockRenderToImage = true;
export let lastUploadedNativeW = 0;
export let lastUploadedNativeH = 0;

export function setLastUploadedNative(w: number, h: number) {
  lastUploadedNativeW = w;
  lastUploadedNativeH = h;
}

// ---- Helpers ----

export function setTexParams() {
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

export function allocRT(tex: WebGLTexture, w: number, h: number) {
  gl.bindTexture(gl.TEXTURE_2D, tex);
  setTexParams();
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.bindTexture(gl.TEXTURE_2D, null);
}

export function allocBloomTargets(w: number, h: number) {
  let bw = Math.max(1, w >> 1);
  let bh = Math.max(1, h >> 1);
  for (let i = 0; i < BLOOM_MIPS; i++) {
    bloomSizes[i].w = bw;
    bloomSizes[i].h = bh;
    allocRT(bloomA[i], bw, bh);
    allocRT(bloomB[i], bw, bh);
    bw = Math.max(1, bw >> 1);
    bh = Math.max(1, bh >> 1);
  }
}

/**
 * Clear feedback history (ping/pong) — prevents dirty trails when tuning sliders.
 */
export function clearHistory() {
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(0, 0, 0, 1);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texPing, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texPong, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texFinalA, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texFinalB, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texTaaA, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texTaaB, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  pingIsA = true;
  finalIsA = true;
  taaIsA = true;
}

export function fitToMax(w: number, h: number, maxSide: number) {
  const s = Math.min(1, maxSide / Math.max(1, w), maxSide / Math.max(1, h));
  return { w: Math.max(1, Math.floor(w * s)), h: Math.max(1, Math.floor(h * s)), s };
}

// ---- Swap helpers (called from loop) ----
export function swapPing() {
  pingIsA = !pingIsA;
}
export function swapFinal() {
  finalIsA = !finalIsA;
}
export function swapTaa() {
  taaIsA = !taaIsA;
}
export function resetHistoryClearFlag() {
  requestHistoryClear = false;
}
