/**
 * Image as Plane - Carga imágenes como planos 3D texturizados
 * El plano tiene alta tessellation para permitir deformaciones
 */

import * as THREE from "three";
import { patchMeshForDeform } from "./deform";
import { setSelected } from "./selection";
import { refreshLayers } from "../ui/layers";
import { quality } from "./quality";

/**
 * Crea un plano con una imagen como textura
 * Alta tessellation para deformaciones suaves
 */
export function createImagePlane(
  texture: THREE.Texture,
  scene: THREE.Scene,
  fileName: string
): THREE.Mesh {
  const image = texture.image as HTMLImageElement;
  const aspectRatio = image.width / image.height;
  
  const segments = quality.planeSegments * 2;
  const height = 2;
  const width = height * aspectRatio;
  
  const geo = new THREE.PlaneGeometry(width, height, segments, segments);
  geo.computeVertexNormals();
  
  const mat = new THREE.MeshPhysicalMaterial({
    map: texture,
    side: THREE.DoubleSide,
    transparent: true,
    alphaTest: 0.1,
    roughness: 0.4,
    metalness: 0.0,
    clearcoat: 0.3,
    clearcoatRoughness: 0.2,
  });
  
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = fileName.replace(/\.(png|jpg|jpeg|gif|webp|svg)$/i, "") || "ImagePlane";
  mesh.userData._rootSelectable = true;
  mesh.userData.locked = false;
  mesh.userData.visible = true;
  mesh.userData._qualitySegments = segments;
  mesh.userData._isImagePlane = true;
  mesh.userData._imageAspectRatio = aspectRatio;
  
  mesh.position.set(0, 1, 0);
  
  scene.add(mesh);
  patchMeshForDeform(mesh);
  setSelected(mesh, scene);
  refreshLayers(scene);
  
  console.log(`✅ ImagePlane creado - "${mesh.name}" (${image.width}x${image.height}) Segments: ${segments}x${segments}`);
  
  return mesh;
}

/**
 * Configura el input de archivo para importar imágenes como planos 3D
 */
export function setupImageImport(
  scene: THREE.Scene,
  fileInput: HTMLInputElement,
  frameSelected: () => void
) {
  const loader = new THREE.TextureLoader();
  
  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    
    if (!file.type.startsWith("image/")) {
      alert("Por favor selecciona un archivo de imagen válido.");
      return;
    }
    
    const url = URL.createObjectURL(file);
    
    loader.load(
      url,
      (texture) => {
        URL.revokeObjectURL(url);
        
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.anisotropy = 16;
        
        createImagePlane(texture, scene, file.name);
        frameSelected();
      },
      undefined,
      (err) => {
        console.error("Error cargando imagen:", err);
        URL.revokeObjectURL(url);
        alert("No se pudo cargar la imagen.");
      }
    );
    
    fileInput.value = "";
  });
}

/**
 * Actualiza la geometría de un ImagePlane cuando cambia la calidad
 */
export function updateImagePlaneQuality(mesh: THREE.Mesh): void {
  if (!mesh.userData._isImagePlane) return;
  
  const aspectRatio = mesh.userData._imageAspectRatio || 1;
  const oldSegments = mesh.userData._qualitySegments;
  const newSegments = quality.planeSegments * 2;
  
  if (oldSegments === newSegments) return;
  
  const height = 2;
  const width = height * aspectRatio;
  
  const oldGeometry = mesh.geometry;
  const newGeometry = new THREE.PlaneGeometry(width, height, newSegments, newSegments);
  newGeometry.computeVertexNormals();
  
  mesh.geometry = newGeometry;
  mesh.userData._qualitySegments = newSegments;
  oldGeometry.dispose();
  
  patchMeshForDeform(mesh);
  
  console.log(`🔄 ImagePlane "${mesh.name}" actualizado - Segments: ${newSegments}x${newSegments}`);
}
