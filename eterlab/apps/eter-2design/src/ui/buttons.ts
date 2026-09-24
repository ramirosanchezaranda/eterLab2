// @ts-nocheck — TODO: remove (needs Three.js type guards)
// eter-2design — Button handlers, recording, export, image input, pins, device
// ------------------------------------------------------------------------------

import { state, defaults, saveState } from "../state/defaults";
import { applyPreset, type PresetName } from "../state/presets";
import {
  canvas,
  btnUpload,
  btnPlay,
  btnRecord,
  btnReset,
  btnExport,
  btnStart,
  fileEl,
  btnViewRaw,
  btnViewEditorial,
  chkAutoQuality,
  deviceBadge,
  btnPinsClear,
  setStatus,
  presetSubtle,
  presetEditorial,
  presetAnalog,
  presetLiquid,
  presetVanguard,
} from "./dom";
import { syncCheckboxes, ensureFormIds, renderSliders } from "./sliders";
import { uploadImageToTexture } from "../core/image";
import { setRequestHistoryClear } from "../core/textures";
import { gl } from "../core/renderer";

// ---- Resize cache (shared) ----
export let lastW = 0;
export let lastH = 0;
export function resetResizeCache() {
  lastW = 0;
  lastH = 0;
}

// ---- Preset helper with UI callbacks ----
function doApplyPreset(name: PresetName) {
  applyPreset(name, {
    syncCheckboxes,
    ensureFormIds,
    renderSliders,
    requestHistoryClear: () => setRequestHistoryClear(true),
  });
}

// ---- Reset all ----
function resetAll() {
  state.paused = false;
  state.toggles = JSON.parse(JSON.stringify(defaults.toggles));
  state.params = JSON.parse(JSON.stringify(defaults.params));
  saveState();
  syncCheckboxes();
  ensureFormIds();
  renderSliders();
  setRequestHistoryClear(true);
  if (btnPlay) btnPlay.textContent = "⏸ Pause";
  lastW = lastH = 0; // force resize
}

// ---- Recording (MediaRecorder) ----
let recorder: MediaRecorder | null = null;
let recordChunks: Blob[] = [];
let recording = false;

function pickRecordMime(): string {
  const prefs = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
  for (const m of prefs) {
    if (window.MediaRecorder && MediaRecorder.isTypeSupported(m)) return m;
  }
  return "";
}

function startRecording() {
  if (!canvas || !canvas.captureStream || !window.MediaRecorder) {
    setStatus("Export Video: no disponible en este navegador.");
    return;
  }
  const stream = canvas.captureStream(30);
  const mimeType = pickRecordMime();
  try {
    recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
  } catch (e) {
    setStatus("Export Video: error al iniciar recorder.");
    return;
  }

  recordChunks = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) recordChunks.push(ev.data);
  };
  recorder.onstop = () => {
    const blob = new Blob(recordChunks, { type: recorder!.mimeType || "video/webm" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const ts = new Date().toISOString().replace(/[:.]/g, "-");
    a.href = url;
    a.download = `eter-2design-${ts}.webm`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setStatus("Video exportado.");
  };

  recorder.start();
  recording = true;
  if (btnRecord) btnRecord.textContent = "⏹ Stop Video";
  setStatus("Grabando video...");
}

function stopRecording() {
  if (recorder && recording) recorder.stop();
  recording = false;
  if (btnRecord) btnRecord.textContent = "Export Video";
}

// ---- PNG export ----
async function exportPNG() {
  try {
    await new Promise((r) => requestAnimationFrame(() => r(undefined)));
    if (canvas.toBlob) {
      const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, "image/png"));
      if (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.download = "eter-2design-export.png";
        a.href = url;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setStatus("⬇ Exported PNG");
        return;
      }
    }
    const a = document.createElement("a");
    a.download = "eter-2design-export.png";
    a.href = canvas.toDataURL("image/png");
    a.click();
    setStatus("⬇ Exported PNG (fallback)");
  } catch (err) {
    console.warn("Export failed:", err);
    setStatus("⚠️ Export failed (see console)");
  }
}

// ---- Image input pipeline ----
const openFilePicker = () => {
  try {
    if (fileEl) fileEl.value = "";
  } catch (_e) {}
  try {
    fileEl?.click();
  } catch (_e) {}
};

