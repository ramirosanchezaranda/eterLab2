// eter-draw-lab — button wiring, tabs, PNG export

import { canvas, fileImportPreset } from "./dom";
import { floor } from "../core/scene";
import {
  selected,
  addSphere,
  addPlane,
  addBox,
  addTorus,
  addCapsule,
  deleteSelected,
  frameSelected,
  setToolMode,
  toolMode,
} from "../core/objects";
import { applyMaterialPreset, matRobotClean, matGlass, matChrome } from "../core/materials";
import { draw, drawOverlayAll, create3DFromCurrentStroke } from "../core/draw";
import { savePreset, exportPresetJSON, importPresetJSON, clearAllPresets } from "../core/presets";
import { refreshAllUI } from "./sliders";

// ── Button bindings ───────────────────────────────
export function bindButtons() {
  // Scene
  document.getElementById("btnAddSphere")!.onclick = addSphere;
  document.getElementById("btnAddPlane")!.onclick = addPlane;
  document.getElementById("btnAddDrawMesh")!.onclick = () => setToolMode("draw");
  document.getElementById("btnDelete")!.onclick = deleteSelected;
  document.getElementById("btnFrame")!.onclick = frameSelected;

  // Materials
  document.getElementById("matRobot")!.onclick = () =>
    applyMaterialPreset(matRobotClean, selected, refreshAllUI);
  document.getElementById("matGlass")!.onclick = () =>
    applyMaterialPreset(matGlass, selected, refreshAllUI);
  document.getElementById("matChrome")!.onclick = () =>
    applyMaterialPreset(matChrome, selected, refreshAllUI);

  // Tabs
  document.querySelectorAll(".tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((b) => {
        b.classList.remove("active");
      });
      document.querySelectorAll(".tabpane").forEach((p) => {
        p.classList.remove("active");
      });
      btn.classList.add("active");
      document.getElementById((btn as HTMLElement).dataset.tab!)!.classList.add("active");
    });
  });

  // Draw tools
  document.getElementById("btnDrawMode")!.onclick = () =>
    setToolMode(toolMode === "draw" ? "select" : "draw");
  document.getElementById("btnEditMode")!.onclick = () =>
    setToolMode(toolMode === "edit" ? "select" : "edit");
  document.getElementById("btnClearStroke")!.onclick = () => {
    draw.points = [];
    drawOverlayAll();
  };
  document.getElementById("btnCreate3D")!.onclick = create3DFromCurrentStroke;

  // Shape tools
  document.getElementById("btnAddBox")!.onclick = addBox;
  document.getElementById("btnAddTorus")!.onclick = addTorus;
  document.getElementById("btnAddCapsule")!.onclick = addCapsule;

  document.getElementById("btnToggleShadow")!.onclick = () => {
    floor.visible = !floor.visible;
  };
  document.getElementById("btnFloorUp")!.onclick = () => {
    floor.position.y += 0.05;
  };
  document.getElementById("btnFloorDown")!.onclick = () => {
    floor.position.y -= 0.05;
  };

  // Presets tools
  document.getElementById("btnSavePreset")!.onclick = savePreset;
  document.getElementById("btnExportPreset")!.onclick = exportPresetJSON;
  document.getElementById("btnClearPresets")!.onclick = clearAllPresets;
  fileImportPreset.addEventListener("change", () => {
    const f = fileImportPreset.files?.[0];
    if (!f) return;
    importPresetJSON(f);
    fileImportPreset.value = "";
  });

  // PNG export
  document.getElementById("btnPng")!.onclick = () => {
    const a = document.createElement("a");
    a.download = "eter-studio.png";
    a.href = canvas.toDataURL("image/png");
    a.click();
  };
}
