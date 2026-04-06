/**
 * Metaball Brush - Sistema de pintado fluido con SDF
 * Smooth union de metaballs para feel Spline
 */

import * as THREE from "three";
import { MarchingCubes } from "three/addons/objects/MarchingCubes.js";

const MAX_PINS = 96;
const PREVIEW_THROTTLE_MS = 16; // ~60fps

export interface BrushPoint {
  x: number;
  y: number;
  z: number;
  radius: number;
  weight: number;
}

export interface BrushParams {
  brushRadius: number;
  brushWeight: number;
  smoothness: number;
  spacingPx: number;
  falloff: number;
  eraseMode: boolean;
}

export interface BrushStroke {
  points: BrushPoint[];
  params: BrushParams;
}

const defaultParams: BrushParams = {
  brushRadius: 0.3,
  brushWeight: 1.0,
  smoothness: 0.5,
  spacingPx: 10,
  falloff: 0.8,
  eraseMode: false
};

export class MetaballBrush {
  private scene: THREE.Scene;
  private camera: THREE.Camera;
  private canvas: HTMLCanvasElement;
  private metaballs: MarchingCubes | null = null;
  private points: BrushPoint[] = [];
  private rawPoints: THREE.Vector3[] = []; // Puntos sin suavizar para CatmullRom
  private params: BrushParams;
  private isDrawing = false;
  private lastPoint: THREE.Vector2 | null = null;
  private lastUpdateTime = 0;
  private getDrawPlane: () => THREE.Plane;
  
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
  
  /**
   * Inicia el trazo
   */
  startDrawing(): void {
    this.isDrawing = true;
    this.points = [];
    this.rawPoints = [];
    this.lastPoint = null;
    this.lastUpdateTime = 0;
    
    // Crear metaballs si no existe
    if (!this.metaballs) {
      this.metaballs = new MarchingCubes(48, new THREE.MeshPhysicalMaterial({
        color: 0x4488ff,
        metalness: 0.2,
        roughness: 0.3,
        clearcoat: 0.8,
        clearcoatRoughness: 0.2,
        transmission: 0.1
      }), true, true, 100000);
      
      this.metaballs.position.set(0, 0, 0);
      this.metaballs.scale.set(10, 10, 10);
      this.metaballs.name = 'MetaballBrush';
      this.metaballs.userData._rootSelectable = true;
      this.metaballs.userData._canReceiveLiquidGlass = true; // Para materiales liquid glass
      this.scene.add(this.metaballs);
    }
    
    this.metaballs.reset();
  }
  
  /**
   * Finaliza el trazo
   */
  stopDrawing(): void {
    this.isDrawing = false;
    this.lastPoint = null;
  }
  
  /**
   * Agrega un punto si cumple el spacing con suavizado CatmullRom
   */
  addPoint(screenX: number, screenY: number): void {
    if (!this.isDrawing) return;
    
    // Verificar spacing en pantalla
    if (this.lastPoint) {
      const dist = Math.hypot(screenX - this.lastPoint.x, screenY - this.lastPoint.y);
      if (dist < this.params.spacingPx) return;
    }
    
    // Convertir de screen a world
    const worldPos = this.screenToWorld(screenX, screenY);
    if (!worldPos) return;
    
    // Agregar a rawPoints para suavizado
    this.rawPoints.push(worldPos.clone());
    if (this.rawPoints.length > MAX_PINS) {
      this.rawPoints.shift();
    }
    
    // Suavizar con CatmullRom (moving average simple)
    const smoothedPos = this.smoothPoint(worldPos);
    
    const point: BrushPoint = {
      x: smoothedPos.x,
      y: smoothedPos.y,
      z: smoothedPos.z,
      radius: this.params.brushRadius,
      weight: this.params.eraseMode ? -this.params.brushWeight : this.params.brushWeight
    };
    
    // Ring buffer: si excede MAX_PINS, eliminar el más viejo
    this.points.push(point);
    if (this.points.length > MAX_PINS) {
      this.points.shift();
    }
    
    this.lastPoint = new THREE.Vector2(screenX, screenY);
    
    // Throttle del preview (60fps máx)
    const now = Date.now();
    if (now - this.lastUpdateTime < PREVIEW_THROTTLE_MS) return;
    this.lastUpdateTime = now;
    
    // Actualizar metaballs
    this.updateMetaballs();
  }
  
  /**
   * Suaviza un punto usando moving average de los últimos N puntos
   */
  private smoothPoint(newPoint: THREE.Vector3): THREE.Vector3 {
    if (this.rawPoints.length < 3) return newPoint;
    
    const windowSize = Math.min(4, this.rawPoints.length);
    const start = this.rawPoints.length - windowSize;
    const smoothed = new THREE.Vector3();
    
    for (let i = start; i < this.rawPoints.length; i++) {
      smoothed.add(this.rawPoints[i]);
    }
    smoothed.add(newPoint);
    smoothed.divideScalar(windowSize + 1);
    
    // Interpolar según smoothness
    return newPoint.clone().lerp(smoothed, this.params.smoothness);
  }
  
  /**
   * Convierte coordenadas de pantalla a mundo usando el plano de dibujo
   */
  private screenToWorld(screenX: number, screenY: number): THREE.Vector3 | null {
    const rect = this.canvas.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((screenX - rect.left) / rect.width) * 2 - 1,
      -(((screenY - rect.top) / rect.height) * 2 - 1)
    );
    
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, this.camera);
    
    const drawPlane = this.getDrawPlane();
    const intersection = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(drawPlane, intersection)) {
      return intersection;
    }
    
    return null;
  }
  
  /**
   * Actualiza los metaballs con smooth union y falloff
   */
  private updateMetaballs(): void {
    if (!this.metaballs) return;
    
    this.metaballs.reset();
    
    for (const point of this.points) {
      const strength = point.weight * this.params.smoothness * 10 * this.params.falloff;
      const subtract = point.weight < 0 ? 12 : 2;
      
      this.metaballs.addBall(
        point.x / 10,
        point.y / 10,
        point.z / 10,
        strength,
        subtract
      );
    }
    
    this.metaballs.update();
  }
  
  /**
   * Actualiza parámetros
   */
  setParams(params: Partial<BrushParams>): void {
    this.params = { ...this.params, ...params };
  }
  
  /**
   * Obtiene el estado del trazo
   */
  getStroke(): BrushStroke {
    return {
      points: [...this.points],
      params: { ...this.params }
    };
  }
  
  /**
   * Carga un trazo desde JSON
   */
  loadStroke(stroke: BrushStroke): void {
    this.points = stroke.points;
    this.params = stroke.params;
    
    if (!this.metaballs) {
      this.startDrawing();
      this.stopDrawing();
    }
    
    this.updateMetaballs();
  }
  
  /**
   * Limpia el trazo
   */
  clear(): void {
    this.points = [];
    this.rawPoints = [];
    if (this.metaballs) {
      this.metaballs.reset();
      this.scene.remove(this.metaballs);
      this.metaballs = null;
    }
  }
  
  /**
   * Obtiene el metaball object actual (para aplicar materiales)
   */
  getMetaballs(): MarchingCubes | null {
    return this.metaballs;
  }
  
  /**
   * Exporta el trazo a JSON
   */
  exportJSON(): string {
    return JSON.stringify(this.getStroke(), null, 2);
  }
  
  /**
   * Importa trazo desde JSON
   */
  importJSON(json: string): void {
    try {
      const stroke = JSON.parse(json) as BrushStroke;
      this.loadStroke(stroke);
    } catch (e) {
      console.error('Error al importar trazo:', e);
    }
  }
}
