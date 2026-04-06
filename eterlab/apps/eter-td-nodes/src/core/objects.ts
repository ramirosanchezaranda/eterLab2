// ── Objetos del scene y selección ──

import * as THREE from "three";
import { scene, camera, orbit, transform, raycaster, mouseNDC } from "./scene";
import { canvas, layersEl, selName } from "../ui/dom";

export const objects: THREE.Object3D[] = [];
let selected: THREE.Object3D | null = null;
let soloTarget: THREE.Object3D | null = null;

let onSelectionChange: (() => void) | null = null;
export function setOnSelectionChange(cb: () => void): void {
  onSelectionChange = cb;
}

export function getSelected(): THREE.Object3D | null {
  return selected;
}

export function makePBRMaterial(colorHex: string, emissiveHex: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(colorHex),
    emissive: new THREE.Color(emissiveHex),
    metalness: 0.0,
    roughness: 0.14,
    transmission: 1.0,
    thickness: 0.25,
    ior: 1.45,
    envMapIntensity: 1.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.12,
  });
}

export function addSphere(colorHex: string, emissiveHex: string): void {
  const geo = new THREE.SphereGeometry(0.8, 64, 64);
  const mesh = new THREE.Mesh(geo, makePBRMaterial(colorHex, emissiveHex));
  mesh.position.set(0, 0, 0);
  mesh.name = `sphere_${objects.length + 1}`;
  mesh.userData._rootSelectable = true;
  mesh.userData.visible = true;
  mesh.userData.locked = false;
  scene.add(mesh);
  objects.push(mesh);
  setSelected(mesh);
  refreshLayers();
  frameSelected();
}

export function addTorus(colorHex: string, emissiveHex: string): void {
  const geo = new THREE.TorusKnotGeometry(0.55, 0.18, 160, 24);
  const mesh = new THREE.Mesh(geo, makePBRMaterial(colorHex, emissiveHex));
  mesh.position.set(0, 0, 0);
  mesh.name = `torus_${objects.length + 1}`;
  mesh.userData._rootSelectable = true;
  mesh.userData.visible = true;
  mesh.userData.locked = false;
  scene.add(mesh);
  objects.push(mesh);
  setSelected(mesh);
  refreshLayers();
  frameSelected();
}

export function addParticles(kind: "particles" | "smoke"): void {
  const count = kind === "smoke" ? 5000 : 12000;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const r = kind === "smoke" ? Math.random() * 1.6 : 1.2 + Math.random() * 1.6;
    const a = Math.random() * Math.PI * 2;
    const h = (Math.random() - 0.5) * (kind === "smoke" ? 1.8 : 1.2);
    pos[i3 + 0] = Math.cos(a) * r * (0.6 + Math.random() * 0.6);
    pos[i3 + 1] = h;
    pos[i3 + 2] = Math.sin(a) * r * (0.6 + Math.random() * 0.6);
  }
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    size: kind === "smoke" ? 0.04 : 0.02,
    color: kind === "smoke" ? 0xcccccc : 0x9adfff,
    transparent: true,
    opacity: kind === "smoke" ? 0.2 : 0.55,
    depthWrite: false,
    blending: kind === "smoke" ? THREE.NormalBlending : THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(geo, mat);
  pts.name = `${kind}_${objects.length + 1}`;
  pts.userData._rootSelectable = true;
  pts.userData.visible = true;
  pts.userData.locked = false;
  scene.add(pts);
  objects.push(pts);
  setSelected(pts);
  refreshLayers();
  frameSelected();
}

export function deleteSelected(): void {
  if (!selected) return;
  transform.detach();
  scene.remove(selected);
  const idx = objects.indexOf(selected);
  if (idx >= 0) objects.splice(idx, 1);
  selected = null;
  selName.textContent = "—";
  refreshLayers();
  onSelectionChange?.();
}

export function clearAll(): void {
  transform.detach();
  for (const o of [...objects]) scene.remove(o);
  objects.length = 0;
  selected = null;
  soloTarget = null;
  selName.textContent = "—";
  refreshLayers();
  onSelectionChange?.();
}

export function setSelected(obj: THREE.Object3D | null): void {
  selected = obj;
  transform.detach();
  if (obj && !obj.userData?.locked) transform.attach(obj);
  selName.textContent = obj ? obj.name || obj.type : "—";
  refreshLayers();
  onSelectionChange?.();
}

