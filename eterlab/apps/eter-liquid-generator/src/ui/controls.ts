// ── Controles: pointer events, keyboard, botones, colores, export ──

import { params, resetParamsToDefaults } from "../state/params";
import * as dom from "./dom";
import { hexToRgb01 } from "./helpers";
import { uniforms, refreshUniformsFromParams } from "../core/renderer";
import {
  pins,
  addPinAt,
  deletePin,
  clearPins,
  setSelectedPin,
  getSelectedPin,
  getNearestPinByScreen,
  screenToUv,
  refreshPinsList,
} from "../core/pins";
import { renderShapeSliders, renderPinSliders, renderRenderSliders } from "./sliders";
import { requestResize } from "../core/loop";

// ── Pointer pin editing ──
let dragPin = -1;

function setupPointerEvents(): void {
  dom.canvas.addEventListener("pointerdown", (e: PointerEvent) => {
    if (e.button !== 0) return;

    const near = getNearestPinByScreen(e.clientX, e.clientY, 16);

    if (e.ctrlKey) {
      e.preventDefault();
      dom.canvas.setPointerCapture(e.pointerId);

      if (near >= 0) {
        dragPin = near;
        setSelectedPin(near);
      } else {
        const { uvx, uvy } = screenToUv(e.clientX, e.clientY);
        addPinAt(uvx, uvy);
        dragPin = getSelectedPin();
      }
    } else {
      if (near >= 0) {
        setSelectedPin(near);
      } else {
        setSelectedPin(-1);
      }
    }
  });

  dom.canvas.addEventListener("pointermove", (e: PointerEvent) => {
    if (dragPin < 0) return;
    const { uvx, uvy } = screenToUv(e.clientX, e.clientY);
    const p = pins[dragPin];
    if (!p) return;
    p.x = uvx;
    p.y = uvy;
    refreshPinsList();
  });

  dom.canvas.addEventListener("pointerup", (e: PointerEvent) => {
    if (dragPin < 0) return;
    try {
      dom.canvas.releasePointerCapture(e.pointerId);
    } catch {
      /* ok */
    }
    dragPin = -1;
  });
}

// ── Keyboard ──
function setupKeyboard(): void {
  window.addEventListener("keydown", (e: KeyboardEvent) => {
    if (e.key === " ") {
      e.preventDefault();
      togglePause();
    }
    if (e.key === "Delete") {
      const sel = getSelectedPin();
      if (sel >= 0) deletePin(sel);
    }
  });
}

// ── Pause toggle ──
function togglePause(): void {
  params.paused = !params.paused;
  dom.btnPlayPause.textContent = params.paused ? "Play" : "Pause";
}

// ── Reset params ──
function resetParams(): void {
  resetParamsToDefaults();
  dom.shapeTypeEl.value = String(params.shapeType);
  refreshUniformsFromParams();
  renderShapeSliders();
  renderRenderSliders();
  renderPinSliders();
  refreshPinsList();
  requestResize();
}

// ── Recording (MediaRecorder) ──
let mediaRecorder: MediaRecorder | null = null;
let chunks: Blob[] = [];

function startRecording(): void {
  const stream = dom.canvas.captureStream(60);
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

// ── Setup buttons, color pickers, export ──
function setupButtons(): void {
  dom.btnNewSeed.onclick = () => {
    params.seed = Math.random() * 1000;
    uniforms.uSeed.value = params.seed;
  };

  dom.btnPlayPause.onclick = togglePause;
  dom.btnReset.onclick = resetParams;

  dom.btnAddPin.onclick = () => addPinAt(0, 0);
  dom.btnDeletePin.onclick = () => {
    const sel = getSelectedPin();
    if (sel >= 0) deletePin(sel);
  };
  dom.btnClearPins.onclick = clearPins;

  dom.shapeTypeEl.onchange = () => {
    params.shapeType = parseInt(dom.shapeTypeEl.value, 10);
    uniforms.uShapeType.value = params.shapeType;
  };

  // Color inputs
  dom.bgTopEl.oninput = () => uniforms.uBgTop.value.set(...hexToRgb01(dom.bgTopEl.value));
  dom.bgBottomEl.oninput = () => uniforms.uBgBottom.value.set(...hexToRgb01(dom.bgBottomEl.value));
  dom.glassTintEl.oninput = () => uniforms.uTint.value.set(...hexToRgb01(dom.glassTintEl.value));
  dom.lightColorEl.oninput = () =>
    uniforms.uLightColor.value.set(...hexToRgb01(dom.lightColorEl.value));

  // Export PNG
  dom.btnPng.onclick = () => {
    const a = document.createElement("a");
    a.download = "eter-liquid.png";
    a.href = dom.canvas.toDataURL("image/png");
    a.click();
  };

  // Recording
  dom.btnRec.onclick = () => {
    startRecording();
    dom.btnRec.disabled = true;
    dom.btnStop.disabled = false;
  };
  dom.btnStop.onclick = () => {
    if (mediaRecorder && mediaRecorder.state !== "inactive") mediaRecorder.stop();
    dom.btnRec.disabled = false;
    dom.btnStop.disabled = true;
  };
}

// ── Punto de entrada ──
export function setupControls(): void {
  setupPointerEvents();
  setupKeyboard();
  setupButtons();
}
