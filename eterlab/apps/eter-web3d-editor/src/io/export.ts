// Exportación: captura PNG, grabación de video WebM y escena a GLB.
import * as THREE from "three";
import { MarchingCubes } from "three/addons/objects/MarchingCubes.js";
import { getSelectableRoots } from "../core/selection";
import type { Editor } from "../editor";
import { downloadBlob, timestampedName } from "./files";

function exportPNG({ canvas, composer }: Editor): void {
  // Renderizar justo antes: sin preserveDrawingBuffer el buffer puede estar vacío.
  composer.render();
  canvas.toBlob((blob) => {
    if (blob) downloadBlob(blob, timestampedName("png"));
  }, "image/png");
}

function pickVideoMimeType(): string {
  const candidates = ["video/webm;codecs=vp9", "video/webm;codecs=vp8"];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? "video/webm";
}

// Los MarchingCubes se regeneran cada frame: se exporta una copia estática de su geometría.
function bakeMarchingCubes(mc: MarchingCubes): THREE.Mesh {
  const material = Array.isArray(mc.material) ? mc.material[0] : mc.material;
  const mesh = new THREE.Mesh(mc.geometry.clone(), material.clone());
  mesh.position.copy(mc.position);
  mesh.quaternion.copy(mc.quaternion);
  mesh.scale.copy(mc.scale);
  mesh.name = mc.name || "Metaballs";
  return mesh;
}

async function exportGLB(scene: THREE.Scene): Promise<void> {
  const roots = getSelectableRoots(scene).filter((o) => o.userData.visible !== false);
  if (roots.length === 0) {
    alert("No hay objetos para exportar");
    return;
  }

  const group = new THREE.Group();
  for (const root of roots) {
    group.add(root instanceof MarchingCubes ? bakeMarchingCubes(root) : root.clone(true));
  }

  const { GLTFExporter } = await import("three/addons/exporters/GLTFExporter.js");
  const glb = await new GLTFExporter().parseAsync(group, { binary: true });
  downloadBlob(
    new Blob([glb as ArrayBuffer], { type: "model/gltf-binary" }),
    timestampedName("glb"),
  );
}

export function initExport(editor: Editor): void {
  document.getElementById("btnExportPNG")?.addEventListener("click", () => exportPNG(editor));

  document.getElementById("btnExportGLB")?.addEventListener("click", () => {
    exportGLB(editor.scene).catch((err) => {
      console.error("[export] GLB", err);
      alert("Error exportando GLB.");
    });
  });

  const btnRecord = document.getElementById("btnRecord") as HTMLButtonElement | null;
  const btnStop = document.getElementById("btnStop") as HTMLButtonElement | null;
  let recorder: MediaRecorder | null = null;

  btnRecord?.addEventListener("click", () => {
    if (recorder) return;
    try {
      const chunks: Blob[] = [];
      recorder = new MediaRecorder(editor.canvas.captureStream(60), {
        mimeType: pickVideoMimeType(),
        videoBitsPerSecond: 8_000_000,
      });
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        downloadBlob(new Blob(chunks, { type: "video/webm" }), timestampedName("webm"));
      };
      recorder.start(100);
      btnRecord.disabled = true;
      if (btnStop) btnStop.disabled = false;
    } catch (err) {
      recorder = null;
      console.error("[export] video", err);
      alert("Tu navegador no soporta grabación de video.");
    }
  });

  btnStop?.addEventListener("click", () => {
    if (!recorder) return;
    recorder.stop();
    recorder = null;
    if (btnRecord) btnRecord.disabled = false;
    btnStop.disabled = true;
  });
}
