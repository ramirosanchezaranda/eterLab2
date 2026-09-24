// Presets de escena (luces + fondo) y color de fondo manual.
import * as THREE from "three";
import { applyScenePreset, type ScenePreset } from "../core/scene";
import { bgColorEl } from "../ui/dom";

const PRESET_BUTTONS: Record<string, ScenePreset> = {
  sceneStudio: "studio",
  sceneSunset: "sunset",
  sceneNight: "night",
  sceneUnderwater: "underwater",
  sceneNeon: "neon",
  sceneMinimal: "minimal",
};

export function initScenePanel(scene: THREE.Scene): void {
  for (const [id, preset] of Object.entries(PRESET_BUTTONS)) {
    document.getElementById(id)?.addEventListener("click", () => applyScenePreset(scene, preset));
  }

  bgColorEl?.addEventListener("input", () => {
    scene.background = new THREE.Color(bgColorEl.value);
  });
}