async function loadImageFromBlob(blob: Blob | File, label?: string) {
  if (!blob) return;
  try {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      try {
        uploadImageToTexture(img);
        setRequestHistoryClear(true);
        const w = img.naturalWidth || img.width || 1;
        const h = img.naturalHeight || img.height || 1;
        setStatus(`✅ Imagen ${label || "cargada"} · ${w}×${h} (as-is)`);
        canvas.focus();
      } catch (err) {
        console.warn("uploadImageToTexture failed:", err);
        setStatus("⚠️ No pude subir la imagen a GPU (ver consola).");
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = (err) => {
      console.warn("Image decode failed:", err);
      try {
        URL.revokeObjectURL(url);
      } catch (_e) {}
      setStatus("⚠️ No pude decodificar la imagen.");
    };
    img.src = url;
    if (img.decode) {
      img.decode().catch(() => {});
    }
  } catch (err) {
    console.warn("loadImageFromBlob failed:", err);
    setStatus("⚠️ Carga de imagen falló (ver consola).");
  }
}

async function pasteImageFromClipboard(e: ClipboardEvent) {
  try {
    const items = e.clipboardData && e.clipboardData.items ? Array.from(e.clipboardData.items) : [];
    const imgItem = items.find((it) => it.type && it.type.startsWith("image/"));
    if (imgItem) {
      e.preventDefault();
      const file = imgItem.getAsFile();
      if (file) await loadImageFromBlob(file, "pegada");
      return;
    }
    if (navigator.clipboard && navigator.clipboard.read) {
      const clipItems = await navigator.clipboard.read().catch(() => null);
      if (!clipItems) return;
      for (const ci of clipItems) {
        const t = (ci.types || []).find((t: string) => t.startsWith("image/"));
        if (!t) continue;
        const blob = await ci.getType(t);
        e.preventDefault();
        await loadImageFromBlob(blob, "pegada");
        return;
      }
    }
  } catch (err) {
    console.warn("Paste image failed:", err);
  }
}

function handleDrop(e: DragEvent) {
  e.preventDefault();
  const dt = e.dataTransfer;
  const f = dt && dt.files && dt.files[0];
  if (!f) return;
  loadImageFromBlob(f, "arrastrada");
}

// ---- Device + GPU classification ----
function classifyDevice() {
  const ua = navigator.userAgent || "";
  const isMobile =
    /Android|iPhone|iPad|iPod/i.test(ua) || Math.min(screen.width, screen.height) < 760;
  const mem = (navigator as any).deviceMemory || 4;
  const cores = navigator.hardwareConcurrency || 4;
  let tier = "mid";
  if (isMobile) tier = "mobile";
  else if (mem >= 12 && cores >= 8) tier = "high";
  else if (mem <= 4 || cores <= 4) tier = "low";
  return { isMobile, mem, cores, tier };
}

function getGPUString(): string {
  try {
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    if (!ext) return "";
    const r = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || "";
    return String(r).slice(0, 60);
  } catch (e) {
    return "";
  }
}

function applyAutoQuality() {
  if (!state.autoQuality) return;
  if (dev.tier === "mobile") state.params.quality = 0.85;
  else if (dev.tier === "low") state.params.quality = 0.95;
  else if (dev.tier === "mid") state.params.quality = 1.1;
  else state.params.quality = 1.25;
  if (state.toggles.taa) state.params.quality = Math.max(0.85, state.params.quality - 0.1);
}

function setView(mode: "raw" | "editorial") {
  state.viewMode = mode;
  if (btnViewRaw) btnViewRaw.style.opacity = mode === "raw" ? "1" : "0.6";
  if (btnViewEditorial) btnViewEditorial.style.opacity = mode === "editorial" ? "1" : "0.6";
}

// ---- Pins helpers ----
function nearestPin(uv: number[], radius = 0.03): number {
  let best = -1;
  let bd = radius;
  for (let i = 0; i < state.pins.length; i++) {
    const p = state.pins[i];
    const dx = uv[0] - p.x,
      dy = uv[1] - p.y;
    const d = Math.hypot(dx, dy);
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  return best;
}

function getUVFromEvent(e: PointerEvent): [number, number] {
  const r = canvas.getBoundingClientRect();
  return [(e.clientX - r.left) / r.width, 1.0 - (e.clientY - r.top) / r.height];
}

// ---- Pause/play ----
function togglePause() {
  state.paused = !state.paused;
  if (btnPlay) btnPlay.textContent = state.paused ? "▶ Play" : "⏸ Pause";
}

// ---- Copy canvas to clipboard ----
async function copyCanvasToClipboard() {
  try {
    const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, "image/png"));
    if (blob && navigator.clipboard && navigator.clipboard.write) {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setStatus("📋 Canvas copiado al clipboard");
    }
  } catch (err) {
    console.warn("Copy to clipboard:", err);
  }
}

