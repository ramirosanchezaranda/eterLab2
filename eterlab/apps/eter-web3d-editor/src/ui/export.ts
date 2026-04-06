// BLOQUE: Exportar PNG, GLB, video
// Permite exportar imagen y grabar video del canvas
// ...implementación modularizada aquí...
/**
 * Exporta el canvas como imagen PNG.
 * @param canvas HTMLCanvasElement a exportar
 */

import * as THREE from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { MarchingCubes } from "three/addons/objects/MarchingCubes.js";

/**
 * Convierte un MarchingCubes en un mesh exportable.
 */
function marchingCubesToMesh(mc: MarchingCubes): THREE.Mesh | null {
  const geom =
    typeof (mc as any).generateBufferGeometry === "function"
      ? (mc as any).generateBufferGeometry()
      : (mc.geometry?.clone?.() ?? null);
  if (!geom) return null;

  const material = Array.isArray(mc.material)
    ? mc.material.map((m: any) => (typeof m.clone === "function" ? m.clone() : m))
    : typeof mc.material.clone === "function"
      ? mc.material.clone()
      : mc.material;
  const mesh = new THREE.Mesh(geom, material);
  mesh.position.copy(mc.position);
  mesh.quaternion.copy(mc.quaternion);
  mesh.scale.copy(mc.scale);
  mesh.name = mc.name || "MetaballsBaked";
  return mesh;
}

/**
 * Exporta la escena o subset como GLB.
 * @param getSelectableRoots función que retorna los objetos exportables
 * @param scene THREE.Scene (solo para obtener objetos si es necesario)
 */
export function exportGLB(getSelectableRoots: () => any[]) {
  const group = new THREE.Group();
  group.name = "ETER_EXPORT";

  for (const o of getSelectableRoots()) {
    if (o.userData.visible === false) continue;

    if (o instanceof MarchingCubes) {
      const baked = marchingCubesToMesh(o);
      if (baked) group.add(baked);
      continue;
    }

    const clone = o.clone(true);
    clone.traverse((n: any) => {
      if (n.isMesh) {
        n.geometry = n.geometry?.clone?.() ?? n.geometry;
        if (Array.isArray(n.material)) n.material = n.material.map((m: any) => m?.clone?.() ?? m);
        else n.material = n.material?.clone?.() ?? n.material;
      }
    });
    group.add(clone);
  }

  const exporter = new GLTFExporter();
  exporter.parse(
    group,
    (result: ArrayBuffer | { [key: string]: unknown }) => {
      if (result instanceof ArrayBuffer) {
        const blob = new Blob([result], { type: "model/gltf-binary" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "eter-scene.glb";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      } else {
        // Optionally handle JSON glTF export here if needed
        alert("GLB export failed: result is not a binary buffer.");
      }
    },
    (err) => {
      console.error(err);
      alert("Error exportando GLB.");
    },
    { binary: true },
  );
}
export function exportPNG(canvas: HTMLCanvasElement) {
  const a = document.createElement("a");
  a.download = "eter-web3d.png";
  a.href = canvas.toDataURL("image/png");
  a.click();
}

let mediaRecorder: MediaRecorder | null = null;
let chunks: BlobPart[] = [];

/**
 * Inicia la grabación de video WebM del canvas.
 * @param canvas HTMLCanvasElement a grabar
 */
export function startRecording(canvas: HTMLCanvasElement) {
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
    a.download = "eter-web3d.webm";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  mediaRecorder.start();
}

/**
 * Detiene la grabación de video WebM.
 */
export function stopRecording() {
  if (mediaRecorder && mediaRecorder.state !== "inactive") mediaRecorder.stop();
  mediaRecorder = null;
}

/**
 * Asocia los botones de exportación a sus handlers.
 */
export function setupExportUI(
  canvas: HTMLCanvasElement,
  btnPng: HTMLElement,
  btnRec: HTMLButtonElement,
  btnStop: HTMLButtonElement,
) {
  btnPng.addEventListener("click", () => exportPNG(canvas));
  btnRec.addEventListener("click", () => {
    startRecording(canvas);
    btnRec.disabled = true;
    btnStop.disabled = false;
  });
  btnStop.addEventListener("click", () => {
    stopRecording();
    btnRec.disabled = false;
    btnStop.disabled = true;
  });
}
/**
 * Inicializa los handlers de exportación
 */
export function initExportHandlers(
  _renderer: THREE.WebGLRenderer,
  _scene: THREE.Scene,
  _camera: THREE.Camera,
  _composer: unknown,
) {
  // Stub function - handlers de exportación se pueden implementar aquí
  console.log("✅ Export handlers initialized");
}
