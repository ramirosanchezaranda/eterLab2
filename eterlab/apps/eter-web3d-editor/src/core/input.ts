
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { TransformControls } from "three/examples/jsm/controls/TransformControls.js";
import * as THREE from "three";
import { applySplineDefaults } from "./gizmo";
import { bindGizmoShortcuts } from "./shortcuts";

export let orbit: OrbitControls;
export let transform: TransformControls;

// Cleanup function para shortcuts
let cleanupShortcuts: (() => void) | null = null;

export function initControls(
  camera: THREE.Camera,
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene
) {
  // === ORBIT CONTROLS ===
  orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enableDamping = true;
  orbit.dampingFactor = 0.05;

  // === TRANSFORM CONTROLS (GIZMO) ===
  transform = new TransformControls(camera, renderer.domElement);
  
  // Marcar como no seleccionable recursivamente
  function markNeverSelectRecursive(obj: THREE.Object3D) {
    obj.userData._neverSelect = true;
    obj.userData._isGizmo = true;
    if (obj.children && obj.children.length) {
      obj.children.forEach(child => markNeverSelectRecursive(child));
    }
  }

  // Agregar gizmo a la escena
  if ((transform as any)._gizmo && (transform as any)._gizmo instanceof THREE.Object3D) {
    markNeverSelectRecursive((transform as any)._gizmo as THREE.Object3D);
    scene.add((transform as any)._gizmo);
  } else {
    markNeverSelectRecursive(transform as unknown as THREE.Object3D);
    scene.add(transform as unknown as THREE.Object3D);
  }

  // Bloquear orbit mientras se arrastra el gizmo
  transform.addEventListener("dragging-changed", (e: any) => {
    orbit.enabled = !e.value;
  });

  // Aplicar configuración estilo Spline
  applySplineDefaults(transform);

  // Vincular atajos de teclado (W/E/R/G/Shift)
  cleanupShortcuts = bindGizmoShortcuts(transform, {
    onModeChange: (mode) => {
      console.log(`🎯 Gizmo mode: ${mode.toUpperCase()}`);
      updateGizmoModeUI(mode);
    },
    onSpaceChange: (space) => {
      console.log(`🌐 Gizmo space: ${space}`);
    },
    onSnappingChange: (enabled) => {
      console.log(`📐 Snapping: ${enabled ? 'ON' : 'OFF'}`);
    }
  });

  console.log('✅ Controls initialized with Spline-like shortcuts (W/E/R/G)');
  return { orbit, transform };
}

/**
 * Actualiza UI del modo de gizmo (si existe)
 */
function updateGizmoModeUI(mode: 'translate' | 'rotate' | 'scale'): void {
  // Actualizar botones si existen
  const btnMove = document.getElementById('btnToolMove');
  const btnRotate = document.getElementById('btnToolRotate');
  const btnScale = document.getElementById('btnToolScale');
  
  [btnMove, btnRotate, btnScale].forEach(btn => btn?.classList.remove('active'));
  
  switch (mode) {
    case 'translate':
      btnMove?.classList.add('active');
      break;
    case 'rotate':
      btnRotate?.classList.add('active');
      break;
    case 'scale':
      btnScale?.classList.add('active');
      break;
  }
}

/**
 * Cleanup de los controles
 */
export function disposeControls(): void {
  if (cleanupShortcuts) {
    cleanupShortcuts();
    cleanupShortcuts = null;
  }
  orbit?.dispose();
  transform?.dispose();
}