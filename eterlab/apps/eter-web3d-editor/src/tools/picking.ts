// Click en el canvas: coloca (si placement está activo) o selecciona el objeto bajo el cursor.
import * as THREE from "three";
import { select } from "../actions";
import { isInTransformGizmo } from "../core/selection";
import type { Editor } from "../editor";
import type { Placement } from "./placement";

interface Hit {
  distance: number;
  object: THREE.Object3D;
}

function isSelectableHit({ object }: THREE.Intersection): boolean {
  return (
    (object as THREE.Mesh).isMesh === true &&
    !object.userData?._neverSelect &&
    !isInTransformGizmo(object)
  );
}

// MarchingCubes (metaballs) no siempre devuelve hits de raycast: se aproxima con una esfera.
function metaballHits(scene: THREE.Scene, ray: THREE.Ray): Hit[] {
  const hits: Hit[] = [];
  scene.traverse((obj) => {
    if (obj.name !== "Metaballs") return;
    const center = obj.getWorldPosition(new THREE.Vector3());
    const sphere = new THREE.Sphere(center, (obj.scale?.x || 1) * 1.5);
    const point = ray.intersectSphere(sphere, new THREE.Vector3());
    if (point) hits.push({ distance: ray.origin.distanceTo(point), object: obj });
  });
  return hits.sort((a, b) => a.distance - b.distance);
}

function selectableRoot(scene: THREE.Scene, object: THREE.Object3D): THREE.Object3D {
  let root = object;
  while (root.parent && root.parent !== scene && !root.userData._rootSelectable) root = root.parent;
  return root;
}

export function initPicking(
  { canvas, camera, scene, transform }: Editor,
  placement: Placement,
  isRibbonActive: () => boolean,
): void {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  canvas.addEventListener("pointerdown", (e) => {
    // El ribbon captura sus propios clicks; con Alt se arrastran objetos.
    if (isRibbonActive() && e.button === 0) return;
    if (transform.dragging || e.shiftKey) return;

    const rect = canvas.getBoundingClientRect();
    pointer.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -(((e.clientY - rect.top) / rect.height) * 2 - 1),
    );
    raycaster.setFromCamera(pointer, camera);

    if (placement.tryPlace(raycaster.ray)) return;

    const hits: Hit[] = raycaster.intersectObjects(scene.children, true).filter(isSelectableHit);
    const [first] = hits.length ? hits : metaballHits(scene, raycaster.ray);
    select(scene, first ? selectableRoot(scene, first.object) : null);
  });
}
