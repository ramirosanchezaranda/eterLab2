import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { patchMeshForDeform } from "./deform";
import { setSelected } from "./selection";
import { refreshLayers } from "../ui/layers";

export function setupGLBImport(
  scene: THREE.Scene,
  fileInput: HTMLInputElement,
  frameSelected: () => void,
) {
  const loader = new GLTFLoader();

  fileInput.addEventListener("change", () => {
    const f = fileInput.files?.[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    loader.load(
      url,
      (gltf) => {
        URL.revokeObjectURL(url);
        const root = gltf.scene;
        root.name = f.name.replace(/\.(glb|gltf)$/i, "");
        root.userData._rootSelectable = true;
        root.userData.locked = false;
        root.userData.visible = true;
        root.position.set(0, 0, 0);
        scene.add(root);

        root.traverse((n: any) => {
          if (n.isMesh) {
            let m = n.material;
            if (Array.isArray(m)) m = m[0];
            if (m && !m.isMeshPhysicalMaterial) {
              const phys = new THREE.MeshPhysicalMaterial({
                color: m.color?.clone?.() ?? new THREE.Color(0xffffff),
                metalness: m.metalness ?? 0.0,
                roughness: m.roughness ?? 0.35,
                transmission: 0.0,
                envMapIntensity: 1.0,
              });
              n.material = phys;
            }
            patchMeshForDeform(n);
          }
        });

        setSelected(root, scene);
        frameSelected();
        refreshLayers(scene);
      },
      undefined,
      (err) => {
        console.error(err);
        alert("No se pudo cargar el GLB/GLTF.");
      },
    );
  });
}
