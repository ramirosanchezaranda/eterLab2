// ── Objetos, selección y layers ──

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MarchingCubes } from "three/addons/objects/MarchingCubes.js";

import { scene, camera, orbit, transform } from "./scene";
import { createTextSprite } from "./text";
import { makeLiquidGlassMaterial } from "./materials";
import { canvas, layersEl, selName, textValueEl, textColorEl, fileGlb } from "../ui/dom";

let selected: THREE.Object3D | null = null;
let soloTarget: THREE.Object3D | null = null;

let onSelectionChange: (() => void) | null = null;
export function setOnSelectionChange(cb: () => void): void {
  onSelectionChange = cb;
}

export function getSelected(): THREE.Object3D | null {
  return selected;
}

function getSelectableRoots() {
  return scene.children.filter((o) => (o as any).userData?._rootSelectable);
}

function isInTransformGizmo(object: THREE.Object3D): boolean {
  const helper = transform.getHelper();
  let o: THREE.Object3D | null = object;
  while (o) {
    if (o === helper) return true;
    o = o.parent;
  }
  return false;
}

export function setSelected(obj: THREE.Object3D | null): void {
  selected = obj;
  transform.detach();
  if (obj && !(obj as any).userData?.locked) transform.attach(obj);
  selName.textContent = obj ? (obj as any).name || obj.type : "—";
  onSelectionChange?.();
  refreshLayers();
}

export function setupSelectionPicking(): void {
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();

  canvas.addEventListener("pointerdown", (e) => {
    if ((transform as any).dragging) return;
    if (e.shiftKey) return;

    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    raycaster.setFromCamera(mouse, camera);

    const hits = raycaster.intersectObjects(scene.children, true).filter((h) => {
      const o: any = h.object;
      return o && (o.isMesh || o.isSprite) && !o.userData?._neverSelect && !isInTransformGizmo(o);
    });

    if (hits.length) {
      let o: THREE.Object3D = hits[0].object;
      while (o.parent && o.parent !== scene && !(o as any).userData._rootSelectable) o = o.parent;
      setSelected(o);
    } else {
      soloTarget = null;
      applySolo();
      setSelected(null);
    }
  });
}

function applyVisibility(): void {
  for (const o of getSelectableRoots()) (o as any).visible = (o as any).userData.visible !== false;
}

function applySolo(): void {
  if (!soloTarget) {
    for (const o of getSelectableRoots())
      (o as any).visible = (o as any).userData.visible !== false;
    return;
  }
  for (const o of getSelectableRoots()) {
    (o as any).visible = o === soloTarget && (o as any).userData.visible !== false;
  }
}

function toggleLock(obj: THREE.Object3D): void {
  (obj as any).userData.locked = !(obj as any).userData.locked;
  if (selected === obj) {
    transform.detach();
    if (!(obj as any).userData.locked) transform.attach(obj);
  }
  refreshLayers();
}

