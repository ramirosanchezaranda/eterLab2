/**
 * Liquid Ribbon - Sistema avanzado de dibujo de cintas/tubos fluidos 3D
 * Con materiales premium, auto-loop, normal maps procedurales y animaciones loopables
 * 
 * Features:
 * 1) Auto-Loop: cierre por cercanía al inicio o auto-intersección
 * 2) TubeGeometry con CatmullRomCurve3
 * 3) Normal maps procedurales animables (ripple, noise, scratches, bumps)
 * 4) Animaciones de flujo loopables (water, lava, neon)
 * 5) Presets de material premium con PMREM environment
 * 6) Export/Import JSON
 */

import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

// ============================================================================
// CONFIGURACIÓN
// ============================================================================

// const MAX_POINTS = 300; // reserved for future capacity checks
const MIN_POINTS_FOR_TUBE = 4;
const MIN_POINTS_FOR_LOOP = 8;

// ============================================================================
// TIPOS
// ============================================================================

export type RibbonMaterialType = 'glass' | 'water' | 'metal' | 'chrome' | 'bubble' | 'candy' | 'lava' | 'neon';
export type NormalMapType = 'ripple' | 'noise' | 'scratches' | 'bumps';

export interface RibbonParams {
  radius: number;
  tubularSegments: number;
  radialSegments: number;
  tension: number;
  flowSpeed: number;
  spacing: number;
  smoothness: number;
  loopFactor: number;
  maxPins: number;
  materialType: RibbonMaterialType;
  normalMapType: NormalMapType;
  autoLoop: boolean;
}

export interface RibbonStroke {
  points: Array<{ x: number; y: number; z: number }>;
  params: RibbonParams;
  materialType: RibbonMaterialType;
  normalMapType: NormalMapType;
  closed: boolean;
}

const defaultParams: RibbonParams = {
  radius: 0.15,
  tubularSegments: 64,
  radialSegments: 16,
  tension: 0.5,
  flowSpeed: 1.0,
  spacing: 0.03,
  smoothness: 2,
  loopFactor: 2.5,
  maxPins: 200,
  materialType: 'glass',
  normalMapType: 'ripple',
  autoLoop: true
};

// Ribbons activos para animación
interface ActiveRibbon {
  mesh: THREE.Mesh;
  material: THREE.Material;
  normalMap: THREE.CanvasTexture | null;
  time: number;
  materialType: RibbonMaterialType;
  normalMapType: NormalMapType;
}

const activeRibbons: ActiveRibbon[] = [];

// Environment map compartido
let pmremGenerator: THREE.PMREMGenerator | null = null;
let environmentMap: THREE.Texture | null = null;

export function initEnvironment(renderer: THREE.WebGLRenderer): void {
  if (pmremGenerator) return;
  
  pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();
  
  const roomEnv = new RoomEnvironment();
  environmentMap = pmremGenerator.fromScene(roomEnv, 0.04).texture;
  
  console.log('🌍 Environment map inicializado');
}

// ============================================================================
// GENERADOR DE NORMAL MAP PROCEDURAL ANIMABLE
// ============================================================================

interface NormalMapAnimator {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  type: NormalMapType;
  size: number;
}

function createAnimatedNormalMap(type: NormalMapType, size: number = 128): NormalMapAnimator {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  
  return { canvas, ctx, texture, type, size };
}

/**
 * Actualiza el normal map basado en tiempo (para animación loopable)
 * Genera normal a partir de height function h(u,v,t) usando gradiente
 */
