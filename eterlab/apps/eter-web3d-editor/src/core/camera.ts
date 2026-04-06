// ARCHIVO CORREGIDO: apps/eter-web3d-editor/src/core/camera.ts
// Cambios:
// 1. Renombrada función frameSelected a frameObject para evitar conflicto
//    con la función del mismo nombre en selection.ts
// 2. Añadido export de frameSelected como alias para compatibilidad

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

/**
 * Crea y retorna la cámara principal de la escena
 */
export function createCamera() {
  const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 200);
  camera.position.set(2.4, 1.6, 3.2);
  return camera;
}

/**
 * Centra y ajusta la cámara y el target del orbit al objeto especificado.
 * @param obj Objeto a encuadrar (THREE.Object3D)
 * @param camera Cámara de la escena (THREE.PerspectiveCamera)
 * @param orbit Instancia de OrbitControls
 * 
 * NOTA: Esta función recibe el objeto como parámetro, a diferencia de
 * frameSelected en selection.ts que usa la variable global 'selected'
 */
export function frameObject(
  obj: THREE.Object3D | null,
  camera: THREE.PerspectiveCamera,
  orbit: OrbitControls
) {
  if (!obj) return;
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3()).length();
  const center = box.getCenter(new THREE.Vector3());
  orbit.target.copy(center);
  camera.position.copy(center).add(
    new THREE.Vector3(1, 0.6, 1)
      .normalize()
      .multiplyScalar(Math.max(2.0, size * 1.2))
  );
  camera.near = Math.max(0.01, size / 100);
  camera.far = Math.max(50, size * 20);
  camera.updateProjectionMatrix();
}

/**
 * Alias para compatibilidad con código existente que importa frameSelected de este módulo
 * @deprecated Usar frameObject en su lugar para mayor claridad
 */
export const frameSelected = frameObject;
