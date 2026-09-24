// @ts-nocheck — TODO: remove (needs Three.js type guards)
// eter-2design — EXIF orientation, image decode, upload, placeholder
// -------------------------------------------------------------------

import { gl, MAX_RT } from "./renderer";
import { setStatus } from "../ui/dom";
import {
  texSrc,
  setTexParams,
  setRequestHistoryClear,
  setSrcDimensions,
  fitToMax,
  setLastUploadedNative,
  lockRenderToImage,
} from "./textures";
import { state, hasSavedState } from "../state/defaults";

// Resize callback — will be set by main.ts to avoid circular dep
let resizeFn: (() => void) | null = null;
export function setResizeCallback(fn: () => void) {
  resizeFn = fn;
}

// ---- EXIF orientation (JPEG) ----
export function exifOrientationFromJPEG(arrayBuffer: ArrayBuffer): number {
  try {
    const dv = new DataView(arrayBuffer);
    if (dv.byteLength < 4) return 1;
    if (dv.getUint16(0, false) !== 0xffd8) return 1;
    let offset = 2;
    while (offset + 4 <= dv.byteLength) {
      const marker = dv.getUint16(offset, false);
      offset += 2;
      if ((marker & 0xff00) !== 0xff00) return 1;
      if (marker === 0xffda || marker === 0xffd9) return 1;
      const size = dv.getUint16(offset, false);
      offset += 2;
      if (size < 2) return 1;
      if (marker === 0xffe1) {
        const exif0 = dv.getUint32(offset, false);
        const exif1 = dv.getUint16(offset + 4, false);
        if (exif0 !== 0x45786966 || exif1 !== 0x0000) return 1;
        const tiff = offset + 6;
        if (tiff + 8 > dv.byteLength) return 1;
        const endian = dv.getUint16(tiff, false);
        const le = endian === 0x4949;
        const magic = dv.getUint16(tiff + 2, le);
        if (magic !== 0x002a) return 1;
        const ifd0Off = dv.getUint32(tiff + 4, le);
        const ifd0 = tiff + ifd0Off;
        if (ifd0 + 2 > dv.byteLength) return 1;
        const count = dv.getUint16(ifd0, le);
        for (let i = 0; i < count; i++) {
          const ent = ifd0 + 2 + i * 12;
          if (ent + 12 > dv.byteLength) break;
          const tag = dv.getUint16(ent, le);
          if (tag === 0x0112) {
            const type = dv.getUint16(ent + 2, le);
            const num = dv.getUint32(ent + 4, le);
            if (type === 3 && num === 1) {
              const val = dv.getUint16(ent + 8, le);
              return val || 1;
            }
            return dv.getUint32(ent + 8, le) || 1;
          }
        }
        return 1;
      }
      offset += size - 2;
    }
  } catch (_e) {}
  return 1;
}

// ---- Decode file → ImageBitmap / HTMLImageElement ----
export async function bitmapFromFile(file: File) {
  let bmp: any;
  const url = URL.createObjectURL(file);
  try {
    bmp = await new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = (e) => reject(e);
      img.src = url;
    });
    if (bmp.decode) {
      try {
        await bmp.decode();
      } catch (_e) {}
    }
  } finally {
    URL.revokeObjectURL(url);
  }
  const nativeW = bmp.width || bmp.naturalWidth || 1;
  const nativeH = bmp.height || bmp.naturalHeight || 1;
  setLastUploadedNative(nativeW, nativeH);

  if (nativeW > MAX_RT || nativeH > MAX_RT) {
    const fit = fitToMax(nativeW, nativeH, MAX_RT);
    const c = document.createElement("canvas");
    c.width = fit.w;
    c.height = fit.h;
    const ctx = c.getContext("2d", { alpha: true })!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bmp, 0, 0, fit.w, fit.h);
    if (bmp.close)
      try {
        bmp.close();
      } catch (_e) {}
    if (window.createImageBitmap) {
      try {
        bmp = await createImageBitmap(c);
      } catch (_e) {
        bmp = c;
      }
    } else {
      bmp = c;
    }
    setStatus(`⚠️ Image limited to ${fit.w}×${fit.h} (GPU max ${MAX_RT}px)`);
  } else {
    setStatus(`✅ Image ${nativeW}×${nativeH} loaded`);
  }

  return bmp;
}

