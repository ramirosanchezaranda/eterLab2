// eter-draw-lab — material factory functions

import * as THREE from "three";
import { disposeMaterial } from "@shared/three/dispose";
import { matColorEl } from "../ui/dom";

// ── Material presets ──────────────────────────────

export function matRobotClean() {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(matColorEl.value),
    metalness: 0.08,
    roughness: 0.35,
    clearcoat: 0.35,
    clearcoatRoughness: 0.25,
    envMapIntensity: 1.2,
  });
}

export function matGlass() {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(matColorEl.value),
    metalness: 0.0,
    roughness: 0.08,
    transmission: 1.0,
    thickness: 0.7,
    ior: 1.45,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.5,
  });
}

export function matChrome() {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(matColorEl.value),
    metalness: 1.0,
    roughness: 0.07,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.6,
  });
}

// ── Helpers ───────────────────────────────────────

type MaterialType = "chrome" | "glass" | "robot";

export interface MaterialSnapshot {
  type: MaterialType;
  color: string;
  metalness: number;
  roughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  transmission: number;
  thickness: number;
  ior: number;
  envMapIntensity: number;
}

function forEachMesh(root: THREE.Object3D, fn: (mesh: THREE.Mesh) => void): void {
  root.traverse((n) => {
    if ((n as THREE.Mesh).isMesh) fn(n as THREE.Mesh);
  });
}

// Reemplaza el material de todas las mallas de `target`, liberando el anterior.
function replaceMaterials(target: THREE.Object3D, make: () => THREE.Material): void {
  forEachMesh(target, (mesh) => {
    disposeMaterial(mesh.material);
    mesh.material = make();
    mesh.castShadow = true;
    mesh.receiveShadow = false;
  });
}

export function firstPhysicalMaterial(
  obj: THREE.Object3D | null,
): THREE.MeshPhysicalMaterial | null {
  let found: THREE.MeshPhysicalMaterial | null = null;
  obj?.traverse((n) => {
    if (found || !(n as THREE.Mesh).isMesh) return;
    const { material } = n as THREE.Mesh;
    const m = Array.isArray(material) ? material[0] : material;
    if ((m as THREE.MeshPhysicalMaterial)?.isMeshPhysicalMaterial) {
      found = m as THREE.MeshPhysicalMaterial;
    }
  });
  return found;
}

export function applyMaterialPreset(
  presetFn: () => THREE.Material,
  target: THREE.Object3D | null,
  onDone?: () => void,
): void {
  if (!target) return;
  replaceMaterials(target, presetFn);
  onDone?.();
}

export function getMaterialSnapshot(
  m: THREE.MeshPhysicalMaterial | null | undefined,
): MaterialSnapshot | null {
  if (!m?.isMeshPhysicalMaterial) return null;
  return {
    type: guessMaterialType(m),
    color: "#" + m.color.getHexString(),
    metalness: m.metalness ?? 0,
    roughness: m.roughness ?? 0.3,
    clearcoat: m.clearcoat ?? 0,
    clearcoatRoughness: m.clearcoatRoughness ?? 0,
    transmission: m.transmission ?? 0,
    thickness: m.thickness ?? 0,
    ior: m.ior ?? 1.45,
    envMapIntensity: m.envMapIntensity ?? 1.0,
  };
}

function guessMaterialType(m: THREE.MeshPhysicalMaterial): MaterialType {
  if ((m.metalness ?? 0) > 0.8) return "chrome";
  if ((m.transmission ?? 0) > 0.5 && (m.roughness ?? 0) < 0.2) return "glass";
  return "robot";
}

export function applyMaterialSnapshot(
  target: THREE.Object3D,
  snap: Partial<MaterialSnapshot> | null | undefined,
): void {
  if (!snap) return;
  const base =
    snap.type === "chrome" ? matChrome() : snap.type === "glass" ? matGlass() : matRobotClean();

  base.color.set(snap.color || "#111111");
  base.metalness = snap.metalness ?? base.metalness;
  base.roughness = snap.roughness ?? base.roughness;
  base.clearcoat = snap.clearcoat ?? base.clearcoat;
  base.clearcoatRoughness = snap.clearcoatRoughness ?? base.clearcoatRoughness;
  base.transmission = snap.transmission ?? base.transmission;
  base.thickness = snap.thickness ?? base.thickness;
  base.ior = snap.ior ?? base.ior;
  base.envMapIntensity = snap.envMapIntensity ?? base.envMapIntensity;

  replaceMaterials(target, () => base.clone());
}
