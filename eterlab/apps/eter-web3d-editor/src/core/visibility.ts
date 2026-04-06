import * as THREE from "three";
import { getSelectableRoots } from "./selection";
import { refreshLayers } from "../ui/layers";
import { transform } from "./input";

export function applyVisibility(scene: THREE.Scene) {
  for (const o of getSelectableRoots(scene)) {
    const vis = (o.userData.visible !== false);
    o.visible = vis;
  }
}

export function applySolo(scene: THREE.Scene, soloTarget: THREE.Object3D | null) {
  if (!soloTarget) {
    for (const o of getSelectableRoots(scene)) {
      o.visible = (o.userData.visible !== false);
    }
    return;
  }
  for (const o of getSelectableRoots(scene)) {
    o.visible = (o === soloTarget) && (o.userData.visible !== false);
  }
}

export function toggleLock(
  obj: THREE.Object3D | null,
  selected: THREE.Object3D | null,
  scene: THREE.Scene
) {
  if (!obj) return;
  obj.userData.locked = !obj.userData.locked;
  if (selected === obj) {
    transform.detach();
    if (!obj.userData.locked) transform.attach(obj);
  }
  refreshLayers(scene);
}