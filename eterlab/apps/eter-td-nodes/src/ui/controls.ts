// ── Controles UI, teclado y presets ──

import { camera, orbit, transform } from "../core/scene";
import { appState, togglePaused } from "../state/app";
import { settings, nodeDefs, nodeState, nodePos } from "../state/settings";
import {
  btnAddSphere,
  btnAddTorus,
  btnAddParticles,
  btnAddSmoke,
  btnDelete,
  btnClear,
  btnFrame,
  btnPause,
  btnSavePreset,
  btnLoadPreset,
  matColorEl,
  emColorEl,
  bgAEl,
  bgBEl,
  globalModeEl,
} from "./dom";
import {
  addSphere,
  addTorus,
  addParticles,
  deleteSelected,
  clearAll,
  frameSelected,
  refreshLayers,
  objects,
} from "../core/objects";
import { refreshMaterialUI, bindMaterialInputs } from "./material";
import { refreshRenderUI, refreshBGUI } from "./sliders";
import { resize, applyGlobalMode, setMouseEnabled, getMouseEnabled } from "../core/post";

function updatePauseButton(): void {
  btnPause.textContent = appState.paused ? "Play" : "Pause";
}

export function bindControls(): void {
  btnAddSphere.onclick = () => addSphere(matColorEl.value, emColorEl.value);
  btnAddTorus.onclick = () => addTorus(matColorEl.value, emColorEl.value);
  btnAddParticles.onclick = () => addParticles("particles");
  btnAddSmoke.onclick = () => addParticles("smoke");
  btnDelete.onclick = deleteSelected;
  btnClear.onclick = clearAll;
  btnFrame.onclick = frameSelected;
  btnPause.onclick = () => {
    togglePaused();
    updatePauseButton();
  };

  window.addEventListener("keydown", (e) => {
    if (e.key === "w" || e.key === "W") transform.setMode("translate");
    if (e.key === "e" || e.key === "E") transform.setMode("rotate");
    if (e.key === "r" || e.key === "R") transform.setMode("scale");
    if (e.key === "Delete") deleteSelected();
    if (e.key === " ") {
      e.preventDefault();
      togglePaused();
      updatePauseButton();
    }
  });

  bindMaterialInputs();

  btnSavePreset.onclick = () => savePreset();
  btnLoadPreset.onclick = () => loadPreset();
}

function serialize() {
  return {
    version: 1,
    meta: { name: "ETER_BG_PRESET", ts: Date.now() },
    camera: {
      pos: camera.position.toArray(),
      target: orbit.target.toArray(),
      fov: camera.fov,
    },
    render: { quality: settings.renderQuality },
    bg: {
      A: bgAEl.value,
      B: bgBEl.value,
      ...settings.bg,
    },
    nodes: {
      globalMode: globalModeEl.value,
      mouseEnabled: getMouseEnabled(),
      defs: nodeDefs.map((d) => ({ id: d.id, scope: d.scope, enabled: d.enabled })),
      state: JSON.parse(JSON.stringify(nodeState)),
      pos: JSON.parse(JSON.stringify(nodePos)),
    },
    objects: objects.map((o) => ({
      type: (o as any).isPoints
        ? (o.name || "").startsWith("smoke")
          ? "smoke"
          : "particles"
        : (o.name || "").startsWith("torus")
          ? "torus"
          : "sphere",
      name: o.name,
      transform: {
        pos: o.position.toArray(),
        rot: [o.rotation.x, o.rotation.y, o.rotation.z],
        scale: o.scale.toArray(),
      },
      material: (o as any).material?.isMeshPhysicalMaterial
        ? {
            color: "#" + (o as any).material.color.getHexString(),
            emissive: "#" + (o as any).material.emissive.getHexString(),
            metalness: (o as any).material.metalness,
            roughness: (o as any).material.roughness,
            transmission: (o as any).material.transmission ?? 0,
            thickness: (o as any).material.thickness ?? 0,
            ior: (o as any).material.ior ?? 1.45,
            envMapIntensity: (o as any).material.envMapIntensity ?? 1.2,
            clearcoat: (o as any).material.clearcoat ?? 0,
            clearcoatRoughness: (o as any).material.clearcoatRoughness ?? 0.1,
          }
        : null,
    })),
  };
}

