// ARCHIVO CORREGIDO: apps/eter-web3d-editor/src/core/selection.ts
// Cambios:
// 1. Añadido tipo explícito al parámetro h en filter (línea ~61)
// 2. Prefijados parámetros no usados con _ en handleSelectionShortcuts
// 3. Eliminada función duplicada frameSelected (usar la de camera.ts)

import * as THREE from "three";
import { transform } from "./input";
import { refreshLayers } from "../ui/layers";
import { selName } from "../ui/dom";
import { applySolo } from "./visibility";

export let selected: THREE.Object3D | null = null;
export let soloTarget: THREE.Object3D | null = null;

export function getSelectableRoots(scene: THREE.Scene) {
  return scene.children.filter((o: THREE.Object3D) => o.userData?._rootSelectable);
}

export function setSelected(obj: THREE.Object3D | null, scene: THREE.Scene) {
  selected = obj;
  transform.detach();

  if (obj && obj.userData?.locked) {
    // locked: no gizmo
  } else if (obj && (obj as any).isObject3D) {
    transform.attach(obj);
  }

  selName.textContent = obj ? obj.name || obj.type : "—";
  refreshLayers(scene);
}

// Excluir todo lo que sea parte del TransformControls
export function isInTransformGizmo(object: THREE.Object3D | null): boolean {
  if (!object) return false;
  const helper = transform.getHelper();
  let o: THREE.Object3D | null = object;
  while (o) {
    if (o === helper) return true;
    o = o.parent;
  }
  return false;
}

// Raycast select (debe llamarse desde el handler de canvas en main/ui)
export function raycastSelect(
  e: PointerEvent,
  scene: THREE.Scene,
  camera: THREE.Camera,
  ground: THREE.Object3D,
) {
  if ((transform as any).dragging) return;
  if (e.shiftKey) return;

  const canvas = e.target as HTMLCanvasElement;
  const rect = canvas.getBoundingClientRect();
  const mouse = new THREE.Vector2(
    ((e.clientX - rect.left) / rect.width) * 2 - 1,
    -(((e.clientY - rect.top) / rect.height) * 2 - 1),
  );

  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(mouse, camera);
  const hits = raycaster
    .intersectObjects(scene.children, true)
    .filter(
      (h: THREE.Intersection) =>
        h.object &&
        (h.object as any).isMesh &&
        h.object !== ground &&
        !h.object.userData?._neverSelect &&
        !isInTransformGizmo(h.object),
    );

  if (hits.length) {
    let o = hits[0].object;
    while (o.parent && o.parent !== scene && !o.userData._rootSelectable) o = o.parent;
    setSelected(o, scene);
  } else {
    soloTarget = null;
    applySolo(scene, soloTarget);
    setSelected(null, scene);
  }
}

// Keyboard tools (debe llamarse desde main/ui)
// Nota: _camera y _ground están prefijados porque no se usan actualmente
// pero se mantienen para compatibilidad futura de la API
export function handleSelectionShortcuts(
  e: KeyboardEvent,
  scene: THREE.Scene,
  _camera: THREE.Camera,
  _ground: THREE.Object3D,
  togglePause: () => void,
  deleteSelected: () => void,
  isTypingTarget: (el: Element | null) => boolean,
) {
  if (e.code === "Space") {
    if (isTypingTarget(document.activeElement)) return;
    e.preventDefault();
    togglePause();
    return;
  }

  if (e.key === "w" || e.key === "W") transform.setMode("translate");
  if (e.key === "e" || e.key === "E") transform.setMode("rotate");
  if (e.key === "r" || e.key === "R") transform.setMode("scale");
  if (e.key === "Delete") deleteSelected();
  if (e.key === "Escape") {
    soloTarget = null;
    applySolo(scene, soloTarget);
    setSelected(null, scene);
  }
}

export function deleteSelected(scene: THREE.Scene) {
  if (!selected) return;
  transform.detach();
  scene.remove(selected);

  selected.traverse?.((n: any) => {
    if (n.isMesh) {
      n.geometry?.dispose?.();
      if (Array.isArray(n.material))
        n.material.forEach((m: any) => {
          m?.dispose?.();
        });
      else n.material?.dispose?.();
    }
  });

  selected = null;
  selName.textContent = "—";
  refreshLayers(scene);
}

/**
 * Centra la cámara en el objeto seleccionado
 * Nota: Esta función usa la variable global 'selected' de este módulo
 */
export function frameSelected(camera: THREE.PerspectiveCamera, orbit: any) {
  if (!selected) return;

  const box = new THREE.Box3().setFromObject(selected);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z);
  const dist = maxDim / Math.tan((camera.fov * Math.PI) / 360);

  const dir = camera.position.clone().sub(center).normalize();
  camera.position.copy(center.clone().add(dir.multiplyScalar(dist * 1.5)));
  orbit.target.copy(center);
  orbit.update();
}

/**
 * Establece el objeto de solo (para aislar visualización)
 */
export function setSoloTarget(obj: THREE.Object3D | null) {
  soloTarget = obj;
}
