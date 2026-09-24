/**
 * Sistema de interacción líquida
 * Permite crear gotas/líquidos que siguen el mouse
 */

import * as THREE from "three";
import { quality } from "./quality";
import { patchMeshForDeform } from "./deform";
import { setSelected } from "./selection";
import { refreshLayers } from "../ui/layers";

export interface LiquidConfig {
  color: number;
  size: number;
  segments: number;
  material: "water" | "mercury" | "honey" | "oil" | "plasma";
}

const materialConfigs: Record<string, () => THREE.MeshPhysicalMaterial> = {
  water: () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x88ccff,
      metalness: 0.0,
      roughness: 0.0,
      transmission: 0.98,
      thickness: 1.5,
      ior: 1.333,
      envMapIntensity: 1.5,
    }),
  mercury: () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xc0c0c0,
      metalness: 1.0,
      roughness: 0.0,
      clearcoat: 1.0,
      envMapIntensity: 3.0,
    }),
  honey: () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xffaa00,
      metalness: 0.0,
      roughness: 0.1,
      transmission: 0.9,
      thickness: 2.0,
      ior: 1.504,
      attenuationColor: new THREE.Color(0xcc6600),
      attenuationDistance: 1.5,
    }),
  oil: () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x1a1a1a,
      metalness: 0.1,
      roughness: 0.0,
      transmission: 0.7,
      iridescence: 1.0,
      iridescenceIOR: 1.3,
      iridescenceThicknessRange: [200, 1000],
    }),
  plasma: () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xff00ff,
      metalness: 0.0,
      roughness: 0.0,
      transmission: 0.9,
      emissive: new THREE.Color(0xff00ff),
      emissiveIntensity: 0.8,
      envMapIntensity: 2.0,
    }),
};

let isDrawing = false;
let currentDrops: THREE.Mesh[] = [];
let lastDropTime = 0;
let dropInterval = 50;
let liquidType: keyof typeof materialConfigs = "water";
let dropSize = 0.15;

export function setLiquidType(type: keyof typeof materialConfigs): void {
  liquidType = type;
}

export function setDropSize(size: number): void {
  dropSize = Math.max(0.05, Math.min(0.5, size));
}

export function setDropInterval(ms: number): void {
  dropInterval = Math.max(20, Math.min(200, ms));
}

/**
 * Crea una gota de líquido en la posición 3D
 */
function createDrop(position: THREE.Vector3, scene: THREE.Scene): THREE.Mesh {
  const segments = Math.max(16, quality.sphereSegments);
  const geo = new THREE.SphereGeometry(dropSize, segments, segments);
  geo.computeVertexNormals();

  const mat = materialConfigs[liquidType]();
  const mesh = new THREE.Mesh(geo, mat);

  mesh.position.copy(position);
  mesh.name = `Liquid_${liquidType}_${Date.now()}`;
  mesh.userData._rootSelectable = true;
  mesh.userData.locked = false;
  mesh.userData.visible = true;
  mesh.userData._isLiquidDrop = true;
  mesh.userData._liquidType = liquidType;

  scene.add(mesh);
  patchMeshForDeform(mesh);

  return mesh;
}

/**
 * Obtiene la posición 3D desde el mouse usando un plano de referencia
 */
function getMousePosition3D(
  event: PointerEvent,
  canvas: HTMLCanvasElement,
  camera: THREE.Camera,
  plane: THREE.Plane,
): THREE.Vector3 | null {
  const rect = canvas.getBoundingClientRect();
  const mouse = new THREE.Vector2(
    ((event.clientX - rect.left) / rect.width) * 2 - 1,
    -(((event.clientY - rect.top) / rect.height) * 2 - 1),
  );

  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(mouse, camera);

  const intersection = new THREE.Vector3();
  if (raycaster.ray.intersectPlane(plane, intersection)) {
    return intersection;
  }
  return null;
}

/**
 * Inicializa el sistema de dibujo con líquidos
 */