function deserialize(p: any): void {
  if (!p) return;

  if (p.camera) {
    camera.position.fromArray(p.camera.pos || [0, 0.6, 4]);
    orbit.target.fromArray(p.camera.target || [0, 0, 0]);
    camera.fov = p.camera.fov || 50;
    camera.updateProjectionMatrix();
  }

  if (p.render?.quality) settings.renderQuality = p.render.quality;

  if (p.bg) {
    bgAEl.value = p.bg.A || bgAEl.value;
    bgBEl.value = p.bg.B || bgBEl.value;
    settings.bg.mix = p.bg.mix ?? settings.bg.mix;
    settings.bg.vignette = p.bg.vignette ?? settings.bg.vignette;
    settings.bg.noise = p.bg.noise ?? settings.bg.noise;
    settings.bg.noiseScale = p.bg.noiseScale ?? settings.bg.noiseScale;
    settings.bg.flow = p.bg.flow ?? settings.bg.flow;
  }

  if (p.nodes) {
    globalModeEl.value = p.nodes.globalMode || globalModeEl.value;
    setMouseEnabled(!!p.nodes.mouseEnabled);

    if (Array.isArray(p.nodes.defs)) {
      for (const d of p.nodes.defs) {
        const def = nodeDefs.find((x) => x.id === d.id);
        if (def) {
          def.scope = d.scope || def.scope;
          def.enabled = d.enabled !== undefined ? d.enabled : def.enabled;
        }
      }
    }
    if (p.nodes.state) {
      for (const k of Object.keys(nodeState)) {
        if (p.nodes.state[k]) Object.assign((nodeState as any)[k], p.nodes.state[k]);
      }
    }
    if (p.nodes.pos) {
      for (const k of Object.keys(nodePos)) {
        if (p.nodes.pos[k]) nodePos[k] = p.nodes.pos[k];
      }
    }
    applyGlobalMode();
  }

  clearAll();
  if (Array.isArray(p.objects)) {
    for (const o of p.objects) {
      if (o.type === "sphere") addSphere(matColorEl.value, emColorEl.value);
      else if (o.type === "torus") addTorus(matColorEl.value, emColorEl.value);
      else if (o.type === "particles") addParticles("particles");
      else if (o.type === "smoke") addParticles("smoke");

      const last = objects[objects.length - 1];
      if (!last) continue;
      last.name = o.name || last.name;
      if (o.transform) {
        last.position.fromArray(o.transform.pos || [0, 0, 0]);
        const r = o.transform.rot || [0, 0, 0];
        last.rotation.set(r[0], r[1], r[2]);
        last.scale.fromArray(o.transform.scale || [1, 1, 1]);
      }
      if (o.material && (last as any).material?.isMeshPhysicalMaterial) {
        (last as any).material.color.set(o.material.color || "#ffffff");
        (last as any).material.emissive.set(o.material.emissive || "#000000");
        (last as any).material.metalness = o.material.metalness ?? (last as any).material.metalness;
        (last as any).material.roughness = o.material.roughness ?? (last as any).material.roughness;
        (last as any).material.transmission =
          o.material.transmission ?? (last as any).material.transmission;
        (last as any).material.thickness = o.material.thickness ?? (last as any).material.thickness;
        (last as any).material.ior = o.material.ior ?? (last as any).material.ior;
        (last as any).material.envMapIntensity =
          o.material.envMapIntensity ?? (last as any).material.envMapIntensity;
        (last as any).material.clearcoat = o.material.clearcoat ?? (last as any).material.clearcoat;
        (last as any).material.clearcoatRoughness =
          o.material.clearcoatRoughness ?? (last as any).material.clearcoatRoughness;
        (last as any).material.needsUpdate = true;
      }
    }
  }

  refreshRenderUI();
  refreshBGUI();
  refreshLayers();
  refreshMaterialUI();
  resize();
}

function savePreset(): void {
  const p = serialize();
  const key = "eter_bg_preset";
  localStorage.setItem(key, JSON.stringify(p));
  alert("Preset guardado en localStorage (eter_bg_preset).");
}

function loadPreset(): void {
  const key = "eter_bg_preset";
  const raw = localStorage.getItem(key);
  if (!raw) {
    alert("No hay preset guardado.");
    return;
  }
  try {
    const p = JSON.parse(raw);
    deserialize(p);
    alert("Preset cargado.");
  } catch (e) {
    console.error(e);
    alert("No se pudo cargar preset (JSON invalido).");
  }
}