function updateNormalMapFrame(animator: NormalMapAnimator, time: number): void {
  const { ctx, size, type, texture } = animator;
  const imageData = ctx.createImageData(size, size);
  const data = imageData.data;
  
  // Tiempo normalizado para loopable (periodo = 4 segundos)
  const t = (time % 4.0) / 4.0;
  const epsilon = 1.0 / size;
  
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      
      const u = x / size;
      const v = y / size;
      
      // Calcular altura en punto central y vecinos para gradiente
      const h = heightFunction(u, v, t, type);
      const hx = heightFunction(u + epsilon, v, t, type);
      const hy = heightFunction(u, v + epsilon, t, type);
      
      // Calcular normal por diferencias finitas
      const scale = 2.0; // Escala de la normal
      let nx = (h - hx) * scale;
      let ny = (h - hy) * scale;
      let nz = 1.0;
      
      // Normalizar
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;
      
      // Convertir a 0-255 (tangent space normal)
      data[i] = Math.floor((nx * 0.5 + 0.5) * 255);
      data[i + 1] = Math.floor((ny * 0.5 + 0.5) * 255);
      data[i + 2] = Math.floor((nz * 0.5 + 0.5) * 255);
      data[i + 3] = 255;
    }
  }
  
  ctx.putImageData(imageData, 0, 0);
  texture.needsUpdate = true;
}

/**
 * Height function h(u,v,t) para diferentes tipos de normal map
 */
function heightFunction(u: number, v: number, t: number, type: NormalMapType): number {
  const phase = t * Math.PI * 2; // Fase para animación loopable
  
  switch (type) {
    case 'ripple': {
      // Ondas concéntricas que se expanden desde el centro
      const cx = 0.5, cy = 0.5;
      const dist = Math.sqrt((u - cx) ** 2 + (v - cy) ** 2);
      const wave = Math.sin((dist * 20 - phase) * 2) * Math.exp(-dist * 3);
      return wave * 0.5;
    }
    
    case 'noise': {
      // Ruido de agua/lava con múltiples octavas
      const freq1 = 6, freq2 = 12;
      const n1 = Math.sin(u * freq1 * Math.PI + Math.sin(v * freq1 * 2 + phase)) *
                 Math.cos(v * freq1 * Math.PI + Math.cos(u * freq1 * 2 + phase * 0.7));
      const n2 = Math.sin(u * freq2 * Math.PI + phase * 1.3) *
                 Math.cos(v * freq2 * Math.PI + phase * 0.9);
      return (n1 * 0.6 + n2 * 0.4) * 0.3;
    }
    
    case 'scratches': {
      // Rayaduras metálicas direccionales con movimiento sutil
      const offset = t * 0.3;
      const scratch1 = Math.sin((u + offset) * 60 + Math.sin(v * 5) * 1.5);
      const scratch2 = Math.sin((u + offset * 0.5) * 40 + v * 2);
      return (scratch1 * 0.7 + scratch2 * 0.3) * 0.15;
    }
    
    case 'bumps': {
      // Burbujas/bumps que pulsan
      const scale = 6;
      const pulse = 0.8 + Math.sin(phase) * 0.2;
      
      // Grid de bumps
      const bx = ((u * scale + t * 0.5) % 1) - 0.5;
      const by = ((v * scale + t * 0.3) % 1) - 0.5;
      const bumpDist = Math.sqrt(bx * bx + by * by);
      const bump = Math.max(0, 1 - bumpDist * 3) * pulse;
      
      // Segunda capa offset
      const bx2 = ((u * scale + 0.5 + t * 0.4) % 1) - 0.5;
      const by2 = ((v * scale + 0.5 + t * 0.25) % 1) - 0.5;
      const bump2 = Math.max(0, 1 - Math.sqrt(bx2 * bx2 + by2 * by2) * 3) * pulse * 0.6;
      
      return (bump + bump2) * 0.4;
    }
    
    default:
      return 0;
  }
}

// ============================================================================
// DETECCIÓN DE INTERSECCIÓN DE SEGMENTOS
// ============================================================================

/**
 * Verifica si dos segmentos 2D se intersectan
 * Retorna el punto de intersección o null
 */
function segmentIntersection2D(
  p1: THREE.Vector2, p2: THREE.Vector2,
  p3: THREE.Vector2, p4: THREE.Vector2
): THREE.Vector2 | null {
  const d1 = p2.clone().sub(p1);
  const d2 = p4.clone().sub(p3);
  
  const cross = d1.x * d2.y - d1.y * d2.x;
  if (Math.abs(cross) < 1e-10) return null; // Paralelos
  
  const d3 = p3.clone().sub(p1);
  const t = (d3.x * d2.y - d3.y * d2.x) / cross;
  const u = (d3.x * d1.y - d3.y * d1.x) / cross;
  
  // Verificar que la intersección está dentro de ambos segmentos
  if (t >= 0.01 && t <= 0.99 && u >= 0.01 && u <= 0.99) {
    return p1.clone().add(d1.multiplyScalar(t));
  }
  return null;
}

