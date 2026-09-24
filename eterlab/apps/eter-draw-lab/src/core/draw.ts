// eter-draw-lab — draw/edit overlay, CatmullRom smooth, extrude → 3D

import * as THREE from "three";
import { context2d } from "@shared/dom/canvas";
import { overlay } from "../ui/dom";
import { toolMode, setToolMode, addMesh } from "./objects";
import { matRobotClean } from "./materials";

const octx = context2d(overlay);

export interface OverlayPoint {
  x: number;
  y: number;
}

// ── Draw state ────────────────────────────────────
export const draw = {
  points: [] as OverlayPoint[],
  closed: true,
  depth: 0.35,
  bevel: 0.06,
  bevelSegments: 3,
  steps: 1,
  smoothEnabled: true,
  smoothTension: 0.2,
  smoothSamples: 140,
  editPointRadius: 9,
};

let isDrawing = false;
export let dragPointIndex = -1;
export function resetDragPoint() {
  dragPointIndex = -1;
}

// ── Overlay resize / clear / draw ─────────────────
export function resizeOverlay() {
  const dpr = window.devicePixelRatio || 1;
  overlay.width = Math.floor(overlay.clientWidth * dpr);
  overlay.height = Math.floor(overlay.clientHeight * dpr);
  octx.setTransform(1, 0, 0, 1, 0, 0);
}

export function clearOverlay() {
  octx.clearRect(0, 0, overlay.width, overlay.height);
}

export function drawOverlayAll() {
  clearOverlay();
  if (!draw.points.length) return;

  octx.save();
  const dpr = window.devicePixelRatio || 1;
  octx.lineWidth = 3 * dpr;
  octx.strokeStyle = "rgba(0,0,0,0.85)";
  octx.fillStyle = "rgba(0,0,0,0.06)";
  octx.beginPath();
  for (let i = 0; i < draw.points.length; i++) {
    const p = draw.points[i];
    if (i === 0) octx.moveTo(p.x, p.y);
    else octx.lineTo(p.x, p.y);
  }
  if (draw.closed && draw.points.length > 2) octx.closePath();
  octx.fill();
  octx.stroke();

  // edit-mode points
  if (toolMode === "edit") {
    for (let i = 0; i < draw.points.length; i++) {
      const p = draw.points[i];
      const r = draw.editPointRadius * dpr * 0.65;
      octx.beginPath();
      octx.fillStyle = i === dragPointIndex ? "rgba(0,0,0,0.9)" : "rgba(0,0,0,0.75)";
      octx.arc(p.x, p.y, r, 0, Math.PI * 2);
      octx.fill();

      octx.beginPath();
      octx.strokeStyle = "rgba(255,255,255,0.9)";
      octx.lineWidth = 2 * dpr;
      octx.arc(p.x, p.y, r, 0, Math.PI * 2);
      octx.stroke();
    }

    // preview smooth curve
    const curvePts = getSmoothedOverlayPoints();
    if (curvePts.length > 2) {
      octx.beginPath();
      octx.strokeStyle = "rgba(0,0,0,0.35)";
      octx.lineWidth = 2 * dpr;
      for (let i = 0; i < curvePts.length; i++) {
        const p = curvePts[i];
        if (i === 0) octx.moveTo(p.x, p.y);
        else octx.lineTo(p.x, p.y);
      }
      if (draw.closed) octx.closePath();
      octx.stroke();
    }
  }
  octx.restore();
}

function overlayPointFromEvent(e: PointerEvent): OverlayPoint {
  const rect = overlay.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  return { x: (e.clientX - rect.left) * dpr, y: (e.clientY - rect.top) * dpr };
}

