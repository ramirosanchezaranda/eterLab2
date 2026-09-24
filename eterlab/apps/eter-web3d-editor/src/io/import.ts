// Importación de archivos: modelos GLB/GLTF, imágenes como plano y normal maps.
import type * as THREE from "three";
import { setupGLBImport } from "../core/assets";
import { setupImageImport } from "../core/imageAsPlane";
import {
  type NormalMapOptions,
  setupNormalMapImport,
  updateNormalMapOptions,
} from "../core/normalMapGenerator";
import { frameSelected, getSelectableRoots } from "../core/selection";
import type { Editor } from "../editor";

const input = (id: string) => document.getElementById(id) as HTMLInputElement | null;

function initNormalMapImport(scene: THREE.Scene, frame: () => void): void {
  const fileInput = input("fileImageNormal");
  if (!fileInput) return;

  const options: Partial<NormalMapOptions> = {
    strength: 1.0,
    blur: 1,
    invertR: false,
    invertG: false,
    useDisplacement: true,
    displacementScale: 0.3,
  };
  let lastMesh: THREE.Mesh | null = null;

  setupNormalMapImport(
    scene,
    fileInput,
    () => {
      frame();
      lastMesh =
        (getSelectableRoots(scene).find(
          (o) => (o as THREE.Mesh).isMesh && o.userData._hasNormalMap,
        ) as THREE.Mesh | undefined) ?? null;
    },
    () => options,
  );

  const bindSlider = (id: string, key: "strength" | "displacementScale") => {
    const slider = input(id);
    const label = document.getElementById(`${id}Val`);
    slider?.addEventListener("input", () => {
      options[key] = parseFloat(slider.value);
      if (label) label.textContent = slider.value;
      if (lastMesh) updateNormalMapOptions(lastMesh, { [key]: options[key] });
    });
  };
  bindSlider("normalStrength", "strength");
  bindSlider("dispScale", "displacementScale");
}

export function initImport({ scene, camera, orbit }: Editor): void {
  const frame = () => frameSelected(camera, orbit);

  const glbInput = input("fileGlb");
  if (glbInput) setupGLBImport(scene, glbInput, frame);

  const imageInput = input("fileImage");
  if (imageInput) setupImageImport(scene, imageInput, frame);

  initNormalMapImport(scene, frame);
}
