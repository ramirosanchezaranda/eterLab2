// eter-draw-lab — selection, layers, picking, tool mode, primitives, GLB import, scene graph

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { disposeObject3D } from "@shared/three/dispose";
import { canvas, overlay, selName, layersEl, toolModePill, fileGlb } from "../ui/dom";
import { scene, camera, orbit, transform } from "./scene";
import { matRobotClean } from "./materials";

// ── Callback injection (set from main.ts) ─────────
let _refreshAllUI = () => {};
export function setRefreshAllUI(fn: () => void) {
  _refreshAllUI = fn;
}

// ── Selection state ───────────────────────────────
export let selected: THREE.Object3D | null = null;
export let soloTarget: THREE.Object3D | null = null;

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

export function getSelectableRoots() {
  return scene.children.filter((o) => o.userData?._rootSelectable);
}

function isInTransformGizmo(object: THREE.Object3D): boolean {
  let o: THREE.Object3D | null = object;
  while (o) {
    if (o === transform.getHelper()) return true;
    o = o.parent;
  }
  return false;
}

export function setSelected(obj: THREE.Object3D | null) {
  selected = obj;
  transform.detach();
  if (obj && !obj.userData?.locked) transform.attach(obj);
  selName.textContent = obj ? obj.name || obj.type : "—";
  _refreshAllUI();
  refreshLayers();
}

// ── Solo ──────────────────────────────────────────
export function applySolo() {
  if (!soloTarget) {
    for (const o of getSelectableRoots()) o.visible = o.userData.visible !== false;
    return;
  }
  for (const o of getSelectableRoots())
    o.visible = o === soloTarget && o.userData.visible !== false;
}

// ── Layers ────────────────────────────────────────
export function refreshLayers() {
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
    name.value = o.name || o.type || "Object";
    name.addEventListener("change", () => {
      o.name = name.value.trim() || o.name;
      if (selected === o) selName.textContent = o.name;
    });

    const eye = document.createElement("button");
    eye.className = "iconbtn" + (o.userData.visible !== false ? " active" : "");
    eye.textContent = "👁";
    eye.onclick = (ev) => {
      ev.stopPropagation();
      o.userData.visible = !(o.userData.visible !== false);
      applySolo();
      refreshLayers();
    };

    const lock = document.createElement("button");
    lock.className = "iconbtn" + (o.userData.locked ? " active" : "");
    lock.textContent = "🔒";
    lock.onclick = (ev) => {
      ev.stopPropagation();
      o.userData.locked = !o.userData.locked;
      if (selected === o) {
        transform.detach();
        if (!o.userData.locked) transform.attach(o);
      }
      refreshLayers();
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

// ── Tool mode ─────────────────────────────────────
export type ToolMode = "select" | "draw" | "edit";
export let toolMode: ToolMode = "select";

let _clearOverlay = () => {};
let _drawOverlayAll = () => {};
let _resetDragPoint = () => {};
export function setDrawCallbacks(clearFn: () => void, drawFn: () => void, resetFn: () => void) {
  _clearOverlay = clearFn;
  _drawOverlayAll = drawFn;
  _resetDragPoint = resetFn;
}

export function setToolMode(mode: ToolMode) {
  toolMode = mode;
  toolModePill.textContent = "mode: " + mode;
  overlay.style.pointerEvents = mode === "draw" || mode === "edit" ? "auto" : "none";
  if (mode === "select") {
    _clearOverlay();
    _resetDragPoint();
  }
  _drawOverlayAll();
}

// ── Picking ───────────────────────────────────────
function onPickPointerDown(e: PointerEvent) {
  if (toolMode !== "select") return;
  if (transform.dragging) return;

  const rect = canvas.getBoundingClientRect();
  mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
  raycaster.setFromCamera(mouse, camera);

  const hits = raycaster.intersectObjects(scene.children, true).filter((h) => {
    const o = h.object;
    return (o as THREE.Mesh).isMesh && !o.userData?._neverSelect && !isInTransformGizmo(o);
  });

  if (hits.length) {
    let o = hits[0].object;
    while (o.parent && o.parent !== scene && !o.userData._rootSelectable) o = o.parent;
    setSelected(o);
  } else {
    soloTarget = null;
    applySolo();
    setSelected(null);
  }
}
canvas.addEventListener("pointerdown", onPickPointerDown);

// ── Keyboard ──────────────────────────────────────
function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  );
}