// ---- Device init (module-level) ----
const dev = classifyDevice();

// ---- Bind all buttons and interactions ----
export function bindButtons() {
  const gpuStr = getGPUString();
  const webgpuOK = !!navigator.gpu;
  if (deviceBadge)
    deviceBadge.textContent = `${dev.tier.toUpperCase()} · ${webgpuOK ? "WebGPU✓" : "WebGL2"}${gpuStr ? " · " + gpuStr : ""}`;
  if (chkAutoQuality) (chkAutoQuality as HTMLInputElement).checked = !!state.autoQuality;

  btnReset?.addEventListener("click", resetAll);
  btnStart?.addEventListener("click", () => doApplyPreset("editorial"));

  presetSubtle?.addEventListener("click", () => doApplyPreset("subtle"));
  presetEditorial?.addEventListener("click", () => doApplyPreset("editorial"));
  presetAnalog?.addEventListener("click", () => doApplyPreset("analog"));
  presetLiquid?.addEventListener("click", () => doApplyPreset("liquid"));
  presetVanguard?.addEventListener("click", () => doApplyPreset("vanguard"));

  if (btnRecord) {
    btnRecord.addEventListener("click", () => {
      if (recording) stopRecording();
      else startRecording();
    });
  }

  btnExport?.addEventListener("click", () => exportPNG());

  btnUpload?.addEventListener("click", (e) => {
    e.preventDefault();
    openFilePicker();
  });

  fileEl?.addEventListener("change", async () => {
    const f = fileEl!.files && fileEl!.files[0];
    if (!f) return;
    await loadImageFromBlob(f, "cargada");
  });

  document.addEventListener("paste", pasteImageFromClipboard as any, true);

  canvas.addEventListener("dragover", (e: DragEvent) => {
    e.preventDefault();
  });
  canvas.addEventListener("drop", handleDrop);
  window.addEventListener("dragover", (e: DragEvent) => {
    e.preventDefault();
  });
  window.addEventListener("drop", handleDrop);

  // Mouse
  canvas.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    state.mouse[0] = (e.clientX - r.left) / r.width;
    state.mouse[1] = 1.0 - (e.clientY - r.top) / r.height;
  });

  // Pins
  btnViewRaw?.addEventListener("click", () => setView("raw"));
  btnViewEditorial?.addEventListener("click", () => setView("editorial"));
  chkAutoQuality?.addEventListener("change", (e) => {
    state.autoQuality = !!(e.target as HTMLInputElement).checked;
    applyAutoQuality();
  });
  btnPinsClear?.addEventListener("click", () => {
    state.pins.length = 0;
  });

  canvas.addEventListener("pointerdown", (e) => {
    try {
      canvas.focus();
    } catch (_e) {}
    const uv = getUVFromEvent(e);
    if (e.shiftKey) {
      const idx = nearestPin(uv, 0.04);
      if (idx >= 0) state.pins.splice(idx, 1);
      return;
    }
    if (e.ctrlKey || e.metaKey) {
      state.pinPlacing = true;
      state.pinNew[0] = uv[0];
      state.pinNew[1] = uv[1];
      state.pinDrag = state.pins.length;
      state.pins.push({ x: uv[0], y: uv[1] });
      canvas.setPointerCapture(e.pointerId);
    } else {
      const idx = nearestPin(uv, 0.04);
      if (idx >= 0) {
        state.pinDrag = idx;
        canvas.setPointerCapture(e.pointerId);
      }
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    if (state.pinDrag >= 0) {
      const uv = getUVFromEvent(e);
      const p = state.pins[state.pinDrag];
      if (p) {
        p.x = uv[0];
        p.y = uv[1];
      }
    }
  });

  canvas.addEventListener("pointerup", (e) => {
    state.pinDrag = -1;
    state.pinPlacing = false;
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch (_) {}
  });

  btnPlay?.addEventListener("click", togglePause);

  window.addEventListener("keydown", (e) => {
    if (e.code === "Space") {
      e.preventDefault();
      togglePause();
    }
    if (e.key.toLowerCase() === "r") resetAll();
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c") {
      e.preventDefault();
      copyCanvasToClipboard();
    }
  });

  window.addEventListener("resize", () => {
    lastW = lastH = 0;
  });

  // Set initial view
  setView((state.viewMode as "raw" | "editorial") || "editorial");
  applyAutoQuality();
}
