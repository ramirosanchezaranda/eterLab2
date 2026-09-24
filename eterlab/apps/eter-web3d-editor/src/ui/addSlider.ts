import { MarchingCubes } from "three/addons/objects/MarchingCubes.js";
import type * as THREE from "three";

export function addSlider(
  container: HTMLElement,
  {
    label,
    tip = "",
    min,
    max,
    step,
    get,
    set,
    fmt = (v: number) => v.toFixed(2),
  }: {
    label: string;
    tip?: string;
    min: number;
    max: number;
    step: number;
    get: () => number;
    set: (v: number) => void;
    fmt?: (v: number) => string;
  },
) {
  const wrap = document.createElement("div");
  wrap.className = "slider";
  const meta = document.createElement("div");
  meta.className = "meta";
  const k = document.createElement("div");
  k.className = "k";
  k.textContent = label;
  const tt = tip || label;
  wrap.title = tt;
  meta.title = tt;
  k.title = tt;
  const v = document.createElement("div");
  v.className = "v";
  v.textContent = fmt(get());
  meta.appendChild(k);
  meta.appendChild(v);

  const r = document.createElement("input");
  r.type = "range";
  r.min = String(min);
  r.max = String(max);
  r.step = String(step);
  r.value = String(get());
  r.title = tip || label;
  v.title = tip || label;
  r.addEventListener("input", () => {
    set(parseFloat(r.value));
    v.textContent = fmt(get());
  });

  wrap.appendChild(meta);
  wrap.appendChild(r);
  container.appendChild(wrap);
}

export function firstPhysicalMaterial(obj: any): THREE.MeshPhysicalMaterial | null {
  if (!obj) return null;

  if (obj instanceof MarchingCubes && obj.material) {
    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    if (mat && (mat as any).isMeshPhysicalMaterial) {
      return mat as THREE.MeshPhysicalMaterial;
    }
  }

  let found: THREE.MeshPhysicalMaterial | null = null;
  obj.traverse?.((n: any) => {
    if (found) return;
    if (n.isMesh) {
      const m = Array.isArray(n.material) ? n.material[0] : n.material;
      if (m && (m as any).isMeshPhysicalMaterial) {
        found = m as THREE.MeshPhysicalMaterial;
      }
    }
  });

  return found;
}