/**
 * Proyecta punto 3D a 2D usando la cámara (NDC)
 */
function projectTo2D(point: THREE.Vector3, camera: THREE.Camera): THREE.Vector2 {
  const projected = point.clone().project(camera);
  return new THREE.Vector2(projected.x, projected.y);
}

/**
 * Interpola punto 3D a partir de intersección 2D
 */
function interpolate3DFromSegment(
  p1: THREE.Vector3, p2: THREE.Vector3,
  intersection2D: THREE.Vector2,
  camera: THREE.Camera
): THREE.Vector3 {
  const p1_2d = projectTo2D(p1, camera);
  const p2_2d = projectTo2D(p2, camera);
  
  const totalDist = p1_2d.distanceTo(p2_2d);
  if (totalDist < 1e-10) return p1.clone();
  
  const t = p1_2d.distanceTo(intersection2D) / totalDist;
  return p1.clone().lerp(p2, Math.max(0, Math.min(1, t)));
}

// ============================================================================
// MATERIALES PREMIUM CON ENVIRONMENT Y ACES TONEMAPPING
// ============================================================================

/**
 * Glass - Cristal premium con iridiscencia
 */
function createGlassMaterial(normalMap: THREE.Texture | null): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.0,
    roughness: 0.0,
    transmission: 0.95,
    thickness: 0.8,
    ior: 1.52,
    clearcoat: 1.0,
    clearcoatRoughness: 0.0,
    envMapIntensity: 2.5,
    transparent: true,
    side: THREE.DoubleSide,
    iridescence: 1.0,
    iridescenceIOR: 1.4,
    iridescenceThicknessRange: [100, 500],
  });
  
  if (normalMap) {
    mat.normalMap = normalMap;
    mat.normalScale = new THREE.Vector2(0.05, 0.05);
  }
  if (environmentMap) mat.envMap = environmentMap;
  
  return mat;
}

/**
 * Water - Agua con cáusticas y flow animado
 */
function createWaterMaterial(normalMap: THREE.Texture | null): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0x4499dd,
    metalness: 0.0,
    roughness: 0.05,
    transmission: 0.92,
    thickness: 1.5,
    ior: 1.33,
    clearcoat: 0.8,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.8,
    transparent: true,
    side: THREE.DoubleSide,
    iridescence: 0.2,
    iridescenceThicknessRange: [200, 400],
    sheen: 0.3,
    sheenRoughness: 0.4,
    sheenColor: new THREE.Color(0x88ddff),
  });
  
  if (normalMap) {
    mat.normalMap = normalMap;
    mat.normalMap.repeat.set(3, 6);
    mat.normalScale = new THREE.Vector2(0.15, 0.15);
  }
  if (environmentMap) mat.envMap = environmentMap;
  
  mat.userData._flowMaterial = true;
  
  return mat;
}

/**
 * Metal - Metal cepillado con anisotropía
 */
function createMetalMaterial(normalMap: THREE.Texture | null): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xaaaaaa,
    metalness: 1.0,
    roughness: 0.3,
    envMapIntensity: 2.0,
    side: THREE.DoubleSide,
    clearcoat: 0.3,
    clearcoatRoughness: 0.2,
    anisotropy: 0.8,
    anisotropyRotation: Math.PI / 2,
  });
  
  if (normalMap) {
    mat.normalMap = normalMap;
    mat.normalMap.repeat.set(1, 8);
    mat.normalScale = new THREE.Vector2(0.3, 0.1);
  }
  if (environmentMap) mat.envMap = environmentMap;
  
  return mat;
}

/**
 * Chrome - Cromo espejo perfecto
 */
function createChromeMaterial(): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 1.0,
    roughness: 0.0,
    envMapIntensity: 3.5,
    side: THREE.DoubleSide,
    clearcoat: 1.0,
    clearcoatRoughness: 0.0,
    reflectivity: 1.0,
  });
  
  if (environmentMap) mat.envMap = environmentMap;
  
  return mat;
}

