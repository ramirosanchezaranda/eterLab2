// @ts-nocheck
// eter-2design — WebGL context, shader compilation, programs, uniforms
// --------------------------------------------------------------------

import { canvas, setStatus } from "../ui/dom";

// Import shader sources via Vite ?raw
import VS from "../shaders/vertex.glsl?raw";
import FS_FX from "../shaders/fx.frag?raw";
import FS_BLIT from "../shaders/blit.frag?raw";
import FS_BLOOM_EXTRACT from "../shaders/bloomExtract.frag?raw";
import FS_DOWNSAMPLE_2X from "../shaders/downsample.frag?raw";
import FS_KAWASE from "../shaders/kawase.frag?raw";
import FS_FINAL from "../shaders/final.frag?raw";
import FS_TAA from "../shaders/taa.frag?raw";
import FS_PRESENT from "../shaders/present.frag?raw";

// ---- WebGL context ----
export const gl = canvas.getContext("webgl", { premultipliedAlpha: false, antialias: true })!;
if (!gl) {
  alert("WebGL no disponible en este navegador.");
  throw new Error("WebGL unavailable");
}

// ---- GPU caps ----
export const CAPS = {
  maxTex: gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096,
  maxRB: gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) || 4096,
};
export const MAX_RT = Math.max(512, Math.min(CAPS.maxTex, CAPS.maxRB));

gl.disable(gl.DEPTH_TEST);
gl.disable(gl.CULL_FACE);

// ---- Compile / Link helpers ----
export function compile(type: number, src: string): WebGLShader {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.error(gl.getShaderInfoLog(sh));
    throw new Error("Shader compile error");
  }
  return sh;
}

export function link(vsShader: WebGLShader, fsShader: WebGLShader): WebGLProgram {
  const pr = gl.createProgram()!;
  gl.attachShader(pr, vsShader);
  gl.attachShader(pr, fsShader);
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(pr));
    throw new Error("Program link error");
  }
  return pr;
}

// ---- Compile all programs ----
const vs = compile(gl.VERTEX_SHADER, VS);

export const progFX = link(vs, compile(gl.FRAGMENT_SHADER, FS_FX));
export const progBlit = link(vs, compile(gl.FRAGMENT_SHADER, FS_BLIT));
export const progBloomExtract = link(vs, compile(gl.FRAGMENT_SHADER, FS_BLOOM_EXTRACT));
export const progDown2x = link(vs, compile(gl.FRAGMENT_SHADER, FS_DOWNSAMPLE_2X));
export const progKawase = link(vs, compile(gl.FRAGMENT_SHADER, FS_KAWASE));
export const progFinal = link(vs, compile(gl.FRAGMENT_SHADER, FS_FINAL));
export const progTAA = link(vs, compile(gl.FRAGMENT_SHADER, FS_TAA));
export const progPresent = link(vs, compile(gl.FRAGMENT_SHADER, FS_PRESENT));

// ---- Quad buffer ----
const buf = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, buf);
gl.bufferData(
  gl.ARRAY_BUFFER,
  new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
  gl.STATIC_DRAW,
);

export function bindQuad(prog: WebGLProgram) {
  gl.useProgram(prog);
  const aPos = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
}

// ---- Uniform location helper ----
export function U(prog: WebGLProgram, name: string): WebGLUniformLocation | null {
  return gl.getUniformLocation(prog, name);
}

// ---- Cached uniform locations ----

// FX pass
export const uTexFX = U(progFX, "uTex");
export const uPrevFX = U(progFX, "uPrev");
export const uResFX = U(progFX, "uRes");
export const uTimeFX = U(progFX, "uTime");
export const uMouseFX = U(progFX, "uMouse");
export const uImgAspectFX = U(progFX, "uImgAspect");
export const uViewAspectFX = U(progFX, "uViewAspect");

// Blit
export const uTexBlit = U(progBlit, "uTex");

// Bloom extract
export const uBloomSrc = U(progBloomExtract, "uTex");
export const uBloomRes = U(progBloomExtract, "uRes");
export const uBloomThr = U(progBloomExtract, "uThr");
export const uBloomKnee = U(progBloomExtract, "uKnee");

// Downsample
export const uDownSrc = U(progDown2x, "uTex");
export const uDownResSrc = U(progDown2x, "uResSrc");

// Kawase blur
export const uBlurSrc = U(progKawase, "uTex");
export const uBlurRes = U(progKawase, "uRes");
export const uBlurOffset = U(progKawase, "uOffset");

// Final pass
export const uFinalSim = U(progFinal, "uSim");
export const uFinalB0 = U(progFinal, "uBloom0");
export const uFinalB1 = U(progFinal, "uBloom1");
export const uFinalB2 = U(progFinal, "uBloom2");
export const uFinalB3 = U(progFinal, "uBloom3");
export const uFinalB4 = U(progFinal, "uBloom4");
export const uFinalRes = U(progFinal, "uRes");
export const uFinalTime = U(progFinal, "uTime");
export const uFinalFrame = U(progFinal, "uFrame");

// Convenience
export function set1f(prog: WebGLProgram, name: string, v: number) {
  gl.uniform1f(U(prog, name), v);
}
