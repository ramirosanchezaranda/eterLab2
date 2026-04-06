/**
 * Normal Map Generator
 * Genera normal maps a partir de imágenes para dar relieve 3D
 */

import * as THREE from "three";
import { patchMeshForDeform } from "./deform";
import { setSelected, getSelectableRoots } from "./selection";
import { refreshLayers } from "../ui/layers";
import { quality } from "./quality";

export interface NormalMapOptions {
  strength: number;      // Intensidad del relieve (0-5)
  blur: number;          // Suavizado (0-5)
  invertR: boolean;      // Invertir canal R
  invertG: boolean;      // Invertir canal G
  useDisplacement: boolean; // Usar como displacement map también
  displacementScale: number; // Escala del displacement
}

const defaultOptions: NormalMapOptions = {
  strength: 1.0,
  blur: 1,
  invertR: false,
  invertG: false,
  useDisplacement: true,
  displacementScale: 0.3
};

/**
 * Genera un normal map a partir de una imagen usando Sobel
 */
function generateNormalMapFromImage(
  image: HTMLImageElement | HTMLCanvasElement,
  options: NormalMapOptions
): HTMLCanvasElement {
  const width = image.width;
  const height = image.height;
  
  // Canvas para la imagen original
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = width;
  srcCanvas.height = height;
  const srcCtx = srcCanvas.getContext('2d')!;
  srcCtx.drawImage(image, 0, 0);
  
  // Obtener datos de imagen y convertir a escala de grises
  const srcData = srcCtx.getImageData(0, 0, width, height);
  const grayData = new Float32Array(width * height);
  
  for (let i = 0; i < width * height; i++) {
    const r = srcData.data[i * 4];
    const g = srcData.data[i * 4 + 1];
    const b = srcData.data[i * 4 + 2];
    grayData[i] = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
  }
  
  // Aplicar blur si es necesario
  if (options.blur > 0) {
    applyGaussianBlur(grayData, width, height, options.blur);
  }
  
  // Canvas de salida
  const dstCanvas = document.createElement('canvas');
  dstCanvas.width = width;
  dstCanvas.height = height;
  const dstCtx = dstCanvas.getContext('2d')!;
  const dstData = dstCtx.createImageData(width, height);
  
  const strength = options.strength;
  
  // Generar normal map usando operador Sobel
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      
      // Muestrear vecinos (con wrap)
      const tl = grayData[((y - 1 + height) % height) * width + ((x - 1 + width) % width)];
      const t  = grayData[((y - 1 + height) % height) * width + x];
      const tr = grayData[((y - 1 + height) % height) * width + ((x + 1) % width)];
      const l  = grayData[y * width + ((x - 1 + width) % width)];
      const r  = grayData[y * width + ((x + 1) % width)];
      const bl = grayData[((y + 1) % height) * width + ((x - 1 + width) % width)];
      const b  = grayData[((y + 1) % height) * width + x];
      const br = grayData[((y + 1) % height) * width + ((x + 1) % width)];
      
      // Sobel operators
      let dX = (tr + 2 * r + br) - (tl + 2 * l + bl);
      let dY = (bl + 2 * b + br) - (tl + 2 * t + tr);
      
      dX *= strength;
      dY *= strength;
      
      if (options.invertR) dX = -dX;
      if (options.invertG) dY = -dY;
      
      // Normalizar
      const dZ = 1.0;
      const len = Math.sqrt(dX * dX + dY * dY + dZ * dZ);
      
      let nx = dX / len;
      let ny = dY / len;
      let nz = dZ / len;
      
      // Convertir de [-1,1] a [0,255]
      dstData.data[idx * 4]     = Math.floor((nx * 0.5 + 0.5) * 255);
      dstData.data[idx * 4 + 1] = Math.floor((ny * 0.5 + 0.5) * 255);
      dstData.data[idx * 4 + 2] = Math.floor((nz * 0.5 + 0.5) * 255);
      dstData.data[idx * 4 + 3] = 255;
    }
  }
  
  dstCtx.putImageData(dstData, 0, 0);
  return dstCanvas;
}

/**
 * Aplica blur gaussiano simple
 */
function applyGaussianBlur(data: Float32Array, width: number, height: number, radius: number): void {
  const kernel = createGaussianKernel(radius);
  const temp = new Float32Array(data.length);
  
  // Horizontal pass
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0;
      let weightSum = 0;
      for (let i = -radius; i <= radius; i++) {
        const xi = (x + i + width) % width;
        const weight = kernel[i + radius];
        sum += data[y * width + xi] * weight;
        weightSum += weight;
      }
      temp[y * width + x] = sum / weightSum;
    }
  }
  
  // Vertical pass
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0;
      let weightSum = 0;
      for (let i = -radius; i <= radius; i++) {
        const yi = (y + i + height) % height;
        const weight = kernel[i + radius];
        sum += temp[yi * width + x] * weight;
        weightSum += weight;
      }
      data[y * width + x] = sum / weightSum;
    }
  }
}

