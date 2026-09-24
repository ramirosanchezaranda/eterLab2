// ── ETER Liquid Generator — Orquestador principal ──
// Conecta módulos: state, renderer, pins, UI, loop.

import "./styles/base.css";

import { pins, addPinAt, setSelectedPin, refreshPinsList, setOnPinChange } from "./core/pins";
import { refreshUniformsFromParams } from "./core/renderer";
import { loop } from "./core/loop";
import { renderShapeSliders, renderPinSliders, renderRenderSliders } from "./ui/sliders";
import { setupControls } from "./ui/controls";
import { initSidebarToggle } from "@shared/ui/sidebar-toggle";

// ── Callback: cuando cambia selección/pins → refrescar sliders ──
setOnPinChange(() => {
  renderPinSliders();
});

// ── Init: estado inicial visible ──
function init(): void {
  // Dos pins default para que se vea algo de entrada
  addPinAt(-0.35, 0.15);
  pins[pins.length - 1].r = 0.55;
  pins[pins.length - 1].w = 1.0;

  addPinAt(0.25, -0.1);
  pins[pins.length - 1].r = 0.48;
  pins[pins.length - 1].w = 0.9;

  setSelectedPin(0);
  refreshPinsList();
  renderShapeSliders();
  renderPinSliders();
  renderRenderSliders();
  refreshUniformsFromParams();
}

// ── Controles (pointer, keyboard, botones, export) ──
setupControls();

// ── Sidebar toggle ──
initSidebarToggle();

// ── Arranque ──
init();
loop();