/**
 * Bubble - Burbuja de jabón con thin-film
 */
function createBubbleMaterial(normalMap: THREE.Texture | null): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.0,
    roughness: 0.0,
    transmission: 0.98,
    thickness: 0.05,
    ior: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.0,
    envMapIntensity: 1.2,
    transparent: true,
    opacity: 0.4,
    side: THREE.DoubleSide,
    iridescence: 1.0,
    iridescenceIOR: 1.8,
    iridescenceThicknessRange: [30, 200],
    sheen: 0.5,
    sheenRoughness: 0.1,
    sheenColor: new THREE.Color(0xffeeff),
  });
  
  if (normalMap) {
    mat.normalMap = normalMap;
    mat.normalScale = new THREE.Vector2(0.02, 0.02);
  }
  if (environmentMap) mat.envMap = environmentMap;
  
  return mat;
}

/**
 * Candy - Caramelo satinado
 */
function createCandyMaterial(normalMap: THREE.Texture | null): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xff66aa,
    metalness: 0.0,
    roughness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.5,
    side: THREE.DoubleSide,
    sheen: 1.0,
    sheenRoughness: 0.3,
    sheenColor: new THREE.Color(0xffccee),
  });
  
  if (normalMap) {
    mat.normalMap = normalMap;
    mat.normalMap.repeat.set(4, 8);
    mat.normalScale = new THREE.Vector2(0.1, 0.1);
  }
  if (environmentMap) mat.envMap = environmentMap;
  
  return mat;
}

/**
 * Lava - Lava incandescente con emisión animada
 */
function createLavaMaterial(normalMap: THREE.Texture | null): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xff2200,
    metalness: 0.0,
    roughness: 0.6,
    emissive: 0xff4400,
    emissiveIntensity: 0.8,
    envMapIntensity: 0.5,
    side: THREE.DoubleSide,
    clearcoat: 0.2,
    clearcoatRoughness: 0.8,
  });
  
  if (normalMap) {
    mat.normalMap = normalMap;
    mat.normalMap.repeat.set(2, 4);
    mat.normalScale = new THREE.Vector2(0.4, 0.4);
  }
  
  mat.userData._lavaMaterial = true;
  mat.userData._baseEmissiveIntensity = 0.8;
  
  return mat;
}

/**
 * Neon - Tubo de neón brillante con pulsación
 */
function createNeonMaterial(): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0x00ffff,
    metalness: 0.0,
    roughness: 0.0,
    transmission: 0.7,
    thickness: 0.3,
    ior: 1.2,
    emissive: 0x00ffff,
    emissiveIntensity: 1.5,
    envMapIntensity: 0.5,
    transparent: true,
    side: THREE.DoubleSide,
    clearcoat: 1.0,
    clearcoatRoughness: 0.0,
  });
  
  mat.userData._neonMaterial = true;
  mat.userData._baseEmissiveIntensity = 1.5;
  
  return mat;
}

/**
 * Crea material según tipo con normal map
 */
function createRibbonMaterialWithNormal(
  type: RibbonMaterialType, 
  normalMap: THREE.Texture | null
): THREE.Material {
  switch (type) {
    case 'glass': return createGlassMaterial(normalMap);
    case 'water': return createWaterMaterial(normalMap);
    case 'metal': return createMetalMaterial(normalMap);
    case 'chrome': return createChromeMaterial();
    case 'bubble': return createBubbleMaterial(normalMap);
    case 'candy': return createCandyMaterial(normalMap);
    case 'lava': return createLavaMaterial(normalMap);
    case 'neon': return createNeonMaterial();
    default: return createGlassMaterial(normalMap);
  }
}

// ============================================================================
// ANIMACIONES LOOPABLES
// ============================================================================

/**
 * Water animation - flow offset + ondulación (loopable 8s)
 */