// ---- Upload decoded source to texSrc ----
export function uploadImageToTexture(source: any) {
  const w = source.width || source.naturalWidth || source.videoWidth || 1;
  const h = source.height || source.naturalHeight || source.videoHeight || 1;
  setSrcDimensions(Math.max(1, w), Math.max(1, h));

  gl.bindTexture(gl.TEXTURE_2D, texSrc);
  setTexParams();
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.bindTexture(gl.TEXTURE_2D, null);

  setRequestHistoryClear(true);

  if (lockRenderToImage && resizeFn) {
    resizeFn();
  }
}

// ---- Branded placeholder texture ----
export function makePlaceholderTexture(w = 1400, h = 900) {
  const off = document.createElement("canvas");
  off.width = w;
  off.height = h;
  const cx = off.getContext("2d")!;

  // Background
  const g = cx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, "#07070a");
  g.addColorStop(1, "#0d0d13");
  cx.fillStyle = g;
  cx.fillRect(0, 0, w, h);

  // Subtle grid
  cx.save();
  cx.globalAlpha = 0.1;
  cx.strokeStyle = "#ffffff";
  cx.lineWidth = 1;
  const step = 44;
  for (let x = 0; x <= w; x += step) {
    cx.beginPath();
    cx.moveTo(x + 0.5, 0);
    cx.lineTo(x + 0.5, h);
    cx.stroke();
  }
  for (let y = 0; y <= h; y += step) {
    cx.beginPath();
    cx.moveTo(0, y + 0.5);
    cx.lineTo(w, y + 0.5);
    cx.stroke();
  }
  cx.restore();

  // Drop zone frame
  const pad = 90;
  cx.save();
  cx.globalAlpha = 0.9;
  cx.strokeStyle = "rgba(255,255,255,0.22)";
  cx.setLineDash([10, 10]);
  cx.lineWidth = 2;
  cx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
  cx.restore();

  // Accent line
  cx.save();
  cx.globalAlpha = 0.9;
  const ag = cx.createLinearGradient(pad, pad, w - pad, pad);
  ag.addColorStop(0, "rgba(124,120,255,0.0)");
  ag.addColorStop(0.25, "rgba(124,120,255,0.85)");
  ag.addColorStop(0.75, "rgba(124,120,255,0.85)");
  ag.addColorStop(1, "rgba(124,120,255,0.0)");
  cx.strokeStyle = ag;
  cx.lineWidth = 3;
  cx.beginPath();
  cx.moveTo(pad, pad + 26);
  cx.lineTo(w - pad, pad + 26);
  cx.stroke();
  cx.restore();

  // Title
  cx.fillStyle = "rgba(233,233,239,0.95)";
  cx.font = "900 86px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";
  cx.fillText("ETER-2DESIGN", pad + 20, pad + 150);

  // Subtitle
  cx.fillStyle = "rgba(233,233,239,0.78)";
  cx.font = "600 30px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";
  cx.fillText("Agregá una imagen — pegala (Ctrl+V) o arrastrala", pad + 20, pad + 205);

  // Micro instructions
  cx.fillStyle = "rgba(233,233,239,0.60)";
  cx.font = "500 22px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";
  cx.fillText(
    "TIP: Ctrl+Click = pines · Space = pausa · Export PNG = salida",
    pad + 20,
    h - pad - 40,
  );

  // Decorative curves
  cx.save();
  cx.globalAlpha = 0.18;
  cx.strokeStyle = "#e9e9ef";
  cx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    const y = (i / 14) * h;
    cx.globalAlpha = 0.06 + (i % 4) * 0.03;
    cx.beginPath();
    cx.moveTo(0, y);
    cx.bezierCurveTo(w * 0.25, y + 24, w * 0.55, y - 50, w, y + 12);
    cx.stroke();
  }
  cx.restore();

  uploadImageToTexture(off);
}

/**
 * Initialize placeholder and optional default glass lens values.
 */
export function initPlaceholder() {
  makePlaceholderTexture();
  if (!hasSavedState) {
    state.toggles.glassLens = 0;
    state.params.lens_amount = 0.85;
    state.params.lens_power = 0.55;
    state.params.lens_thick = 0.65;
    state.params.lens_disp = 0.35;
    setRequestHistoryClear(true);
  }
}
