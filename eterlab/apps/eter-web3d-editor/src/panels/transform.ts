// Botones Move / Rotate / Scale: mismo efecto que los atajos W / E / R.
import type { TransformControls } from "three/addons/controls/TransformControls.js";
import { setGizmoMode } from "../core/gizmo";
import { updateGizmoModeUI } from "../core/input";
import { showToast } from "../core/shortcuts";

type Mode = "translate" | "rotate" | "scale";

const TOOLS: Array<[id: string, mode: Mode, label: string]> = [
  ["btnToolMove", "translate", "↔️ Move (W)"],
  ["btnToolRotate", "rotate", "🔄 Rotate (E)"],
  ["btnToolScale", "scale", "↕️ Scale (R)"],
];

export function initTransformPanel(transform: TransformControls): void {
  for (const [id, mode, label] of TOOLS) {
    document.getElementById(id)?.addEventListener("click", () => {
      setGizmoMode(transform, mode);
      updateGizmoModeUI(mode);
      showToast(label);
    });
  }
}
