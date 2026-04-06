/**
 * Gizmo (TransformControls) - Configuración estilo Spline
 * Funciones para crear, configurar y gestionar el gizmo de transformación
 */

import { TransformControls } from "three/addons/controls/TransformControls.js";
import type * as THREE from "three";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";

export interface GizmoConfig {
  camera: THREE.Camera;
  domElement: HTMLElement;
  scene: THREE.Scene;
  orbit?: OrbitControls;
}

/**
 * Crea y configura un TransformControls estilo Spline
 */
export function createGizmo(config: GizmoConfig): TransformControls {
  const { camera, domElement, scene, orbit } = config;

  const gizmo = new TransformControls(camera, domElement);

  // Marcar como no seleccionable recursivamente
  markGizmoAsNonSelectable(gizmo);

  // Agregar a la escena (cast necesario por tipos de Three.js)
  scene.add(gizmo as unknown as THREE.Object3D);

  // "Spline feel": mientras arrastrás, orbit OFF
  if (orbit) {
    gizmo.addEventListener("dragging-changed", (e: any) => {
      orbit.enabled = !e.value;
    });
  }

  // Configuración por defecto estilo Spline
  applySplineDefaults(gizmo);

  return gizmo;
}

/**
 * Aplica configuración por defecto estilo Spline
 */
export function applySplineDefaults(gizmo: TransformControls): void {
  gizmo.setMode("translate");
  gizmo.setSpace("local");
  gizmo.size = 0.9;

  // Mostrar todos los ejes por defecto
  gizmo.showX = true;
  gizmo.showY = true;
  gizmo.showZ = true;
}

/**
 * Configura snapping para precisión
 */
export function setGizmoSnapping(
  gizmo: TransformControls,
  options: {
    translation?: number;
    rotation?: number;
    scale?: number;
  },
): void {
  if (options.translation !== undefined) {
    gizmo.setTranslationSnap(options.translation);
  }
  if (options.rotation !== undefined) {
    gizmo.setRotationSnap(options.rotation);
  }
  if (options.scale !== undefined) {
    gizmo.setScaleSnap(options.scale);
  }
}

/**
 * Activa snapping predefinido
 */
export function enablePrecisionSnapping(gizmo: TransformControls): void {
  gizmo.setTranslationSnap(0.1);
  gizmo.setRotationSnap(Math.PI / 12); // 15 grados
  gizmo.setScaleSnap(0.1);
}

/**
 * Desactiva snapping
 */
export function disableSnapping(gizmo: TransformControls): void {
  gizmo.setTranslationSnap(null);
  gizmo.setRotationSnap(null);
  gizmo.setScaleSnap(null);
}

/**
 * Configura ejes visibles
 */
export function setGizmoAxes(
  gizmo: TransformControls,
  axes: {
    x?: boolean;
    y?: boolean;
    z?: boolean;
  },
): void {
  if (axes.x !== undefined) gizmo.showX = axes.x;
  if (axes.y !== undefined) gizmo.showY = axes.y;
  if (axes.z !== undefined) gizmo.showZ = axes.z;
}

/**
 * Cambia modo del gizmo
 */
export function setGizmoMode(
  gizmo: TransformControls,
  mode: "translate" | "rotate" | "scale",
): void {
  gizmo.setMode(mode);
}

/**
 * Cambia espacio del gizmo
 */
export function setGizmoSpace(gizmo: TransformControls, space: "local" | "world"): void {
  gizmo.setSpace(space);
}

/**
 * Toggle entre local y world
 */
export function toggleGizmoSpace(gizmo: TransformControls): "local" | "world" {
  const newSpace = gizmo.space === "local" ? "world" : "local";
  gizmo.setSpace(newSpace);
  return newSpace;
}

/**
 * Marca el gizmo y sus hijos como no seleccionables
 */
function markGizmoAsNonSelectable(gizmo: TransformControls): void {
  const markRecursive = (obj: THREE.Object3D) => {
    obj.userData._neverSelect = true;
    obj.userData._isGizmo = true;
    obj.children?.forEach(markRecursive);
  };

  // Marcar el propio TransformControls
  markRecursive(gizmo as unknown as THREE.Object3D);

  // Marcar el gizmo interno si existe
  if ((gizmo as any)._gizmo) {
    markRecursive((gizmo as any)._gizmo);
  }
}

/**
 * Verifica si un objeto es parte del gizmo
 */
export function isPartOfGizmo(obj: THREE.Object3D | null, gizmo: TransformControls): boolean {
  if (!obj) return false;

  let current: THREE.Object3D | null = obj;
  while (current) {
    if (current === (gizmo as unknown as THREE.Object3D)) return true;
    if (current.userData?._isGizmo) return true;
    current = current.parent;
  }
  return false;
}

/**
 * Attach object al gizmo (mostrar controles)
 */
export function attachToGizmo(gizmo: TransformControls, obj: THREE.Object3D | null): void {
  gizmo.detach();

  if (!obj) return;
  if (obj.userData?.locked) return;

  gizmo.attach(obj);
}

/**
 * Detach del gizmo (ocultar controles)
 */
export function detachFromGizmo(gizmo: TransformControls): void {
  gizmo.detach();
}

/**
 * Obtiene el objeto actualmente attached
 */
export function getGizmoTarget(gizmo: TransformControls): THREE.Object3D | undefined {
  return gizmo.object;
}

/**
 * Verifica si el gizmo está arrastrando
 */
export function isGizmoDragging(gizmo: TransformControls): boolean {
  return (gizmo as any).dragging === true;
}
