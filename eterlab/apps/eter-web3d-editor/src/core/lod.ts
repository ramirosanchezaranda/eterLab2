/**
 * Sistema LOD (Level of Detail) para feel Spline
 * Evita faceting en objetos circulares con tessellation inteligente
 */

import * as THREE from "three";
import { quality } from "./quality";

// Cache de geometrías para reuso
const geoCache = new Map<string, THREE.BufferGeometry>();

/**
 * Parámetros de tessellation por tipo de geometría
 */
interface LODParams {
  low: number;
  high: number;
}

const lodParams: Record<string, LODParams> = {
  sphere: { low: 16, high: 64 },
  torus: { low: 16, high: 48 },
  torusKnot: { low: 64, high: 128 },
  cylinder: { low: 16, high: 48 },
  cone: { low: 16, high: 48 },
  circle: { low: 32, high: 128 }
};

/**
 * Crea o recupera geometría LOW del cache
 */
export function makeGeoLow(type: 'sphere' | 'torus' | 'torusKnot' | 'cylinder' | 'cone' | 'circle', params?: any): THREE.BufferGeometry {
  const key = `${type}_low`;
  
  if (geoCache.has(key)) {
    return geoCache.get(key)!;
  }
  
  let geo: THREE.BufferGeometry;
  const segs = lodParams[type].low;
  
  switch (type) {
    case 'sphere':
      geo = new THREE.SphereGeometry(params?.radius || 0.75, segs, segs);
      break;
    case 'torus':
      geo = new THREE.TorusGeometry(
        params?.radius || 0.5,
        params?.tube || 0.2,
        segs,
        Math.floor(segs * 1.5)
      );
      break;
    case 'torusKnot':
      geo = new THREE.TorusKnotGeometry(
        params?.radius || 0.4,
        params?.tube || 0.15,
        segs,
        Math.floor(segs / 4)
      );
      break;
    case 'cylinder':
      geo = new THREE.CylinderGeometry(
        params?.radiusTop || 0.5,
        params?.radiusBottom || 0.5,
        params?.height || 1.5,
        segs
      );
      break;
    case 'cone':
      geo = new THREE.ConeGeometry(
        params?.radius || 0.5,
        params?.height || 1.5,
        segs
      );
      break;
    case 'circle':
      geo = new THREE.CircleGeometry(params?.radius || 0.75, segs);
      break;
    default:
      geo = new THREE.SphereGeometry(0.75, segs, segs);
  }
  
  geo.computeVertexNormals();
  geoCache.set(key, geo);
  
  return geo;
}

/**
 * Crea o recupera geometría HIGH del cache
 */
export function makeGeoHigh(type: 'sphere' | 'torus' | 'torusKnot' | 'cylinder' | 'cone' | 'circle', params?: any): THREE.BufferGeometry {
  const key = `${type}_high`;
  
  if (geoCache.has(key)) {
    return geoCache.get(key)!;
  }
  
  let geo: THREE.BufferGeometry;
  const segs = lodParams[type].high;
  
  switch (type) {
    case 'sphere':
      geo = new THREE.SphereGeometry(params?.radius || 0.75, segs, segs);
      break;
    case 'torus':
      geo = new THREE.TorusGeometry(
        params?.radius || 0.5,
        params?.tube || 0.2,
        segs,
        Math.floor(segs * 1.5)
      );
      break;
    case 'torusKnot':
      geo = new THREE.TorusKnotGeometry(
        params?.radius || 0.4,
        params?.tube || 0.15,
        segs,
        Math.floor(segs / 4)
      );
      break;
    case 'cylinder':
      geo = new THREE.CylinderGeometry(
        params?.radiusTop || 0.5,
        params?.radiusBottom || 0.5,
        params?.height || 1.5,
        segs
      );
      break;
    case 'cone':
      geo = new THREE.ConeGeometry(
        params?.radius || 0.5,
        params?.height || 1.5,
        segs
      );
      break;
    case 'circle':
      geo = new THREE.CircleGeometry(params?.radius || 0.75, segs);
      break;
    default:
      geo = new THREE.SphereGeometry(0.75, segs, segs);
  }
  
  geo.computeVertexNormals();
  geoCache.set(key, geo);
  
  return geo;
}

/**
 * Aplica LOD a un mesh según si está seleccionado o la distancia a cámara
 */
export function applyLOD(
  mesh: THREE.Mesh,
  selected: boolean,
  cameraDistance: number,
  type: 'sphere' | 'torus' | 'torusKnot' | 'cylinder' | 'cone' | 'circle',
  params?: any
): void {
  const threshold = 10; // distancia umbral para cambiar LOD
  const useHigh = selected || cameraDistance < threshold;
  
  const currentGeo = mesh.geometry;
  const targetGeo = useHigh ? makeGeoHigh(type, params) : makeGeoLow(type, params);
  
  // Solo cambiar si es diferente (evitar recreación innecesaria)
  if (currentGeo !== targetGeo) {
    mesh.geometry = targetGeo;
    // No dispose del cache
  }
}

/**
 * Actualiza LOD de todos los meshes en la escena
 */
export function updateSceneLOD(scene: THREE.Scene, camera: THREE.Camera, selected: THREE.Object3D | null): void {
  scene.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    if (!obj.userData._rootSelectable) return;
    if (!obj.userData._lodType) return;
    
    const mesh = obj as THREE.Mesh;
    const distance = camera.position.distanceTo(mesh.position);
    const isSelected = selected === mesh;
    
    applyLOD(mesh, isSelected, distance, obj.userData._lodType, obj.userData._lodParams);
  });
}

/**
 * Limpia el cache de geometrías (llamar al cambiar calidad global)
 */
export function clearGeoCache(): void {
  geoCache.forEach(geo => geo.dispose());
  geoCache.clear();
}
