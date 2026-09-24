// Aplica la configuración de calidad (core/quality) al renderer y al post-proceso.
import type * as THREE from "three";
import type { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { bloomPass, caPass, filmPass, fxaaPass, grainPass, vignettePass } from "./fx";
import { quality } from "./quality";

export function applyQualityToRenderer(
  renderer: THREE.WebGLRenderer,
  composer: EffectComposer,
): void {
  renderer.setPixelRatio(quality.pixelRatio);
  composer.setPixelRatio(quality.pixelRatio);

  const { clientWidth: width, clientHeight: height } = renderer.domElement;
  composer.setSize(width, height);

  if (fxaaPass) {
    fxaaPass.enabled = quality.fxaaEnabled;
    if (quality.fxaaEnabled) {
      fxaaPass.uniforms.resolution.value.set(
        1 / (width * quality.pixelRatio),
        1 / (height * quality.pixelRatio),
      );
    }
  }

  if (bloomPass) {
    bloomPass.enabled = quality.bloomEnabled;
    bloomPass.strength = quality.bloomStrength;
    bloomPass.radius = quality.bloomRadius;
    bloomPass.threshold = quality.bloomThreshold;
  }

  if (caPass) {
    caPass.enabled = quality.caEnabled;
    if (caPass.uniforms?.uAmount) caPass.uniforms.uAmount.value = quality.caAmount;
  }

  if (grainPass) {
    grainPass.enabled = quality.grainEnabled;
    if (grainPass.uniforms?.uAmount) grainPass.uniforms.uAmount.value = quality.grainAmount;
  }

  if (filmPass) {
    filmPass.enabled = quality.bloomEnabled && quality.preset !== "low";
    if (filmPass.uniforms?.uIntensity) {
      filmPass.uniforms.uIntensity.value = quality.bloomStrength || 0.0;
    }
  }

  if (vignettePass) {
    vignettePass.enabled = quality.preset === "high" || quality.preset === "ultra";
    if (vignettePass.uniforms?.uAmount) {
      vignettePass.uniforms.uAmount.value = quality.preset === "ultra" ? 0.35 : 0.12;
    }
    if (vignettePass.uniforms?.uSmooth) vignettePass.uniforms.uSmooth.value = 0.65;
  }
}
