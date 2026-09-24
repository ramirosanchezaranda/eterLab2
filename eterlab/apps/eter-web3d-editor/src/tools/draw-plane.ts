import * as THREE from "three";

const PIVOT = new THREE.Vector3(0, 1, 0);

/** Plano de dibujo perpendicular a la cámara que pasa por (0, 1, 0), recalculado en cada llamada. */
export function cameraFacingPlane(camera: THREE.Camera): () => THREE.Plane {
  const plane = new THREE.Plane();
  const dir = new THREE.Vector3();
  return () => {
    camera.getWorldDirection(dir);
    return plane.setFromNormalAndCoplanarPoint(dir.negate(), PIVOT);
  };
}
