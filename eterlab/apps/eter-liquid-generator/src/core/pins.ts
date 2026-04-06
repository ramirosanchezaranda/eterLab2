// ── Sistema de pins: CRUD, mapping UV ↔ screen, overlay, push a uniforms ──

import type { Pin } from "../state/params";
import { params, MAX_PINS } from "../state/params";
import { canvas, overlay, pinsListEl, pinSelLabel, btnDeletePin } from "../ui/dom";
import { uniforms, uPins, uPinW, renderer } from "./renderer";

// ── Estado de pins ──
export const pins: Pin[] = [];
let _selectedPin = -1;

export function getSelectedPin(): number {
  return _selectedPin;
}

// Callback para notificar cambios de selección/pins al UI (ej. renderPinSliders)
let _onPinChange: (() => void) | null = null;
export function setOnPinChange(cb: () => void): void {
  _onPinChange = cb;
}

// ── Coordinate mapping ──
export function screenToUv(clientX: number, clientY: number) {
  const rect = canvas.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  const w = rect.width;
  const h = rect.height;
  const m = Math.min(w, h);
  const glX = x;
  const glY = h - y;
  const uvx = (glX * 2 - w) / m;
  const uvy = (glY * 2 - h) / m;
  return { uvx, uvy, w, h, m, rect, x, y };
}

export function uvToScreen(uvx: number, uvy: number) {
  const rect = canvas.getBoundingClientRect();
  const w = rect.width,
    h = rect.height;
  const m = Math.min(w, h);
  const glX = (uvx * m + w) * 0.5;
  const glY = (uvy * m + h) * 0.5;
  const x = glX;
  const y = h - glY;
  return { x, y, rect, w, h, m };
}

// ── Label ──
export function pinLabel(i: number): string {
  const p = pins[i];
  return `#${i + 1}  r:${p.r.toFixed(2)}  w:${p.w.toFixed(2)}`;
}

// ── CRUD ──
export function refreshPinsList(): void {
  pinsListEl.innerHTML = "";
  if (!pins.length) {
    pinsListEl.innerHTML = `<div class="hint">No pins. (Ctrl+drag para crear)</div>`;
    pinSelLabel.textContent = "—";
    btnDeletePin.disabled = true;
    return;
  }
  btnDeletePin.disabled = _selectedPin < 0;

  for (let i = 0; i < pins.length; i++) {
    const row = document.createElement("div");
    row.className = "pin" + (i === _selectedPin ? " selected" : "");
    row.title = "Click para seleccionar. Ctrl+drag para mover.";

    const label = document.createElement("div");
    label.className = "label";
    label.textContent = pinLabel(i);

    const del = document.createElement("button");
    del.className = "iconbtn";
    del.textContent = "×";
    del.title = "Borrar este pin";
    del.onclick = (ev) => {
      ev.stopPropagation();
      deletePin(i);
    };

    row.onclick = () => setSelectedPin(i);
    row.appendChild(label);
    row.appendChild(del);
    pinsListEl.appendChild(row);
  }
  pinSelLabel.textContent = _selectedPin >= 0 ? pinLabel(_selectedPin) : "—";
}

export function setSelectedPin(i: number): void {
  _selectedPin = i >= 0 && i < pins.length ? i : -1;
  pinSelLabel.textContent = _selectedPin >= 0 ? pinLabel(_selectedPin) : "—";
  btnDeletePin.disabled = _selectedPin < 0;
  refreshPinsList();
  _onPinChange?.();
}

export function addPinAt(uvx: number, uvy: number): void {
  pins.push({ x: uvx, y: uvy, z: 0.0, r: params.defaultPinRadius, w: params.defaultPinWeight });
  setSelectedPin(pins.length - 1);
}

export function deletePin(i: number): void {
  if (i < 0 || i >= pins.length) return;
  pins.splice(i, 1);
  if (_selectedPin === i) _selectedPin = -1;
  if (_selectedPin > i) _selectedPin--;
  refreshPinsList();
  _onPinChange?.();
}

export function clearPins(): void {
  pins.length = 0;
  _selectedPin = -1;
  refreshPinsList();
  _onPinChange?.();
}

export function getNearestPinByScreen(clientX: number, clientY: number, maxPx = 14): number {
  if (!pins.length) return -1;
  const rect = canvas.getBoundingClientRect();
  const px = clientX - rect.left;
  const py = clientY - rect.top;

  let best = -1;
  let bestD2 = maxPx * maxPx;
  for (let i = 0; i < pins.length; i++) {
    const sc = uvToScreen(pins[i].x, pins[i].y);
    const dx = sc.x - px;
    const dy = sc.y - py;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestD2) {
      bestD2 = d2;
      best = i;
    }
  }
  return best;
}

// ── Active pins (top MAX_PINS por score) ──
export function buildActivePins(): number[] {
  const scored = pins.map((p, i) => ({
    i,
    score: Math.abs(p.w) * (p.r + 0.05),
  }));
  scored.sort((a, b) => b.score - a.score);
  const active = scored.slice(0, MAX_PINS).map((s) => s.i);

  if (_selectedPin >= 0 && !active.includes(_selectedPin)) {
    active[active.length - 1] = _selectedPin;
  }
  return active;
}

export function pushPinsToUniforms(): void {
  const active = buildActivePins();
  const count = Math.min(active.length, MAX_PINS);

  for (let i = 0; i < MAX_PINS; i++) {
    uPins[i].set(0, 0, 0, 0);
    uPinW[i] = 0;
  }

  for (let ui = 0; ui < count; ui++) {
    const p = pins[active[ui]];
    uPins[ui].set(p.x, p.y, p.z, p.r);
    uPinW[ui] = p.w;
  }
  uniforms.uPinCount.value = count;
}

// ── Overlay drawing (canvas 2D sobre el WebGL) ──
export function drawOverlay(): void {
  const ctx = overlay.getContext("2d");
  if (!ctx) return;
  const rect = canvas.getBoundingClientRect();
  const w = overlay.width,
    h = overlay.height;
  ctx.clearRect(0, 0, w, h);

  const dpr = renderer.getPixelRatio();
  const scaleX = w / rect.width;
  const scaleY = h / rect.height;

  for (let i = 0; i < pins.length; i++) {
    const p = pins[i];
    const sc = uvToScreen(p.x, p.y);
    const x = sc.x * scaleX;
    const y = sc.y * scaleY;

    const rad = Math.max(6, p.r * 10.0) * dpr;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);

    const isSel = i === _selectedPin;
    ctx.strokeStyle = isSel ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.55)";
    ctx.lineWidth = isSel ? 2.5 * dpr : 1.5 * dpr;
    ctx.stroke();

    // center dot
    ctx.beginPath();
    ctx.arc(x, y, 2.5 * dpr, 0, Math.PI * 2);
    ctx.fillStyle = isSel ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.65)";
    ctx.fill();

    // label index
    ctx.font = `${12 * dpr}px ${getComputedStyle(document.body).fontFamily}`;
    ctx.fillStyle = "rgba(255,255,255,0.80)";
    ctx.fillText(String(i + 1), x + (rad + 6 * dpr), y + 4 * dpr);
  }
}