function animateWater(mat: THREE.MeshPhysicalMaterial, time: number): void {
  if (!mat.normalMap) return;
  
  // Flow loopable con % 1 en offset
  const t = time % 8.0;
  mat.normalMap.offset.x = (t * 0.05) % 1;
  mat.normalMap.offset.y = (Math.sin(t * 0.5) * 0.02 + t * 0.02) % 1;
}

/**
 * Lava animation - flow lento + flicker en emisión (loopable)
 */
function animateLava(mat: THREE.MeshPhysicalMaterial, time: number): void {
  // Flow lento loopable
  if (mat.normalMap) {
    const t = time % 20.0;
    mat.normalMap.offset.x = (t * 0.015) % 1;
    mat.normalMap.offset.y = (t * 0.01) % 1;
  }
  
  // Flicker de emisión (funciones periódicas)
  const base = mat.userData._baseEmissiveIntensity || 0.8;
  const flicker = base * (0.7 + 
    Math.sin(time * 3) * 0.15 + 
    Math.sin(time * 7.3) * 0.1 + 
    Math.sin(time * 13.7) * 0.05
  );
  mat.emissiveIntensity = flicker;
}

/**
 * Neon animation - pulsación sinusoidal (loopable)
 */
function animateNeon(mat: THREE.MeshPhysicalMaterial, time: number): void {
  const base = mat.userData._baseEmissiveIntensity || 1.5;
  // Pulsación sinusoidal simple, perfectamente loopable
  const pulse = base * (0.8 + Math.sin(time * 4) * 0.2);
  mat.emissiveIntensity = pulse;
}

// ============================================================================
// CLASE PRINCIPAL
// ============================================================================

export class LiquidRibbon {
  private scene: THREE.Scene;
  private camera: THREE.Camera;
  private canvas: HTMLCanvasElement;
  private currentMesh: THREE.Mesh | null = null;
  private currentMaterial: THREE.Material | null = null;
  private currentNormalAnimator: NormalMapAnimator | null = null;
  private rawPoints: THREE.Vector3[] = [];
  private params: RibbonParams;
  private isDrawing = false;
  private getDrawPlane: () => THREE.Plane;
  private isClosed = false;
  
  constructor(
    scene: THREE.Scene,
    camera: THREE.Camera,
    canvas: HTMLCanvasElement,
    getDrawPlane: () => THREE.Plane
  ) {
    this.scene = scene;
    this.camera = camera;
    this.canvas = canvas;
    this.params = { ...defaultParams };
    this.getDrawPlane = getDrawPlane;
  }
  
  // === Getters/Setters ===
  
  setMaterialType(type: RibbonMaterialType): void {
    this.params.materialType = type;
    console.log(`🎨 Material: ${type}`);
  }
  
  getMaterialType(): RibbonMaterialType {
    return this.params.materialType;
  }
  
  setNormalMapType(type: NormalMapType): void {
    this.params.normalMapType = type;
    console.log(`🗺️ Normal Map: ${type}`);
  }
  
  getNormalMapType(): NormalMapType {
    return this.params.normalMapType;
  }
  
  setAutoLoop(enabled: boolean): void {
    this.params.autoLoop = enabled;
    console.log(`🔄 Auto-loop: ${enabled ? 'ON' : 'OFF'}`);
  }
  
  getAutoLoop(): boolean {
    return this.params.autoLoop;
  }
  
  setParams(params: Partial<RibbonParams>): void {
    this.params = { ...this.params, ...params };
  }
  
  getParams(): RibbonParams {
    return { ...this.params };
  }
  
  // === Drawing Control ===
  
  startDrawing(): void {
    this.isDrawing = true;
    this.rawPoints = [];
    this.isClosed = false;
    
    // Crear normal map animable
    this.currentNormalAnimator = createAnimatedNormalMap(this.params.normalMapType, 128);
    updateNormalMapFrame(this.currentNormalAnimator, 0);
    
    // Crear material con normal map
    this.currentMaterial = createRibbonMaterialWithNormal(
      this.params.materialType,
      this.currentNormalAnimator.texture
    );
    
    this.currentMesh = null;
  }
  
