// @ts-nocheck — TODO: remove (needs Three.js type guards)
// eter-draw-lab — material factory functions

import * as THREE from "three";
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

export function firstPhysicalMaterial(obj) {
  if (!obj) return null;
  let found = null;
  obj.traverse?.((n) => {
    if (found) return;
    if (n.isMesh) {
      const m = Array.isArray(n.material) ? n.material[0] : n.material;
      if (m && m.isMeshPhysicalMaterial) found = m;
    }
  });
  return found;
}

export function applyMaterialPreset(presetFn, target, onDone) {
  if (!target) return;
  target.traverse?.((n) => {
    if (n.isMesh) {
      n.material?.dispose?.();
      n.material = presetFn();
      n.castShadow = true;
      n.receiveShadow = false;
    }
  });
  onDone?.();
}

export function getMaterialSnapshot(m) {
  if (!m || !m.isMeshPhysicalMaterial) return null;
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

function guessMaterialType(m) {
  if ((m.metalness ?? 0) > 0.8) return "chrome";
  if ((m.transmission ?? 0) > 0.5 && (m.roughness ?? 0) < 0.2) return "glass";
  return "robot";
}

export function applyMaterialSnapshot(target, snap) {
  if (!snap) return;
  let base;
  if (snap.type === "chrome") base = matChrome();
  else if (snap.type === "glass") base = matGlass();
  else base = matRobotClean();

  base.color.set(snap.color || "#111111");
  base.metalness = snap.metalness ?? base.metalness;
  base.roughness = snap.roughness ?? base.roughness;
  base.clearcoat = snap.clearcoat ?? base.clearcoat;
  base.clearcoatRoughness = snap.clearcoatRoughness ?? base.clearcoatRoughness;
  base.transmission = snap.transmission ?? base.transmission;
  base.thickness = snap.thickness ?? base.thickness;
  base.ior = snap.ior ?? base.ior;
  base.envMapIntensity = snap.envMapIntensity ?? base.envMapIntensity;

  target.traverse?.((n) => {
    if (n.isMesh) {
      n.material?.dispose?.();
      n.material = base.clone();
      n.castShadow = true;
      n.receiveShadow = false;
    }
  });
}
