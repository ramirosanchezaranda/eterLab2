// Dibujo de gotas líquidas sobre un plano frente a la cámara.
// El HTML todavía no tiene estos controles: sin ellos, la herramienta queda inactiva.
import { initLiquidDrawing, setLiquidType } from "../core/liquidInteraction";
import type { Editor } from "../editor";
import { cameraFacingPlane } from "./draw-plane";

type LiquidType = Parameters<typeof setLiquidType>[0];

export function initLiquidDrawTool({ canvas, camera, scene, orbit }: Editor): void {
  const drawing = initLiquidDrawing(canvas, camera, scene, cameraFacingPlane(camera));

  const toggle = document.getElementById("btnLiquidToggle");
  toggle?.addEventListener("click", () => {
    const active = !drawing.isActive();
    if (active) drawing.startDrawing();
    else drawing.stopDrawing();
    toggle.textContent = active ? "🎨 Draw: ON" : "🎨 Draw: OFF";
    toggle.style.background = active ? "#4a4" : "";
    orbit.enabled = !active;
  });

  const typeSelect = document.getElementById("liquidTypeSelect") as HTMLSelectElement | null;
  typeSelect?.addEventListener("change", () => setLiquidType(typeSelect.value as LiquidType));

  document.getElementById("btnLiquidMerge")?.addEventListener("click", () => drawing.mergeDrops());
  document.getElementById("btnLiquidClear")?.addEventListener("click", () => drawing.clearDrops());
}
