// Herramienta Liquid Ribbon: trazos líquidos dibujados sobre un plano frente a la cámara.
import { LiquidRibbon } from "../core/liquidRibbon";
import type { Editor } from "../editor";
import { refreshLayers } from "../ui/layers";
import { cameraFacingPlane } from "./draw-plane";
import { downloadBlob, pickFile } from "../io/files";

type RibbonMaterial = Parameters<LiquidRibbon["setMaterialType"]>[0];
type RibbonNormalMap = Parameters<LiquidRibbon["setNormalMapType"]>[0];

export interface RibbonTool {
  ribbon: LiquidRibbon;
  isActive(): boolean;
}

function bindSlider(id: string, onChange: (value: number) => void): void {
  const input = document.getElementById(id) as HTMLInputElement | null;
  const label = document.getElementById(`${id}Val`);
  input?.addEventListener("input", () => {
    const value = parseFloat(input.value);
    if (label) label.textContent = value.toFixed(2);
    onChange(value);
  });
}

// Grupo de botones exclusivos (uno activo a la vez) identificados por un data-atributo.
function bindChoice(attr: string, onChoose: (value: string) => void): void {
  const buttons = document.querySelectorAll<HTMLElement>(`[${attr}]`);
  for (const btn of buttons) {
    btn.addEventListener("click", () => {
      for (const b of buttons) b.classList.toggle("active", b === btn);
      onChoose(btn.getAttribute(attr) ?? "");
    });
  }
}

export function initRibbonTool({ canvas, camera, scene, orbit }: Editor): RibbonTool {
  const ribbon = new LiquidRibbon(scene, camera, canvas, cameraFacingPlane(camera));
  let active = false;
  let drawing = false;

  const stopDrawing = () => {
    if (!drawing) return;
    drawing = false;
    ribbon.stopDrawing();
  };

  const toggle = document.getElementById("btnRibbonToggle");
  toggle?.addEventListener("click", () => {
    active = !active;
    toggle.textContent = active ? "🌊 Ribbon: ON" : "🌊 Ribbon: OFF";
    toggle.style.background = active ? "#4a4" : "";
    orbit.enabled = !active;
    if (!active) stopDrawing();
  });

  document.getElementById("btnRibbonClear")?.addEventListener("click", () => {
    ribbon.clearAll();
    refreshLayers(scene);
  });

  document.getElementById("btnRibbonExport")?.addEventListener("click", () => {
    downloadBlob(
      new Blob([ribbon.exportJSON()], { type: "application/json" }),
      "liquid-ribbon.json",
    );
  });

  document.getElementById("btnRibbonImport")?.addEventListener("click", async () => {
    const file = await pickFile("application/json");
    if (!file) return;
    ribbon.importJSON(await file.text());
    refreshLayers(scene);
  });

  bindSlider("ribbonRadius", (radius) => ribbon.setParams({ radius }));
  bindSlider("ribbonTension", (tension) => ribbon.setParams({ tension }));
  bindChoice("data-mat", (type) => ribbon.setMaterialType(type as RibbonMaterial));
  bindChoice("data-nm", (type) => ribbon.setNormalMapType(type as RibbonNormalMap));

  const autoLoop = document.getElementById("btnAutoLoop");
  let autoLoopEnabled = true;
  autoLoop?.addEventListener("click", () => {
    autoLoopEnabled = !autoLoopEnabled;
    ribbon.setAutoLoop(autoLoopEnabled);
    autoLoop.textContent = autoLoopEnabled ? "🔗 Auto-Loop: ON" : "🔗 Auto-Loop: OFF";
    autoLoop.classList.toggle("active", autoLoopEnabled);
  });

  // En fase de captura para ganarle a OrbitControls y a la selección.
  const capture = { capture: true };
  const swallow = (e: Event) => {
    e.preventDefault();
    e.stopImmediatePropagation();
  };

  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (!active || e.button !== 0 || e.altKey) return;
      swallow(e);
      drawing = true;
      ribbon.startDrawing();
      ribbon.addPoint(e.clientX, e.clientY);
    },
    capture,
  );

  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (!active || !drawing) return;
      swallow(e);
      ribbon.addPoint(e.clientX, e.clientY);
    },
    capture,
  );

  canvas.addEventListener(
    "pointerup",
    (e) => {
      if (!drawing) return;
      swallow(e);
      stopDrawing();
      refreshLayers(scene);
    },
    capture,
  );

  canvas.addEventListener("pointercancel", stopDrawing, capture);

  return { ribbon, isActive: () => active };
}
