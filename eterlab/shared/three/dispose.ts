import type * as THREE from "three";

/** Libera uno o varios materiales (Mesh.material puede ser un array). */
export function disposeMaterial(material: THREE.Material | THREE.Material[] | undefined): void {
  if (Array.isArray(material)) {
    for (const m of material) m.dispose();
  } else {
    material?.dispose();
  }
}

/**
 * Libera la memoria de GPU de geometrías y materiales de `root` y sus hijos.
 * No libera texturas: suelen estar compartidas (envMap, mapas de presets) y
 * liberarlas rompería otros objetos que las siguen usando.
 */
export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((node) => {
    const { geometry, material } = node as Partial<THREE.Mesh>;
    geometry?.dispose();
    disposeMaterial(material);
  });
}
