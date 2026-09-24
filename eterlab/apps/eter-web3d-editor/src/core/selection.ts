import * as THREE from "three";
import { disposeObject3D } from "@shared/three/dispose";
import { transform } from "./input";
import { refreshLayers } from "../ui/layers";
import { selName } from "../ui/dom";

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

export function deleteSelected(scene: THREE.Scene) {
  if (!selected) return;
  transform.detach();
  scene.remove(selected);

  disposeObject3D(selected);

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
