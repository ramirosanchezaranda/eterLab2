// Acciones del editor que disparan varios refrescos de UI a la vez.
import type * as THREE from "three";
import { deleteSelected, setSelected } from "./core/selection";
import { refreshMaterialUI } from "./ui/material";

/** Selecciona (o deselecciona con null) y sincroniza gizmo, capas y panel de material. */
export function select(scene: THREE.Scene, obj: THREE.Object3D | null): void {
  setSelected(obj, scene);
  refreshMaterialUI();
}

export function deleteSelection(scene: THREE.Scene): void {
  deleteSelected(scene);
  refreshMaterialUI();
}
