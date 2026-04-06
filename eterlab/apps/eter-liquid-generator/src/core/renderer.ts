// ── Pipeline Three.js mínimo: renderer, scene, camera, material, uniforms ──

import {
  WebGLRenderer,
  Scene,
  OrthographicCamera,
  ShaderMaterial,
  Mesh,
  PlaneGeometry,
  Vector2,
  Vector3,
  Vector4,
  SRGBColorSpace,
  ACESFilmicToneMapping,
} from 'three';

import vertexShader from '../shaders/vertex.glsl?raw';
import fragmentShader from '../shaders/liquid.frag?raw';
import { params, MAX_PINS } from '../state/params';
import { canvas, bgTopEl, bgBottomEl, glassTintEl, lightColorEl } from '../ui/dom';
import { hexToRgb01 } from '../ui/helpers';

// ── Renderer ──
export const renderer = new WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
renderer.setClearColor(0x000000, 1);
renderer.outputColorSpace = SRGBColorSpace;
renderer.toneMapping = ACESFilmicToneMapping;

// ── Scene + Camera (full-screen quad) ──
export const scene = new Scene();
export const cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

// ── Uniform buffers para pins ──
export const uPins = new Array(MAX_PINS).fill(0).map(() => new Vector4(0, 0, 0, 0));
export const uPinW = new Float32Array(MAX_PINS);

// ── Uniforms ──
export const uniforms = {
  uRes: { value: new Vector2(1, 1) },
  uTime: { value: 0 },
  uSeed: { value: params.seed },

  // glass
  uSpeed:      { value: params.speed },
  uWarp:       { value: params.warp },
  uThickness:  { value: params.thickness },
  uIor:        { value: params.ior },
  uDispersion: { value: params.dispersion },
  uFilm:       { value: params.film },

  // post
  uContrast:   { value: params.contrast },
  uSaturation: { value: params.saturation },
  uVignette:   { value: params.vignette },

  // render
  uExposure:     { value: params.exposure },
  uQualitySteps: { value: params.qualitySteps },

  // shape
  uShapeType:   { value: params.shapeType },
  uShapeSize:   { value: params.shapeSize },
  uShapeRound:  { value: params.shapeRound },
  uTorus:       { value: new Vector2(params.torusR1, params.torusR2) },
  uCapsule:     { value: new Vector2(params.capsuleLen, params.capsuleRad) },
  uSmoothUnion: { value: params.smoothUnion },

  // pins
  uPinCount:   { value: 0 },
  uPins:       { value: uPins },
  uPinW:       { value: uPinW },
  uPinGlobal:  { value: params.pinGlobal },
  uPinFalloff: { value: params.pinFalloff },

  // colors
  uBgTop:      { value: new Vector3(...hexToRgb01(bgTopEl.value)) },
  uBgBottom:   { value: new Vector3(...hexToRgb01(bgBottomEl.value)) },
  uTint:       { value: new Vector3(...hexToRgb01(glassTintEl.value)) },
  uLightColor: { value: new Vector3(...hexToRgb01(lightColorEl.value)) },

  // light
  uLightYaw:   { value: params.lightYaw },
  uLightElev:  { value: params.lightElev },
  uLightPower: { value: params.lightPower },
};

// ── Material + Quad ──
const mat = new ShaderMaterial({ uniforms, vertexShader, fragmentShader });
const quad = new Mesh(new PlaneGeometry(2, 2), mat);
scene.add(quad);

/**
 * Sincroniza TODOS los uniforms desde el objeto params.
 * Útil después de un reset o bulk-update.
 */
export function refreshUniformsFromParams(): void {
  uniforms.uSeed.value = params.seed;

  uniforms.uSpeed.value      = params.speed;
  uniforms.uWarp.value       = params.warp;
  uniforms.uThickness.value  = params.thickness;
  uniforms.uIor.value        = params.ior;
  uniforms.uDispersion.value = params.dispersion;
  uniforms.uFilm.value       = params.film;

  uniforms.uContrast.value   = params.contrast;
  uniforms.uSaturation.value = params.saturation;
  uniforms.uVignette.value   = params.vignette;

  uniforms.uExposure.value     = params.exposure;
  uniforms.uQualitySteps.value = params.qualitySteps;

  uniforms.uShapeType.value   = params.shapeType;
  uniforms.uShapeSize.value   = params.shapeSize;
  uniforms.uShapeRound.value  = params.shapeRound;
  uniforms.uTorus.value.set(params.torusR1, params.torusR2);
  uniforms.uCapsule.value.set(params.capsuleLen, params.capsuleRad);
  uniforms.uSmoothUnion.value = params.smoothUnion;

  uniforms.uPinGlobal.value  = params.pinGlobal;
  uniforms.uPinFalloff.value = params.pinFalloff;

  uniforms.uLightYaw.value   = params.lightYaw;
  uniforms.uLightElev.value  = params.lightElev;
  uniforms.uLightPower.value = params.lightPower;

  renderer.toneMappingExposure = params.exposure;
}