export function refreshLayers(): void {
  layersEl.innerHTML = "";
  const roots = getSelectableRoots();
  if (!roots.length) {
    layersEl.innerHTML = `<div class="hint">No objects.</div>`;
    return;
  }
  for (const o of roots) {
    const row = document.createElement("div");
    row.className = "layer" + (selected === o ? " selected" : "");

    const name = document.createElement("input");
    name.className = "name";
    name.value = (o as any).name || o.type || "Object";
    name.addEventListener("change", () => {
      (o as any).name = name.value.trim() || (o as any).name;
      if (selected === o) selName.textContent = (o as any).name;
    });

    const eye = document.createElement("button");
    eye.className = "iconbtn" + ((o as any).userData.visible !== false ? " active" : "");
    eye.textContent = "👁";
    eye.onclick = (ev) => {
      ev.stopPropagation();
      (o as any).userData.visible = !((o as any).userData.visible !== false);
      applyVisibility();
      applySolo();
      refreshLayers();
    };

    const lock = document.createElement("button");
    lock.className = "iconbtn" + ((o as any).userData.locked ? " active" : "");
    lock.textContent = "🔒";
    lock.onclick = (ev) => {
      ev.stopPropagation();
      toggleLock(o);
    };

    const pin = document.createElement("button");
    pin.className = "iconbtn" + (soloTarget === o ? " active" : "");
    pin.textContent = "🧷";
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

export function addGlassCard(): THREE.Mesh {
  const geo = new THREE.ShapeGeometry(roundedRectShape(2.0, 0.8, 0.2), 64);
  const mat = makeLiquidGlassMaterial();
  const card = new THREE.Mesh(geo, mat);
  card.position.set(0, 0.15, 0);
  card.rotation.x = -0.08;
  card.name = "GlassCard";
  (card as any).userData._rootSelectable = true;
  (card as any).userData.visible = true;
  (card as any).userData.locked = false;
  scene.add(card);

  const t = createTextSprite({
    text: textValueEl.value || "Liquid Glass",
    color: textColorEl.value || "#ffffff",
    fontPx: 74,
    padding: 46,
    radius: 56,
    bgAlpha: 0.0,
  });
  t.position.copy(card.position).add(new THREE.Vector3(0, 0.03, 0.06));
  t.name = "Text";
  scene.add(t);

  setSelected(card);
  refreshLayers();
  return card;
}

export function addText(): THREE.Sprite {
  const t = createTextSprite({
    text: textValueEl.value || "Liquid Glass",
    color: textColorEl.value || "#ffffff",
    fontPx: 78,
    padding: 48,
    radius: 60,
    bgAlpha: 0.0,
  });
  t.position.set(0, 0.35, 0);
  t.name = "Text";
  scene.add(t);
  setSelected(t);
  refreshLayers();
  return t;
}

export function deleteSelected(): void {
  if (!selected) return;
  transform.detach();
  scene.remove(selected);
  selected = null;
  selName.textContent = "—";
  onSelectionChange?.();
  refreshLayers();
}

export function frameSelected(): void {
  if (!selected) return;
  const box = new THREE.Box3().setFromObject(selected);
  const size = box.getSize(new THREE.Vector3()).length();
  const center = box.getCenter(new THREE.Vector3());
  orbit.target.copy(center);
  camera.position
    .copy(center)
    .add(new THREE.Vector3(1, 0.6, 1).normalize().multiplyScalar(Math.max(2.0, size * 1.2)));
  camera.near = Math.max(0.01, size / 100);
  camera.far = Math.max(80, size * 30);
  camera.updateProjectionMatrix();
}

export function applyMaterialPreset(presetFn: () => THREE.MeshPhysicalMaterial): void {
  if (!selected) return;
  if (selected instanceof MarchingCubes) {
    (selected as any).material?.dispose?.();
    (selected as any).material = presetFn();
    onSelectionChange?.();
    return;
  }
  if ((selected as any).userData?._isTextSprite) return;
  (selected as any).traverse?.((n: any) => {
    if (n.isMesh) {
      n.material?.dispose?.();
      n.material = presetFn();
    }
  });
  onSelectionChange?.();
}

export function setupGlbImport(): void {
  const loader = new GLTFLoader();
  fileGlb.addEventListener("change", () => {
    const f = fileGlb.files?.[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    loader.load(
      url,
      (gltf) => {
        URL.revokeObjectURL(url);
        const root = gltf.scene;
        root.name = f.name.replace(/\.(glb|gltf)$/i, "");
        (root as any).userData._rootSelectable = true;
        (root as any).userData.visible = true;
        (root as any).userData.locked = false;
        scene.add(root);
        setSelected(root);
        frameSelected();
        refreshLayers();
      },
      undefined,
      (err) => {
        console.error(err);
        alert("No se pudo cargar GLB/GLTF.");
      },
    );
  });
}

function roundedRectShape(w: number, h: number, r: number) {
  const x = -w / 2,
    y = -h / 2;
  const s = new THREE.Shape();
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