window.addEventListener("keydown", (e) => {
  if (isTyping(e.target)) return;
  if (e.key === "w" || e.key === "W") transform.setMode("translate");
  if (e.key === "e" || e.key === "E") transform.setMode("rotate");
  if (e.key === "r" || e.key === "R") transform.setMode("scale");
  if (e.key === "Delete") deleteSelected();
  if (e.key === "Escape") setToolMode("select");
});

// ── Delete ────────────────────────────────────────
export function deleteSelected() {
  if (!selected) return;
  transform.detach();
  scene.remove(selected);
  disposeObject3D(selected);
  selected = null;
  selName.textContent = "—";
  _refreshAllUI();
  refreshLayers();
}

// ── Add mesh helper ───────────────────────────────
export function addMesh<T extends THREE.Object3D>(mesh: T): T {
  mesh.userData._rootSelectable = true;
  mesh.userData.visible = true;
  mesh.userData.locked = false;
  mesh.castShadow = true;
  mesh.receiveShadow = false;
  scene.add(mesh);
  setSelected(mesh);
  refreshLayers();
  frameSelected();
  return mesh;
}

// ── Primitives ────────────────────────────────────
export function addSphere() {
  const geo = new THREE.SphereGeometry(0.55, 96, 96);
  const mesh = new THREE.Mesh(geo, matRobotClean());
  mesh.position.set(0, -0.2, 0);
  mesh.name = "Sphere";
  mesh.userData._kind = "sphere";
  return addMesh(mesh);
}

export function addPlane() {
  const geo = new THREE.PlaneGeometry(1.6, 1.0, 1, 1);
  const mesh = new THREE.Mesh(geo, matRobotClean());
  mesh.position.set(0, 0.2, 0);
  mesh.rotation.x = -0.25;
  mesh.name = "Plane";
  mesh.userData._kind = "plane";
  return addMesh(mesh);
}

export function addBox() {
  const geo = new THREE.BoxGeometry(0.9, 0.9, 0.9, 1, 1, 1);
  const mesh = new THREE.Mesh(geo, matRobotClean());
  mesh.position.set(0, -0.1, 0);
  mesh.name = "Box";
  mesh.userData._kind = "box";
  return addMesh(mesh);
}

export function addTorus() {
  const geo = new THREE.TorusGeometry(0.5, 0.18, 64, 160);
  const mesh = new THREE.Mesh(geo, matRobotClean());
  mesh.position.set(0, 0.1, 0);
  mesh.name = "Torus";
  mesh.userData._kind = "torus";
  return addMesh(mesh);
}

export function addCapsule() {
  const geo = new THREE.CapsuleGeometry(0.35, 0.9, 16, 64);
  const mesh = new THREE.Mesh(geo, matRobotClean());
  mesh.position.set(0, 0.05, 0);
  mesh.name = "Capsule";
  mesh.userData._kind = "capsule";
  return addMesh(mesh);
}

// ── GLB import ────────────────────────────────────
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
      root.userData._rootSelectable = true;
      root.userData.visible = true;
      root.userData.locked = false;
      root.userData._kind = "glb";

      root.traverse((n) => {
        if (!(n as THREE.Mesh).isMesh) return;
        const mesh = n as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = false;
        mesh.material = matRobotClean();
      });

      scene.add(root);
      setSelected(root);
      refreshLayers();
      frameSelected();
    },
    undefined,
    (err) => {
      console.error(err);
      alert("No se pudo cargar GLB/GLTF.");
    },
  );
});

// ── Frame selected ────────────────────────────────
export function frameSelected() {
  if (!selected) return;
  const box = new THREE.Box3().setFromObject(selected);
  const size = box.getSize(new THREE.Vector3()).length();
  const center = box.getCenter(new THREE.Vector3());
  orbit.target.copy(center);
  camera.position
    .copy(center)
    .add(new THREE.Vector3(1, 0.7, 1).normalize().multiplyScalar(Math.max(2.2, size * 1.2)));
  camera.near = Math.max(0.01, size / 120);
  camera.far = Math.max(80, size * 40);
  camera.updateProjectionMatrix();
}

// ── Clear all selectable objects ──────────────────
export function clearSelectableObjects() {
  transform.detach();
  const roots = getSelectableRoots();
  for (const o of roots) {
    scene.remove(o);
    disposeObject3D(o);
  }
  selected = null;
  selName.textContent = "—";
  refreshLayers();
  _refreshAllUI();
}