  stopDrawing(): void {
    if (!this.isDrawing) return;
    this.isDrawing = false;
    
    if (this.rawPoints.length >= MIN_POINTS_FOR_TUBE) {
      this.rebuildGeometry(true);
      
      if (this.currentMesh && this.currentMaterial) {
        activeRibbons.push({
          mesh: this.currentMesh,
          material: this.currentMaterial,
          normalMap: this.currentNormalAnimator?.texture || null,
          time: 0,
          materialType: this.params.materialType,
          normalMapType: this.params.normalMapType
        });
        
        // Registrar el animator para animación continua
        if (this.currentNormalAnimator) {
          (this.currentMesh as any)._normalAnimator = this.currentNormalAnimator;
        }
      }
    } else {
      this.clearCurrent();
    }
    
    this.currentMesh = null;
    this.currentMaterial = null;
    this.currentNormalAnimator = null;
  }
  
  /**
   * Agrega punto con detección de auto-loop
   * - Cierre por cercanía al inicio: distance < brushRadius * loopFactor
   * - Cierre por auto-intersección: nuevo segmento cruza anteriores
   */
  addPoint(screenX: number, screenY: number): void {
    if (!this.isDrawing || this.isClosed) return;
    
    const worldPos = this.screenToWorld(screenX, screenY);
    if (!worldPos) return;
    
    // Verificar spacing mínimo
    if (this.rawPoints.length > 0) {
      const lastPoint = this.rawPoints[this.rawPoints.length - 1];
      const dist = lastPoint.distanceTo(worldPos);
      if (dist < this.params.spacing) return;
    }
    
    // === DETECCIÓN DE AUTO-LOOP ===
    if (this.params.autoLoop && this.rawPoints.length >= MIN_POINTS_FOR_LOOP) {
      // 1) Cierre por cercanía al inicio
      const startPoint = this.rawPoints[0];
      const loopThreshold = this.params.radius * this.params.loopFactor;
      
      if (worldPos.distanceTo(startPoint) < loopThreshold) {
        console.log('🔗 Loop cerrado por cercanía al inicio');
        this.rawPoints.push(startPoint.clone());
        this.isClosed = true;
        this.commitStroke();
        return;
      }
      
      // 2) Cierre por auto-intersección
      const intersection = this.checkSelfIntersection(worldPos);
      if (intersection) {
        console.log('🔗 Loop cerrado por auto-intersección');
        this.rawPoints.push(intersection.point);
        this.rawPoints = this.rawPoints.slice(intersection.segmentIndex);
        this.isClosed = true;
        this.commitStroke();
        return;
      }
    }
    
    // Agregar punto normalmente
    this.rawPoints.push(worldPos.clone());
    
    // Limitar cantidad de puntos
    if (this.rawPoints.length > this.params.maxPins) {
      this.rawPoints.shift();
    }
    
    // Rebuild en tiempo real
    if (this.rawPoints.length >= MIN_POINTS_FOR_TUBE) {
      this.rebuildGeometry(false);
    }
  }
  
  /**
   * Verifica si el nuevo segmento (last→current) intersecta segmentos anteriores
   * Excluye los últimos 4 segmentos (adyacentes)
   */
  private checkSelfIntersection(newPoint: THREE.Vector3): { point: THREE.Vector3; segmentIndex: number } | null {
    if (this.rawPoints.length < 5) return null;
    
    const lastPoint = this.rawPoints[this.rawPoints.length - 1];
    const newSegEnd2D = projectTo2D(newPoint, this.camera);
    const newSegStart2D = projectTo2D(lastPoint, this.camera);
    
    // Revisar todos los segmentos excepto los últimos 4
    for (let i = 0; i < this.rawPoints.length - 4; i++) {
      const p1 = this.rawPoints[i];
      const p2 = this.rawPoints[i + 1];
      
      const seg1Start2D = projectTo2D(p1, this.camera);
      const seg1End2D = projectTo2D(p2, this.camera);
      
      const intersection2D = segmentIntersection2D(
        newSegStart2D, newSegEnd2D,
        seg1Start2D, seg1End2D
      );
      
      if (intersection2D) {
        // Calcular punto 3D exacto de intersección
        const point3D = interpolate3DFromSegment(p1, p2, intersection2D, this.camera);
        return { point: point3D, segmentIndex: i };
      }
    }
    
    return null;
  }
  
