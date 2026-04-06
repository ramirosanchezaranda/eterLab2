/**
 * Gestión de interacción con el canvas
 * Incluye raycast para selección de objetos y manejo de eventos de mouse/teclado
 */

import * as THREE from "three";
import { setSelected, isInTransformGizmo } from "./selection";

let raycaster: THREE.Raycaster;
let mouse: THREE.Vector2;

/**
 * Inicializa el sistema de raycasting y eventos del canvas
 */
export function initCanvasInteraction(
  canvas: HTMLCanvasElement,
  camera: THREE.Camera,
  scene: THREE.Scene,
  transform: any,
  ground: THREE.Object3D | null,
  applySoloFn: () => void,
  setSoloTarget: (obj: THREE.Object3D | null) => void,
) {
  raycaster = new THREE.Raycaster();
  mouse = new THREE.Vector2();

  // Selección con click (sin Shift)
  canvas.addEventListener("pointerdown", (e) => {
    if (transform.dragging) return;
    if (e.shiftKey) return; // Shift+drag es para tweak

    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);

    raycaster.setFromCamera(mouse, camera);
    const hits = raycaster
      .intersectObjects(scene.children, true)
      .filter(
        (h) =>
          h.object &&
          (h.object as any).isMesh &&
          h.object !== ground &&
          !h.object.userData?._neverSelect &&
          !isInTransformGizmo(h.object),
      );

    if (hits.length) {
      let o = hits[0].object;
      // Subir en el árbol hasta encontrar el root seleccionable
      while (o.parent && o.parent !== scene && !o.userData._rootSelectable) {
        o = o.parent;
      }
      setSelected(o, scene);
    } else {
      setSoloTarget(null);
      applySoloFn();
      setSelected(null, scene);
    }
  });

  console.log("✅ Canvas interaction initialized");
}