export function initLiquidDrawing(
  canvas: HTMLCanvasElement,
  camera: THREE.Camera,
  scene: THREE.Scene,
  getDrawPlane: () => THREE.Plane,
): {
  startDrawing: () => void;
  stopDrawing: () => void;
  isActive: () => boolean;
  getDrops: () => THREE.Mesh[];
  clearDrops: () => void;
  mergeDrops: () => THREE.Mesh | null;
} {
  const handlePointerDown = (e: PointerEvent) => {
    if (!isDrawing) return;
    if (e.button !== 0) return;

    const pos = getMousePosition3D(e, canvas, camera, getDrawPlane());
    if (pos) {
      const drop = createDrop(pos, scene);
      currentDrops.push(drop);
      lastDropTime = Date.now();
      refreshLayers(scene);
    }
  };

  const handlePointerMove = (e: PointerEvent) => {
    if (!isDrawing) return;
    if (!(e.buttons & 1)) return;

    const now = Date.now();
    if (now - lastDropTime < dropInterval) return;

    const pos = getMousePosition3D(e, canvas, camera, getDrawPlane());
    if (pos) {
      const drop = createDrop(pos, scene);
      currentDrops.push(drop);
      lastDropTime = now;
    }
  };

  canvas.addEventListener("pointerdown", handlePointerDown);
  canvas.addEventListener("pointermove", handlePointerMove);

  return {
    startDrawing: () => {
      isDrawing = true;
      currentDrops = [];
      console.log(`🎨 Liquid drawing started: ${liquidType}`);
    },
    stopDrawing: () => {
      isDrawing = false;
      if (currentDrops.length > 0) {
        refreshLayers(scene);
      }
      console.log(`⏹️ Liquid drawing stopped: ${currentDrops.length} drops`);
    },
    isActive: () => isDrawing,
    getDrops: () => [...currentDrops],
    clearDrops: () => {
      currentDrops.forEach((d) => {
        scene.remove(d);
        d.geometry.dispose();
        (d.material as THREE.Material).dispose();
      });
      currentDrops = [];
      refreshLayers(scene);
    },
    mergeDrops: () => {
      if (currentDrops.length < 2) return null;

      const merged = new THREE.Group();
      merged.name = `LiquidGroup_${liquidType}_${Date.now()}`;
      merged.userData._rootSelectable = true;
      merged.userData.locked = false;
      merged.userData.visible = true;

      const center = new THREE.Vector3();
      currentDrops.forEach((d) => {
        center.add(d.position);
      });
      center.divideScalar(currentDrops.length);

      currentDrops.forEach((d) => {
        scene.remove(d);
        d.position.sub(center);
        merged.add(d);
      });

      merged.position.copy(center);
      scene.add(merged);
      currentDrops = [];

      setSelected(merged, scene);
      refreshLayers(scene);

      return merged as unknown as THREE.Mesh;
    },
  };
}

/**
 * Sistema de arrastre de objetos con el mouse
 */
export function initObjectDragging(
  canvas: HTMLCanvasElement,
  camera: THREE.Camera,
  _scene: THREE.Scene,
  orbit: any,
  getSelected: () => THREE.Object3D | null,
  isTransformActive: () => boolean,
): void {
  let isDragging = false;
  const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const dragOffset = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();

  const updateMouse = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
  };

  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    if (isTransformActive()) return;
    if (!e.altKey) return;

    const selected = getSelected();
    if (!selected) return;
    if (selected.userData.locked) return;

    updateMouse(e);
    raycaster.setFromCamera(mouse, camera);

    const cameraDir = new THREE.Vector3();
    camera.getWorldDirection(cameraDir);
    dragPlane.setFromNormalAndCoplanarPoint(cameraDir.negate(), selected.position);

    const intersection = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(dragPlane, intersection)) {
      dragOffset.copy(selected.position).sub(intersection);
      isDragging = true;
      orbit.enabled = false;
      canvas.style.cursor = "grabbing";
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!isDragging) return;

    const selected = getSelected();
    if (!selected) {
      isDragging = false;
      return;
    }

    updateMouse(e);
    raycaster.setFromCamera(mouse, camera);

    const intersection = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(dragPlane, intersection)) {
      selected.position.copy(intersection.add(dragOffset));
    }
  });

  const stopDragging = () => {
    if (isDragging) {
      isDragging = false;
      orbit.enabled = true;
      canvas.style.cursor = "";
    }
  };

  canvas.addEventListener("pointerup", stopDragging);
  canvas.addEventListener("pointerleave", stopDragging);

  console.log("✅ Object dragging initialized (Alt+click to drag)");
}
