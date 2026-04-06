/**
 * Generador de geometría 3D a partir de mapas de altura (height maps)
 */

import * as THREE from "three";

export function createHeightMapMesh(image: HTMLImageElement, options?: { scale?: number }) {
  const width = image.width;
  const height = image.height;
  const scale = options?.scale ?? 1.0;

  // Crear canvas temporal para leer píxeles
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(image, 0, 0, width, height);
  const imgData = ctx.getImageData(0, 0, width, height).data;

  // Crear geometría de plano subdividido
  const geometry = new THREE.PlaneGeometry(2, 2, width - 1, height - 1);

  // Modificar vértices según brillo
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const brightness = imgData[idx] / 255; // Solo canal R
      const vertIdx = y * width + x;
      geometry.attributes.position.setZ(vertIdx, brightness * scale);
    }
  }
  geometry.computeVertexNormals();

  const texture = new THREE.Texture(image);
  texture.needsUpdate = true;
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    displacementMap: texture,
    displacementScale: scale * 0.5,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "HeightMapMesh";
  mesh.userData._rootSelectable = true;
  return mesh;
}
