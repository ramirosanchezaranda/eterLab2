// eter-draw-lab — preset system (serialize / deserialize / save / load / import / export)

import * as THREE from "three";
import { context2d } from "@shared/dom/canvas";
import { canvas, bgColorEl, presetListEl } from "../ui/dom";
import {
  scene,
  camera,
  orbit,
  backPlate,
  dof,
  bokehPass,
  key,
  fill,
  rim,
  amb,
  shadowCatcherMat,
} from "./scene";
import { getSelectableRoots, setSelected, refreshLayers, clearSelectableObjects } from "./objects";
import {
  matRobotClean,
  firstPhysicalMaterial,
  getMaterialSnapshot,
  applyMaterialSnapshot,
  type MaterialSnapshot,
} from "./materials";
import {
  draw,
  getSmoothedOverlayPoints,
  makeExtrudeMeshFromOverlayPoints,
  type OverlayPoint,
} from "./draw";

type Vec3Tuple = [number, number, number];

// Parámetros de trazo guardados en userData._draw de cada malla dibujada.
type DrawSnapshot = Pick<
  typeof draw,
  | "closed"
  | "smoothEnabled"
  | "smoothTension"
  | "smoothSamples"
  | "depth"
  | "bevel"
  | "bevelSegments"
  | "steps"
> & { points: OverlayPoint[] };

interface SerializedObject {
  kind: string;
  name: string;
  position: Vec3Tuple;
  rotation: Vec3Tuple;
  scale: Vec3Tuple;
  visible: boolean;
  locked: boolean;
  material: MaterialSnapshot | null;
  draw?: Partial<DrawSnapshot> | null;
  note?: string;
}

type SceneData = ReturnType<typeof serializeScene>;

interface Preset {
  id: string;
  name: string;
  thumb?: string;
  data: SceneData;
  createdAt: number;
  updatedAt: number;
}

// ── Callback injection (set from main.ts) ─────────
let _refreshAllUI = () => {};
export function setPresetsRefreshAllUI(fn: () => void) {
  _refreshAllUI = fn;
}

// ── localStorage ──────────────────────────────────
const PRESET_KEY = "eter_studio_presets_v2";

function loadPresets(): Preset[] {
  try {
    const raw = localStorage.getItem(PRESET_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function savePresets(list: Preset[]) {
  localStorage.setItem(PRESET_KEY, JSON.stringify(list));
}

function nanoid() {
  return Math.random().toString(16).slice(2) + "-" + Date.now().toString(16);
}

// ── Serialize / Deserialize ───────────────────────
function serializeObject(root: THREE.Object3D): SerializedObject {
  const kind: string = root.userData?._kind || "unknown";
  const base: SerializedObject = {
    kind,
    name: root.name || kind,
    position: root.position.toArray() as Vec3Tuple,
    rotation: [root.rotation.x, root.rotation.y, root.rotation.z],
    scale: root.scale.toArray() as Vec3Tuple,
    visible: root.visible,
    locked: !!root.userData.locked,
    material: getMaterialSnapshot(firstPhysicalMaterial(root)),
  };
  if (kind === "drawmesh") base.draw = root.userData._draw || null;
  if (kind === "glb")
    base.note = "GLB objects can't be reloaded without the file; this is a placeholder.";
  return base;
}

function deserializeObject(data: Partial<SerializedObject>): THREE.Mesh | null {
  const kind = data.kind;
  let obj: THREE.Mesh | null = null;

  if (kind === "sphere")
    obj = new THREE.Mesh(new THREE.SphereGeometry(0.55, 96, 96), matRobotClean());
  if (kind === "plane") obj = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), matRobotClean());
  if (kind === "box") obj = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), matRobotClean());
  if (kind === "torus")
    obj = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.18, 64, 160), matRobotClean());
  if (kind === "capsule")
    obj = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.9, 16, 64), matRobotClean());

  if (kind === "drawmesh") {
    const d = data.draw;
    if (!d || !Array.isArray(d.points) || d.points.length < 3) return null;

    // apply draw state temporarily
    const prev = { ...draw };
    draw.points = d.points.map((p) => ({ x: p.x, y: p.y }));
    draw.closed = d.closed ?? true;
    draw.smoothEnabled = d.smoothEnabled ?? true;
    draw.smoothTension = d.smoothTension ?? 0.2;
    draw.smoothSamples = d.smoothSamples ?? 140;
    draw.depth = d.depth ?? 0.35;
    draw.bevel = d.bevel ?? 0.06;
    draw.bevelSegments = d.bevelSegments ?? 3;
    draw.steps = d.steps ?? 1;

    const pts = draw.smoothEnabled ? getSmoothedOverlayPoints() : draw.points.slice();
    obj = makeExtrudeMeshFromOverlayPoints(pts);
    obj.userData._kind = "drawmesh";
    obj.userData._draw = d;

    // restore draw UI state
    Object.assign(draw, prev);
  }

  if (!obj) return null;

  obj.name = data.name || kind || "Object";
  obj.position.fromArray(data.position || [0, 0, 0]);
  if (data.rotation) obj.rotation.set(data.rotation[0], data.rotation[1], data.rotation[2]);
  obj.scale.fromArray(data.scale || [1, 1, 1]);

  obj.userData._rootSelectable = true;
  obj.userData.visible = data.visible !== false;
  obj.userData.locked = !!data.locked;
  obj.userData._kind = kind;

  obj.castShadow = true;
  obj.receiveShadow = false;

  if (data.material) applyMaterialSnapshot(obj, data.material);

  return obj;
}

