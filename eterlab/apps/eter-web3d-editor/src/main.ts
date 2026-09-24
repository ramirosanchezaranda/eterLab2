/**
 * ETER Web 3D Editor — arranque.
 *
 * Crea renderer, escena, cámara, controles y post-proceso; conecta herramientas
 * (tools/), paneles (panels/) e importación/exportación (io/); y arranca el loop.
 *
 * Calidad configurable (core/quality):
 * 1. FORMA: tessellation, resolución de metaballs, normales suaves
 * 2. BORDES: pixelRatio, FXAA, bloom sutil, CA (desactivado por defecto)
 */

import * as THREE from "three";
import { observeSize } from "@shared/dom/observe-size";
import { initSidebarToggle } from "@shared/ui/sidebar-toggle";

import { deleteSelection } from "./actions";
import type { Editor } from "./editor";
import { createCamera } from "./core/camera";
import { deform } from "./core/deform";
import { bloomPass, caPass, createComposer, grainPass } from "./core/fx";
import { updateImagePlaneQuality } from "./core/imageAsPlane";
import { initControls } from "./core/input";
import { initObjectDragging } from "./core/liquidInteraction";
import { initEnvironment } from "./core/liquidRibbon";
import { updateSceneLOD } from "./core/lod";
import { clock, frozenTime, paused, updateDeformUniforms, updateMetaballs } from "./core/loop";
import { rebuildMetaballsIfNeeded, updateMetaballsQuality } from "./core/metaballs";
import { getQualityInfo, onQualityChange, quality, setQualityPreset } from "./core/quality";
import { applyQualityToRenderer } from "./core/render-quality";
import { createRenderer } from "./core/renderer";
import { createScene } from "./core/scene";
import { frameSelected, selected, setSelected } from "./core/selection";

import { initExport } from "./io/export";
import { initImport } from "./io/import";
import { initAddObjectPanel } from "./panels/add-object";
import { initMaterialPanel } from "./panels/materials";
import { initPresetsPanel } from "./panels/presets";
import { initScenePanel } from "./panels/scene";
import { initTransformPanel } from "./panels/transform";
import { initKeyboardShortcuts, togglePlayback } from "./tools/keyboard";
import { initLiquidDrawTool } from "./tools/liquid-draw";
import { initPicking } from "./tools/picking";
import { initPlacement } from "./tools/placement";
import { initRibbonTool } from "./tools/ribbon";

import { refreshBGUI } from "./ui/background";
import { refreshDeformUI } from "./ui/deform";
import { bgColorEl, canvas } from "./ui/dom";
import { initLayerCamera, refreshLayers } from "./ui/layers";
import { refreshMaterialUI } from "./ui/material";
import { refreshPostUI } from "./ui/post";
import { refreshRenderUI } from "./ui/render";
import { initCollapsibleSections } from "./ui/sections";
import { initTweakControls } from "./ui/tweak";

// ── Núcleo ─────────────────────────────────────────

setQualityPreset("high");

const renderer = createRenderer(canvas);
renderer.setClearColor(0x111122, 1);
initEnvironment(renderer);

const scene = createScene(bgColorEl?.value || "#1a1a2e", renderer);
// El editor arranca con fondo negro y sin el piso que agrega createScene.
scene.background = new THREE.Color("#000000");
const ground = (scene as THREE.Scene & { _ground?: THREE.Object3D })._ground;
if (ground) scene.remove(ground);

// Luces extra sobre el rig de createScene. Los presets de escena no las modifican.
{
  const key = new THREE.DirectionalLight(0xffffff, 1.2);
  key.position.set(5, 10, 7);
  const fill = new THREE.DirectionalLight(0xffffff, 0.7);
  fill.position.set(-5, 5, -7);
  scene.add(key, fill, new THREE.AmbientLight(0xffffff, 0.5));
}

const camera = createCamera();
camera.position.set(4, 4, 8);
camera.lookAt(0, 2, 0);

const { orbit, transform } = initControls(camera, renderer, scene);
initLayerCamera(camera, orbit);

const composer = createComposer(renderer, scene, camera);
const editor: Editor = { canvas, renderer, composer, scene, camera, orbit, transform };

// ── Tamaño y calidad ───────────────────────────────

function resize(): void {
  const { clientWidth: width, clientHeight: height } = canvas;
  if (!width || !height) return;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  applyQualityToRenderer(renderer, composer);
}
observeSize(canvas, resize);
resize();

onQualityChange(() => {
  applyQualityToRenderer(renderer, composer);

  // Metaballs: la isolation se aplica en caliente; un cambio de resolución los reconstruye.
  updateMetaballsQuality(scene);
  const rebuilt = rebuildMetaballsIfNeeded(scene);
  for (const { from, to } of rebuilt) {
    if (selected === from) setSelected(to, scene);
  }
  if (rebuilt.length) refreshLayers(scene);

  scene.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && obj.userData._isImagePlane) {
      updateImagePlaneQuality(obj as THREE.Mesh);
    }
  });
});

if (import.meta.env.DEV) {
  Object.assign(window, {
    __ETER_DEBUG__: {
      renderer,
      composer,
      scene,
      camera,
      orbit,
      transform,
      quality,
      getQualityInfo,
    },
  });
}

// ── Herramientas, paneles e IO ─────────────────────
// El orden importa: los listeners de pointerdown del canvas se ejecutan en orden de registro.

initTweakControls(canvas, bloomPass, caPass);
const ribbonTool = initRibbonTool(editor);
initPicking(editor, initPlacement(scene), ribbonTool.isActive);
initKeyboardShortcuts(editor);
initLiquidDrawTool(editor);
initObjectDragging(
  canvas,
  camera,
  scene,
  orbit,
  () => selected,
  () => transform.dragging,
);

initTransformPanel(transform);
initAddObjectPanel(scene);
initMaterialPanel();
initScenePanel(scene);
initPresetsPanel(scene, transform);
initExport(editor);
initImport(editor);

document.getElementById("btnDelete")?.addEventListener("click", () => deleteSelection(scene));
document.getElementById("btnFrame")?.addEventListener("click", () => frameSelected(camera, orbit));
document.getElementById("btnPlayPause")?.addEventListener("click", togglePlayback);

initSidebarToggle();
initCollapsibleSections();
refreshLayers(scene);
refreshMaterialUI();
refreshDeformUI();
refreshPostUI();
refreshBGUI();
refreshRenderUI();

// ── Loop ───────────────────────────────────────────

function animate(): void {
  orbit.update();

  const delta = clock.getDelta();
  const t = paused ? frozenTime : clock.elapsedTime;

  if (grainPass?.uniforms?.uTime) grainPass.uniforms.uTime.value = t;
  updateDeformUniforms(t, scene, deform);
  updateMetaballs(t, scene);
  ribbonTool.ribbon.update(paused ? 0 : delta);
  updateSceneLOD(scene, camera, selected);

  composer.render();
  requestAnimationFrame(animate);
}

animate();