function createGaussianKernel(radius: number): number[] {
  const size = radius * 2 + 1;
  const kernel = new Array(size);
  const sigma = radius / 3;
  
  for (let i = 0; i < size; i++) {
    const x = i - radius;
    kernel[i] = Math.exp(-(x * x) / (2 * sigma * sigma));
  }
  
  return kernel;
}

/**
 * Crea un plano 3D con imagen, normal map y displacement
 */
export function createImagePlaneWithNormalMap(
  texture: THREE.Texture,
  scene: THREE.Scene,
  fileName: string,
  options: Partial<NormalMapOptions> = {}
): THREE.Mesh {
  const opts = { ...defaultOptions, ...options };
  const image = texture.image as HTMLImageElement;
  const aspectRatio = image.width / image.height;
  
  // Generar normal map
  const normalCanvas = generateNormalMapFromImage(image, opts);
  const normalTexture = new THREE.CanvasTexture(normalCanvas);
  normalTexture.wrapS = THREE.RepeatWrapping;
  normalTexture.wrapT = THREE.RepeatWrapping;
  
  // Geometría con alta tessellation para displacement
  const segments = opts.useDisplacement ? quality.planeSegments * 4 : quality.planeSegments;
  const height = 2;
  const width = height * aspectRatio;
  
  const geo = new THREE.PlaneGeometry(width, height, segments, segments);
  geo.computeVertexNormals();
  
  // Material con normal map
  const mat = new THREE.MeshPhysicalMaterial({
    map: texture,
    normalMap: normalTexture,
    normalScale: new THREE.Vector2(opts.strength, opts.strength),
    side: THREE.DoubleSide,
    roughness: 0.4,
    metalness: 0.1,
    clearcoat: 0.2,
    clearcoatRoughness: 0.3,
  });
  
  // Aplicar displacement si está habilitado
  if (opts.useDisplacement) {
    // Crear displacement map desde la imagen en escala de grises
    const dispCanvas = document.createElement('canvas');
    dispCanvas.width = image.width;
    dispCanvas.height = image.height;
    const dispCtx = dispCanvas.getContext('2d')!;
    dispCtx.drawImage(image, 0, 0);
    
    const dispTexture = new THREE.CanvasTexture(dispCanvas);
    mat.displacementMap = dispTexture;
    mat.displacementScale = opts.displacementScale;
    mat.displacementBias = -opts.displacementScale / 2;
  }
  
  const mesh = new THREE.Mesh(geo, mat);
  
  // Posición única
  const existingCount = getSelectableRoots(scene).length;
  const angle = existingCount * 0.8;
  const radius = 1.5 + existingCount * 0.3;
  mesh.position.set(
    Math.cos(angle) * radius,
    0.8,
    Math.sin(angle) * radius
  );
  
  mesh.name = fileName.replace(/\.(png|jpg|jpeg|gif|webp|svg)$/i, "") || "NormalMapPlane";
  mesh.userData._rootSelectable = true;
  mesh.userData.locked = false;
  mesh.userData.visible = true;
  mesh.userData._qualitySegments = segments;
  mesh.userData._isImagePlane = true;
  mesh.userData._hasNormalMap = true;
  mesh.userData._normalMapOptions = opts;
  
  scene.add(mesh);
  patchMeshForDeform(mesh);
  setSelected(mesh, scene);
  refreshLayers(scene);
  
  console.log(`✅ NormalMap Plane creado - "${mesh.name}" (${image.width}x${image.height}) Strength: ${opts.strength}`);
  
  return mesh;
}

/**
 * Configura el input de archivo para importar imágenes con normal map
 */
export function setupNormalMapImport(
  scene: THREE.Scene,
  fileInput: HTMLInputElement,
  frameSelected: () => void,
  getOptions: () => Partial<NormalMapOptions>
): void {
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
        
        createImagePlaneWithNormalMap(texture, scene, file.name, getOptions());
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
 * Actualiza el normal map de un objeto existente
 */
export function updateNormalMapOptions(
  mesh: THREE.Mesh,
  options: Partial<NormalMapOptions>
): void {
  if (!mesh.userData._hasNormalMap) return;
  
  const mat = mesh.material as THREE.MeshPhysicalMaterial;
  if (!mat.map) return;
  
  const currentOpts = mesh.userData._normalMapOptions || defaultOptions;
  const newOpts = { ...currentOpts, ...options };
  mesh.userData._normalMapOptions = newOpts;
  
  // Regenerar normal map
  const image = mat.map.image as HTMLImageElement | HTMLCanvasElement;
  const normalCanvas = generateNormalMapFromImage(image, newOpts);
  
  if (mat.normalMap) {
    mat.normalMap.dispose();
  }
  
  mat.normalMap = new THREE.CanvasTexture(normalCanvas);
  mat.normalScale.set(newOpts.strength, newOpts.strength);
  
  // Actualizar displacement
  if (newOpts.useDisplacement && mat.displacementMap) {
    mat.displacementScale = newOpts.displacementScale;
    mat.displacementBias = -newOpts.displacementScale / 2;
  }
  
  mat.needsUpdate = true;
  console.log(`🔄 NormalMap actualizado - Strength: ${newOpts.strength}`);
}