export function serializeScene() {
  const roots = getSelectableRoots();
  return {
    version: 2,
    time: Date.now(),
    render: {
      bg: bgColorEl.value,
      dof: { ...dof },
      lights: {
        key: key.intensity,
        fill: fill.intensity,
        rim: rim.intensity,
        amb: amb.intensity,
        shadowDarkness: shadowCatcherMat.opacity,
        keyPos: key.position.toArray(),
        fillPos: fill.position.toArray(),
        rimPos: rim.position.toArray(),
      },
    },
    objects: roots.map(serializeObject),
    camera: {
      pos: camera.position.toArray(),
      target: orbit.target.toArray(),
    },
  };
}

export function applySceneData(data: Partial<SceneData> | null | undefined) {
  if (!data || !Array.isArray(data.objects)) return;
  clearSelectableObjects();

  // render
  if (data.render?.bg) {
    bgColorEl.value = data.render.bg;
    scene.background = new THREE.Color(bgColorEl.value);
    backPlate.material.color.set(bgColorEl.value);
  }

  if (data.render?.dof) {
    dof.focus = data.render.dof.focus ?? dof.focus;
    dof.aperture = data.render.dof.aperture ?? dof.aperture;
    dof.maxblur = data.render.dof.maxblur ?? dof.maxblur;
    bokehPass.materialBokeh.uniforms.focus.value = dof.focus;
    bokehPass.materialBokeh.uniforms.aperture.value = dof.aperture;
    bokehPass.materialBokeh.uniforms.maxblur.value = dof.maxblur;
  }

  if (data.render?.lights) {
    key.intensity = data.render.lights.key ?? key.intensity;
    fill.intensity = data.render.lights.fill ?? fill.intensity;
    rim.intensity = data.render.lights.rim ?? rim.intensity;
    amb.intensity = data.render.lights.amb ?? amb.intensity;
    shadowCatcherMat.opacity = data.render.lights.shadowDarkness ?? shadowCatcherMat.opacity;
    if (data.render.lights.keyPos) key.position.fromArray(data.render.lights.keyPos);
    if (data.render.lights.fillPos) fill.position.fromArray(data.render.lights.fillPos);
    if (data.render.lights.rimPos) rim.position.fromArray(data.render.lights.rimPos);
  }

  // objects
  const created: THREE.Object3D[] = [];
  for (const od of data.objects) {
    if (od.kind === "glb") continue; // can't reload without file
    const obj = deserializeObject(od);
    if (obj) {
      scene.add(obj);
      created.push(obj);
    }
  }

  // camera
  if (data.camera?.pos) camera.position.fromArray(data.camera.pos);
  if (data.camera?.target) orbit.target.fromArray(data.camera.target);
  camera.updateProjectionMatrix();

  refreshLayers();
  _refreshAllUI();

  if (created.length) setSelected(created[created.length - 1]);
}

