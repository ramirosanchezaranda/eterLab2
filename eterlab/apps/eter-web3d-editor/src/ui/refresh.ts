// ARCHIVO CORREGIDO: apps/eter-web3d-editor/src/ui/refresh.ts
// Cambios:
// 1. Prefijados parámetros no usados con _ en initUISliders

/**
 * Refresco maestro de UI.
 * Sincroniza todos los paneles y sliders con el estado actual.
 */

import type * as THREE from "three";
import { refreshMaterialUI } from "./material";
import { refreshDeformUI } from "./deform";
import { refreshRenderUI } from "./render";
import { refreshPostUI } from "./post";
import { refreshBGUI, applyBG } from "./background";
import { refreshPresetLists } from "../state/presets";

/**
 * Inicializa todos los sliders de la interfaz
 * Nota: Los parámetros están prefijados con _ porque esta función
 * actualmente solo llama a las funciones de refresh individuales
 * que no necesitan estos parámetros. Se mantienen para compatibilidad
 * futura cuando se quiera pasar configuración específica a cada panel.
 */
export function initUISliders(
  _scene: THREE.Scene,
  _renderer: THREE.WebGLRenderer,
  _composer: any,
  _bloomPass: any,
  _caPass: any,
  _grainPass: any,
  _deform: any,
) {
  // Inicializar cada panel de UI
  refreshMaterialUI();
  refreshDeformUI();
  refreshRenderUI();
  refreshPostUI();
  refreshBGUI();
}

export function refreshAllUI(
  scene: THREE.Scene,
  ground: THREE.Mesh,
  keyL: THREE.DirectionalLight,
  fillL: THREE.DirectionalLight,
  ambL: THREE.AmbientLight,
  renderer: THREE.WebGLRenderer,
  presetKey: string,
  objPresetKey: string,
  presetListEl: HTMLSelectElement,
  objPresetListEl: HTMLSelectElement,
) {
  refreshMaterialUI();
  refreshDeformUI();
  refreshRenderUI();
  refreshPostUI();
  refreshBGUI();
  refreshPresetLists(presetKey, objPresetKey, presetListEl, objPresetListEl);
  applyBG(scene, ground, keyL, fillL, ambL, renderer);
}