function pickPointIndex(x: number, y: number): number {
  const dpr = window.devicePixelRatio || 1;
  const r = draw.editPointRadius * dpr;
  const r2 = r * r;
  let best = -1;
  let bestD = Infinity;
  for (let i = 0; i < draw.points.length; i++) {
    const p = draw.points[i];
    const dx = x - p.x,
      dy = y - p.y;
    const d = dx * dx + dy * dy;
    if (d < r2 && d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

// ── Pointer events on overlay ─────────────────────
overlay.addEventListener("pointerdown", (e) => {
  if (toolMode === "draw") {
    isDrawing = true;
    draw.points = [];
    const p = overlayPointFromEvent(e);
    draw.points.push(p);
    drawOverlayAll();
    overlay.setPointerCapture(e.pointerId);
    return;
  }
  if (toolMode === "edit") {
    const p = overlayPointFromEvent(e);
    dragPointIndex = pickPointIndex(p.x, p.y);
    if (dragPointIndex >= 0) {
      overlay.setPointerCapture(e.pointerId);
      drawOverlayAll();
    }
    return;
  }
});

overlay.addEventListener("pointermove", (e) => {
  if (toolMode === "draw" && isDrawing) {
    const p = overlayPointFromEvent(e);
    const last = draw.points[draw.points.length - 1];
    const dpr = window.devicePixelRatio || 1;
    const minDist = 3 * dpr;
    const dx = p.x - last.x,
      dy = p.y - last.y;
    if (dx * dx + dy * dy < minDist * minDist) return;
    draw.points.push(p);
    drawOverlayAll();
    return;
  }
  if (toolMode === "edit" && dragPointIndex >= 0) {
    const p = overlayPointFromEvent(e);
    draw.points[dragPointIndex] = p;
    drawOverlayAll();
    return;
  }
});

overlay.addEventListener("pointerup", (e) => {
  if (toolMode === "draw") {
    isDrawing = false;
    try {
      overlay.releasePointerCapture(e.pointerId);
    } catch {}
    drawOverlayAll();
    return;
  }
  if (toolMode === "edit") {
    if (dragPointIndex >= 0) {
      try {
        overlay.releasePointerCapture(e.pointerId);
      } catch {}
    }
    dragPointIndex = -1;
    drawOverlayAll();
    return;
  }
});

// ── Smooth (CatmullRom) ──────────────────────────
export function getSmoothedOverlayPoints(): OverlayPoint[] {
  if (!draw.smoothEnabled || draw.points.length < 4) return draw.points.slice();

  const pts = draw.points.map((p) => new THREE.Vector3(p.x, p.y, 0));
  const curve = new THREE.CatmullRomCurve3(pts, !!draw.closed, "centripetal", draw.smoothTension);
  const n = Math.max(40, Math.round(draw.smoothSamples));
  const out: OverlayPoint[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const v = curve.getPoint(t);
    out.push({ x: v.x, y: v.y });
  }
  return out;
}

// ── Extrude — overlay → 3D mesh ──────────────────
export function makeExtrudeMeshFromOverlayPoints(overlayPts: OverlayPoint[]): THREE.Mesh {
  if (overlayPts.length < 10) throw new Error("Forma demasiado chica.");

  const w = overlay.width;
  const h = overlay.height;
  const WORLD_SCALE = 2.2;
  const pts2 = overlayPts.map((p) => {
    const nx = (p.x / w) * 2 - 1;
    const ny = -((p.y / h) * 2 - 1);
    return new THREE.Vector2(nx * WORLD_SCALE, ny * WORLD_SCALE);
  });

  if (draw.closed) {
    const first = pts2[0],
      last = pts2[pts2.length - 1];
    if (first.distanceTo(last) > 0.0001) pts2.push(first.clone());
  }

  const shape = new THREE.Shape();
  shape.moveTo(pts2[0].x, pts2[0].y);
  for (let i = 1; i < pts2.length; i++) shape.lineTo(pts2[i].x, pts2[i].y);

  const extrudeSettings = {
    depth: draw.depth,
    bevelEnabled: true,
    bevelThickness: draw.bevel,
    bevelSize: draw.bevel,
    bevelOffset: 0,
    bevelSegments: Math.round(draw.bevelSegments),
    steps: Math.round(draw.steps),
  };

  const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  geo.computeVertexNormals();
  geo.center();

  const mesh = new THREE.Mesh(geo, matRobotClean());
  mesh.name = "DrawMesh";
  mesh.position.set(0, -0.15, 0);
  mesh.userData._kind = "drawmesh";
  mesh.userData._draw = {
    points: draw.points.map((p) => ({ x: p.x, y: p.y })),
    closed: draw.closed,
    smoothEnabled: draw.smoothEnabled,
    smoothTension: draw.smoothTension,
    smoothSamples: draw.smoothSamples,
    depth: draw.depth,
    bevel: draw.bevel,
    bevelSegments: draw.bevelSegments,
    steps: draw.steps,
  };

  return mesh;
}

export function create3DFromCurrentStroke() {
  try {
    const basePts = draw.smoothEnabled ? getSmoothedOverlayPoints() : draw.points.slice();
    const mesh = makeExtrudeMeshFromOverlayPoints(basePts);
    addMesh(mesh);
    setToolMode("select");
    draw.points = [];
    drawOverlayAll();
  } catch (err) {
    console.error(err);
    alert(err instanceof Error ? err.message : "No se pudo crear la malla.");
  }
}