export function frameSelected(): void {
  if (!selected) return;
  const box = new THREE.Box3().setFromObject(selected);
  const size = box.getSize(new THREE.Vector3()).length();
  const center = box.getCenter(new THREE.Vector3());
  orbit.target.copy(center);
  camera.position
    .copy(center)
    .add(new THREE.Vector3(1, 0.7, 1.2).normalize().multiplyScalar(Math.max(2.4, size * 1.3)));
  camera.near = Math.max(0.01, size / 200);
  camera.far = Math.max(50, size * 60);
  camera.updateProjectionMatrix();
}

function applyVisibility(): void {
  for (const o of objects) o.visible = o.userData.visible !== false;
}

function applySolo(): void {
  if (!soloTarget) {
    for (const o of objects) o.visible = o.userData.visible !== false;
    return;
  }
  for (const o of objects) {
    o.visible = o === soloTarget && o.userData.visible !== false;
  }
}

function toggleLock(obj: THREE.Object3D): void {
  obj.userData.locked = !obj.userData.locked;
  if (selected === obj) {
    transform.detach();
    if (!obj.userData.locked) transform.attach(obj);
  }
  refreshLayers();
}

export function refreshLayers(): void {
  layersEl.innerHTML = "";
  if (!objects.length) {
    layersEl.innerHTML = `<div class="hint">No objects.</div>`;
    return;
  }
  for (const o of objects) {
    const row = document.createElement("div");
    row.className = "layer" + (selected === o ? " selected" : "");

    const name = document.createElement("input");
    name.className = "name";
    name.value = o.name || o.type || "Object";
    name.title = "Renombrar layer";
    name.addEventListener("change", () => {
      o.name = name.value.trim() || o.name;
      if (selected === o) selName.textContent = o.name;
    });

    const eye = document.createElement("button");
    eye.className = "iconbtn" + (o.userData.visible !== false ? " active" : "");
    eye.textContent = "👁";
    eye.title = "Toggle visibility";
    eye.onclick = (ev) => {
      ev.stopPropagation();
      o.userData.visible = !(o.userData.visible !== false);
      applyVisibility();
      applySolo();
      refreshLayers();
    };

    const lock = document.createElement("button");
    lock.className = "iconbtn" + (o.userData.locked ? " active" : "");
    lock.textContent = "🔒";
    lock.title = "Toggle lock (disable transform)";
    lock.onclick = (ev) => {
      ev.stopPropagation();
      toggleLock(o);
    };

    const pin = document.createElement("button");
    pin.className = "iconbtn" + (soloTarget === o ? " active" : "");
    pin.textContent = "🧷";
    pin.title = "Solo this object";
    pin.onclick = (ev) => {
      ev.stopPropagation();
      soloTarget = soloTarget === o ? null : o;
      applySolo();
      refreshLayers();
    };

    row.onclick = () => setSelected(o);
    row.append(name, eye, lock, pin);
    layersEl.appendChild(row);
  }
}

function isInTransformGizmo(object: THREE.Object3D): boolean {
  let o: THREE.Object3D | null = object;
  while (o) {
    if ((o as unknown) === transform) return true;
    o = o.parent;
  }
  return false;
}

export function setupSelectionPicking(): void {
  canvas.addEventListener("pointerdown", (e) => {
    if (transform.dragging) return;
    const rect = canvas.getBoundingClientRect();
    mouseNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouseNDC.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    raycaster.setFromCamera(mouseNDC, camera);
    const hits = raycaster
      .intersectObjects(scene.children, true)
      .filter((h) => h.object && ((h.object as any).isMesh || (h.object as any).isPoints))
      .filter(
        (h) => h.object && h.object.userData?._rootSelectable && !isInTransformGizmo(h.object),
      );
    if (hits.length) {
      let o: THREE.Object3D = hits[0].object;
      while (o.parent && o.parent !== scene && !o.userData._rootSelectable) o = o.parent;
      setSelected(o);
    } else {
      soloTarget = null;
      applySolo();
      setSelected(null);
    }
  });
}

export function firstEditableMaterial(
  obj: THREE.Object3D | null,
): THREE.MeshPhysicalMaterial | null {
  if (!obj) return null;
  const mat = (obj as any).material;
  if (mat && mat.isMeshPhysicalMaterial) return mat as THREE.MeshPhysicalMaterial;
  return null;
}