// ── Thumbnail ─────────────────────────────────────
function makeThumbnailDataURL() {
  const w = canvas.width;
  const h = canvas.height;
  const tw = 240;
  const th = Math.round(tw * (h / w));
  const tmp = document.createElement("canvas");
  tmp.width = tw;
  tmp.height = th;
  context2d(tmp).drawImage(canvas, 0, 0, tw, th);
  return tmp.toDataURL("image/jpeg", 0.85);
}

// ── Preset CRUD ───────────────────────────────────
export function renderPresetList() {
  const presets = loadPresets();
  presetListEl.innerHTML = "";
  if (!presets.length) {
    presetListEl.innerHTML = `<div class="hint">No presets guardados.</div>`;
    return;
  }

  presets.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  for (const p of presets) {
    const row = document.createElement("div");
    row.className = "preset";

    const thumb = document.createElement("div");
    thumb.className = "thumb";
    if (p.thumb) {
      const img = document.createElement("img");
      img.src = p.thumb;
      thumb.appendChild(img);
    } else {
      thumb.textContent = "no thumb";
    }

    const meta = document.createElement("div");
    meta.className = "pmeta";

    const name = document.createElement("div");
    name.className = "pname";
    name.textContent = p.name || "Preset";

    const actions = document.createElement("div");
    actions.className = "pactions";

    const btnLoad = document.createElement("button");
    btnLoad.className = "btn primary";
    btnLoad.textContent = "Load";
    btnLoad.onclick = () => applySceneData(p.data);

    const btnRename = document.createElement("button");
    btnRename.className = "btn";
    btnRename.textContent = "Rename";
    btnRename.onclick = () => {
      const nn = prompt("Nuevo nombre:", p.name || "");
      if (!nn) return;
      const list = loadPresets();
      const idx = list.findIndex((x) => x.id === p.id);
      if (idx >= 0) {
        list[idx].name = nn;
        list[idx].updatedAt = Date.now();
        savePresets(list);
        renderPresetList();
      }
    };

    const btnDelete = document.createElement("button");
    btnDelete.className = "btn";
    btnDelete.textContent = "Delete";
    btnDelete.onclick = () => {
      if (!confirm("Borrar preset?")) return;
      const list = loadPresets().filter((x) => x.id !== p.id);
      savePresets(list);
      renderPresetList();
    };

    actions.append(btnLoad, btnRename, btnDelete);
    meta.append(name, actions);
    row.append(thumb, meta);
    presetListEl.appendChild(row);
  }
}

export function savePreset() {
  const name = prompt("Nombre del preset:", "Studio Preset");
  if (!name) return;

  const data = serializeScene();
  const thumb = makeThumbnailDataURL();

  const list = loadPresets();
  list.push({
    id: nanoid(),
    name,
    thumb,
    data,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  });
  savePresets(list);
  renderPresetList();
}

export function exportPresetJSON() {
  const data = serializeScene();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "eter-preset.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function importPresetJSON(file: File) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result as string) as SceneData;
      const list = loadPresets();
      list.push({
        id: nanoid(),
        name: "Imported " + new Date().toLocaleString(),
        thumb: makeThumbnailDataURL(),
        data,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      savePresets(list);
      renderPresetList();
      applySceneData(data);
    } catch (e) {
      console.error(e);
      alert("JSON inválido.");
    }
  };
  reader.readAsText(file);
}

export function clearAllPresets() {
  if (!confirm("Borrar TODOS los presets guardados?")) return;
  localStorage.removeItem(PRESET_KEY);
  renderPresetList();
}
