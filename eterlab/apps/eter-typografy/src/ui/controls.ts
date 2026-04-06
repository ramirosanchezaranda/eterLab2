// ── Controles y eventos ──

import * as THREE from "three";
import { MarchingCubes } from "three/addons/objects/MarchingCubes.js";

import {
  btnAddMetaballs,
  btnNewMeta,
  btnAddGlassCard,
  btnAddText,
  btnDelete,
  btnFrame,
  btnPlayPause,
  btnPng,
  btnRec,
  btnStop,
  matGlass,
  matIridescent,
  matChrome,
  matColorEl,
  emColorEl,
  textValueEl,
  textColorEl,
  bgColorEl,
  accentColorEl,
  canvas,
} from "./dom";
import { appState } from "../state/app";
import { transform } from "../core/scene";
import { addMetaballs, reseedMetaballs } from "../core/metaballs";
import {
  addGlassCard,
  addText,
  deleteSelected,
  frameSelected,
  applyMaterialPreset,
  getSelected,
  setupGlbImport,
} from "../core/objects";
import { makeGlass, makeIridescent, makeChrome } from "../core/materials";
import { refreshMaterialUI, refreshPostUI, applyBG } from "./panels";
import { bloomPass, caPass } from "../core/post";

let mediaRecorder: MediaRecorder | null = null;
let chunks: Blob[] = [];

function firstPhysicalMaterial(obj: THREE.Object3D | null): THREE.MeshPhysicalMaterial | null {
  if (!obj) return null;
  if (obj instanceof MarchingCubes && (obj as any).material?.isMeshPhysicalMaterial)
    return (obj as any).material;
  let found: THREE.MeshPhysicalMaterial | null = null;
  (obj as any).traverse?.((n: any) => {
    if (found) return;
    if (n.isMesh) {
      const m = Array.isArray(n.material) ? n.material[0] : n.material;
      if (m && m.isMeshPhysicalMaterial) found = m;
    }
  });
  return found;
}

function togglePause(): void {
  appState.paused = !appState.paused;
  btnPlayPause.textContent = appState.paused ? "Play" : "Pause";
}

function startRecording(): void {
  const stream = canvas.captureStream(60);
  let mime = "video/webm;codecs=vp9";
  if (!MediaRecorder.isTypeSupported(mime)) mime = "video/webm;codecs=vp8";
  mediaRecorder = new MediaRecorder(stream, { mimeType: mime });
  chunks = [];
  mediaRecorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };
  mediaRecorder.onstop = () => {
    const blob = new Blob(chunks, { type: "video/webm" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "eter-liquid.webm";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  mediaRecorder.start();
}

export function bindControls(): void {
  btnAddMetaballs.onclick = addMetaballs;
  btnNewMeta.onclick = () => reseedMetaballs(getSelected());
  btnAddGlassCard.onclick = addGlassCard;
  btnAddText.onclick = addText;
  btnDelete.onclick = deleteSelected;
  btnFrame.onclick = frameSelected;
  btnPlayPause.onclick = togglePause;

  matGlass.onclick = () => applyMaterialPreset(makeGlass);
  matIridescent.onclick = () => applyMaterialPreset(makeIridescent);
  matChrome.onclick = () => applyMaterialPreset(makeChrome);

  bgColorEl.oninput = applyBG;
  accentColorEl.oninput = applyBG;

  matColorEl.oninput = () => {
    const m = firstPhysicalMaterial(getSelected());
    if (!m) return;
    m.color.set(matColorEl.value);
    m.needsUpdate = true;
  };
  emColorEl.oninput = () => {
    const m = firstPhysicalMaterial(getSelected());
    if (!m || !m.emissive) return;
    m.emissive.set(emColorEl.value);
    m.needsUpdate = true;
  };

  textValueEl.oninput = () => {
    const sel: any = getSelected();
    if (sel?.userData?._isTextSprite) {
      sel.userData._textState.text = textValueEl.value;
      sel.userData._redraw();
    }
  };
  textColorEl.oninput = () => {
    const sel: any = getSelected();
    if (sel?.userData?._isTextSprite) {
      sel.userData._textState.color = textColorEl.value;
      sel.userData._redraw();
    }
  };

  btnPng.onclick = () => {
    const a = document.createElement("a");
    a.download = "eter-liquid.png";
    a.href = canvas.toDataURL("image/png");
    a.click();
  };

  btnRec.onclick = () => {
    startRecording();
    btnRec.disabled = true;
    btnStop.disabled = false;
  };
  btnStop.onclick = () => {
    if (mediaRecorder && mediaRecorder.state !== "inactive") mediaRecorder.stop();
    btnRec.disabled = false;
    btnStop.disabled = true;
  };

  // Shift+drag: tweak material or post
  let tweaking = false,
    lastX = 0,
    lastY = 0;
  canvas.addEventListener("pointerdown", (e) => {
    if (!e.shiftKey) return;
    tweaking = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointerup", (e) => {
    tweaking = false;
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {}
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!tweaking) return;
    const dx = (e.clientX - lastX) / 260;
    const dy = (e.clientY - lastY) / 260;
    lastX = e.clientX;
    lastY = e.clientY;

    const m = firstPhysicalMaterial(getSelected());
    if (m) {
      m.roughness = THREE.MathUtils.clamp((m.roughness ?? 0.3) + dx, 0, 1);
      m.transmission = THREE.MathUtils.clamp((m.transmission ?? 0) - dy, 0, 1);
      m.needsUpdate = true;
      refreshMaterialUI();
    } else {
      bloomPass.strength = THREE.MathUtils.clamp(bloomPass.strength + dx, 0, 2.5);
      caPass.uniforms.uAmount.value = THREE.MathUtils.clamp(
        caPass.uniforms.uAmount.value - dy * 0.002,
        0,
        0.01,
      );
      refreshPostUI();
    }
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "w" || e.key === "W") transform.setMode("translate");
    if (e.key === "e" || e.key === "E") transform.setMode("rotate");
    if (e.key === "r" || e.key === "R") transform.setMode("scale");
    if (e.key === "Delete") deleteSelected();
    if (e.key === " ") {
      e.preventDefault();
      togglePause();
    }
  });

  setupGlbImport();
}