  private commitStroke(): void {
    this.rebuildGeometry(true);
    this.stopDrawing();
  }
  
  private screenToWorld(screenX: number, screenY: number): THREE.Vector3 | null {
    const rect = this.canvas.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((screenX - rect.left) / rect.width) * 2 - 1,
      -(((screenY - rect.top) / rect.height) * 2 - 1)
    );
    
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, this.camera);
    
    const plane = this.getDrawPlane();
    const intersection = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(plane, intersection)) {
      return intersection;
    }
    return null;
  }
  
  private smoothPoints(points: THREE.Vector3[]): THREE.Vector3[] {
    if (points.length < 3) return points;
    
    const result: THREE.Vector3[] = [points[0].clone()];
    
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      
      const q = new THREE.Vector3().lerpVectors(p0, p1, 0.25);
      const r = new THREE.Vector3().lerpVectors(p0, p1, 0.75);
      
      result.push(q, r);
    }
    
    result.push(points[points.length - 1].clone());
    return result;
  }
  
  private rebuildGeometry(finalQuality: boolean): void {
    if (this.rawPoints.length < MIN_POINTS_FOR_TUBE) return;
    if (!this.currentMaterial) return;
    
    // Suavizar puntos
    let smoothed = [...this.rawPoints];
    const iterations = finalQuality ? this.params.smoothness : 1;
    for (let i = 0; i < iterations; i++) {
      smoothed = this.smoothPoints(smoothed);
    }
    
    // Si está cerrado, agregar puntos de transición suave
    if (this.isClosed && smoothed.length > 2) {
      const last = smoothed[smoothed.length - 1];
      const first = smoothed[0];
      const second = smoothed[1];
      
      smoothed.push(new THREE.Vector3().lerpVectors(last, first, 0.33));
      smoothed.push(new THREE.Vector3().lerpVectors(last, first, 0.66));
      smoothed.push(first.clone());
      smoothed.push(second.clone());
    }
    
    // Crear curva CatmullRom
    const curve = new THREE.CatmullRomCurve3(
      smoothed,
      this.isClosed,
      'catmullrom',
      this.params.tension
    );
    
    // Calcular tubularSegments proporcional a cantidad de puntos, con clamp
    const baseSegments = Math.floor(smoothed.length * 2);
    const tubularSegs = finalQuality 
      ? Math.min(Math.max(baseSegments, 32), this.params.tubularSegments)
      : Math.min(baseSegments, 32);
    const radialSegs = finalQuality ? this.params.radialSegments : 8;
    
    // Crear TubeGeometry
    const geometry = new THREE.TubeGeometry(
      curve,
      tubularSegs,
      this.params.radius,
      radialSegs,
      this.isClosed
    );
    
    geometry.computeVertexNormals();
    
    if (!this.currentMesh) {
      this.currentMesh = new THREE.Mesh(geometry, this.currentMaterial);
      this.currentMesh.name = `LiquidRibbon_${this.params.materialType}_${Date.now()}`;
      this.currentMesh.userData._rootSelectable = true;
      this.currentMesh.userData._isLiquidRibbon = true;
      this.currentMesh.userData._materialType = this.params.materialType;
      this.currentMesh.userData._normalMapType = this.params.normalMapType;
      this.currentMesh.userData._isClosed = this.isClosed;
      this.scene.add(this.currentMesh);
    } else {
      this.currentMesh.geometry.dispose();
      this.currentMesh.geometry = geometry;
      this.currentMesh.userData._isClosed = this.isClosed;
    }
  }
  
  // === Utility Methods ===
  
  getMesh(): THREE.Mesh | null {
    return this.currentMesh;
  }
  
  getIsDrawing(): boolean {
    return this.isDrawing;
  }
  
  clearCurrent(): void {
    if (this.currentMesh) {
      this.scene.remove(this.currentMesh);
      this.currentMesh.geometry.dispose();
      this.currentMesh = null;
    }
    this.rawPoints = [];
    this.isClosed = false;
    this.currentNormalAnimator = null;
  }
  
  clearAll(): void {
    for (const ribbon of activeRibbons) {
      this.scene.remove(ribbon.mesh);
      ribbon.mesh.geometry.dispose();
      if ((ribbon.material as THREE.Material).dispose) {
        (ribbon.material as THREE.Material).dispose();
      }
    }
    activeRibbons.length = 0;
    this.clearCurrent();
  }
  
  // === Animation Update (llamar cada frame) ===
  
  update(deltaTime: number): void {
    for (const ribbon of activeRibbons) {
      ribbon.time += deltaTime;
      const mat = ribbon.material as THREE.MeshPhysicalMaterial;
      
      // Animar normal map procedural
      const animator = (ribbon.mesh as any)._normalAnimator as NormalMapAnimator | undefined;
      if (animator) {
        updateNormalMapFrame(animator, ribbon.time);
      }
      
      // Animaciones específicas de material (loopables)
      switch (ribbon.materialType) {
        case 'water':
          animateWater(mat, ribbon.time);
          break;
        case 'lava':
          animateLava(mat, ribbon.time);
          break;
        case 'neon':
          animateNeon(mat, ribbon.time);
          break;
      }
    }
  }
  
  // === JSON Export/Import ===
  
  exportJSON(): string {
    const strokes: RibbonStroke[] = [];
    
    for (const ribbon of activeRibbons) {
      // Sampling de puntos del geometry
      const pos = ribbon.mesh.geometry.attributes.position;
      const points: Array<{ x: number; y: number; z: number }> = [];
      
      const step = Math.max(1, Math.floor(pos.count / 50));
      for (let i = 0; i < pos.count; i += step) {
        points.push({
          x: pos.array[i * 3],
          y: pos.array[i * 3 + 1],
          z: pos.array[i * 3 + 2]
        });
      }
      
      strokes.push({
        points,
        params: { ...this.params },
        materialType: ribbon.materialType,
        normalMapType: ribbon.normalMapType,
        closed: ribbon.mesh.userData._isClosed || false
      });
    }
    
    return JSON.stringify(strokes, null, 2);
  }
  
  importJSON(json: string): void {
    try {
      const strokes = JSON.parse(json) as RibbonStroke[];
      
      for (const stroke of strokes) {
        this.params = { ...defaultParams, ...stroke.params };
        if (stroke.materialType) this.params.materialType = stroke.materialType;
        if (stroke.normalMapType) this.params.normalMapType = stroke.normalMapType;
        
        this.rawPoints = stroke.points.map(p => new THREE.Vector3(p.x, p.y, p.z));
        this.isClosed = stroke.closed || false;
        
        if (this.rawPoints.length >= MIN_POINTS_FOR_TUBE) {
          this.currentNormalAnimator = createAnimatedNormalMap(this.params.normalMapType, 128);
          updateNormalMapFrame(this.currentNormalAnimator, 0);
          
          this.currentMaterial = createRibbonMaterialWithNormal(
            this.params.materialType,
            this.currentNormalAnimator.texture
          );
          
          this.rebuildGeometry(true);
          
          if (this.currentMesh && this.currentMaterial) {
            (this.currentMesh as any)._normalAnimator = this.currentNormalAnimator;
            
            activeRibbons.push({
              mesh: this.currentMesh,
              material: this.currentMaterial,
              normalMap: this.currentNormalAnimator.texture,
              time: 0,
              materialType: this.params.materialType,
              normalMapType: this.params.normalMapType
            });
          }
          
          this.currentMesh = null;
          this.currentMaterial = null;
          this.currentNormalAnimator = null;
        }
      }
      
      console.log(`📂 Imported ${strokes.length} ribbon strokes`);
    } catch (e) {
      console.error('Error importing ribbon strokes:', e);
    }
  }
}

// ============================================================================
// EXPORTS ADICIONALES
// ============================================================================

export function createRibbonMaterial(type: RibbonMaterialType): THREE.Material {
  return createRibbonMaterialWithNormal(type, null);
}

export function updateAllRibbons(_deltaTime: number): void {
  // Compatibilidad - ahora se usa LiquidRibbon.update()
}

export function getActiveRibbonCount(): number {
  return activeRibbons.length;
}
