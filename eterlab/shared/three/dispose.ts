import type * as THREE from "three";

/**
 * Libera la memoria de GPU de geometrías y materiales de `root` y sus hijos.
 * No libera texturas: suelen estar compartidas (envMap, mapas de presets) y
 * liberarlas rompería otros objetos que las siguen usando.
 */
export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((node) => {
    const { geometry, material } = node as Partial<THREE.Mesh>;
    geometry?.dispose();
    if (Array.isArray(material)) {
      for (const m of material) m.dispose();
    } else {
      material?.dispose();
    }
  });
}
