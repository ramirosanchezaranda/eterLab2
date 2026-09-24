// --- FORZAR VISIBILIDAD Y POSICIÓN DE OBJETOS TRAS INICIALIZACIÓN ---
setTimeout(() => {
  const selectables = scene.children.filter((o) => o.userData && o.userData._rootSelectable);
  selectables.forEach((obj, i) => {
    obj.visible = true;
    obj.position.set(0, 1 + i * 2, 0); // apilar objetos para que no se tapen
    const _mat: any = (obj as any).material;
    if (_mat) {
      if (Array.isArray(_mat))
        _mat.forEach((m: any) => {
          m.visible = true;
        });
      else _mat.visible = true;
    }
    if (obj.scale) obj.scale.set(1, 1, 1);
  });
  camera.position.set(4, 4, 8);
  camera.lookAt(0, 2, 0);
  camera.updateProjectionMatrix();
  console.log("[FORCED] Objetos visibles y posicionados. Cámara ajustada.");
}, 500);
// --- DEBUG: LUCES DE ESCENA Y VISIBILIDAD ---
function debugSceneLightsAndObjects() {
  const debugKeyLight = new THREE.DirectionalLight(0xffffff, 1.2);
  debugKeyLight.position.set(5, 10, 7);
  scene.add(debugKeyLight);

  const debugFillLight = new THREE.DirectionalLight(0xffffff, 0.7);
  debugFillLight.position.set(-5, 5, -7);
  scene.add(debugFillLight);

  const debugAmbient = new THREE.AmbientLight(0xffffff, 0.5);
  scene.add(debugAmbient);

  setTimeout(() => {
    const selectables = scene.children.filter((o) => o.userData && o.userData._rootSelectable);
    selectables.forEach((obj, i) => {
      obj.visible = true;
      obj.position.set(0, 1 + i * 2, 0); // apilar objetos para que no se tapen
      const _mat: any = (obj as any).material;
      if (_mat) {
        if (Array.isArray(_mat))
          _mat.forEach((m: any) => {
            m.visible = true;
          });
        else _mat.visible = true;
      }
      console.log(
        `[DEBUG] Objeto #${i}:`,
        obj.name || obj.type,
        "pos",
        obj.position,
        "visible",
        obj.visible,
      );
    });
    console.log(
      "[DEBUG] Cámara:",
      camera.position,
      "lookAt",
      camera.getWorldDirection(new THREE.Vector3()),
    );
  }, 500);
}
// Llamar después de inicializar scene, camera, etc.

// Llamar después de inicializar scene, camera, renderer
// debugSceneLightsAndObjects();
// ...existing code...

/**
 * ETER Web 3D Editor
 *
 * Sistema de calidad configurable:
 * - Inicia en LOW para carga rápida
 * - Usuario puede subir calidad según necesite
 *
 * Aspectos de calidad:
 * 1. FORMA: tessellation, resolución metaballs, normales suaves
 * 2. BORDES: pixelRatio, FXAA, bloom sutil, CA (desactivado por defecto)
 */

import * as THREE from "three";
import { MarchingCubes } from "three/addons/objects/MarchingCubes.js";

// Core
import { createScene } from "./core/scene";
import { createCamera } from "./core/camera";
import { createRenderer } from "./core/renderer";
import {
  createComposer,
  bloomPass,
  caPass,
  grainPass,
  fxaaPass,
  filmPass,
  vignettePass,
} from "./core/fx";
import { initControls } from "./core/input";
import { deform } from "./core/deform";
import {
  updateMetaballs,
  updateDeformUniforms,
  clock,
  paused,
  frozenTime,
  togglePause,
} from "./core/loop";
import {
  addSphere,
  addPlane,
  addCube,
  addTorus,
  addGlassOrb,
  addWaterDrop,
  addMercuryBlob,
  addCrystal,
  addHologram,
  addNeonRing,
  addPlasmaSphere,
  addKnot,
  addCylinder,
  addCone,
} from "./core/primitives";
import { initLiquidDrawing, setLiquidType, initObjectDragging } from "./core/liquidInteraction";
import {
  addMetaballs,
  updateMetaballsQuality,
  rebuildMetaballsIfNeeded,
  addLiquid,
} from "./core/metaballs";
import { LiquidRibbon, initEnvironment } from "./core/liquidRibbon";
import {
  setSelected,
  selected,
  deleteSelected,
  frameSelected,
  getSelectableRoots,
  isInTransformGizmo,
} from "./core/selection";
import {
  makeChrome,
  makeGlass,
  makeIridescent,
  applyMaterialPreset,
  makeWater,
  makeDeepWater,
  makeMercury,
  makeHoney,
  makeOil,
  makeHolographic,
  makeNeonGlow,
  makePlasma,
  makeCrystal,
  makeGold,
  makeRoseGold,
  makeCopper,
  makeObsidian,
  makePearl,
  makeVelvet,
  makeCeramic,
  makeFrostedGlass,
  makeLiquidGlassSubtle,
  makeLiquidGlassEditorial,
  makeLiquidGlassAggressive,
} from "./core/materials";
import { applyScenePreset } from "./core/scene";
import { applySolo } from "./core/visibility";
import { initResize } from "./core/resize";
import { quality, setQualityPreset, getQualityInfo } from "./core/quality";
import { setupImageImport, updateImagePlaneQuality } from "./core/imageAsPlane";
import { setupNormalMapImport } from "./core/normalMapGenerator";
import { updateSceneLOD } from "./core/lod";

// UI
import * as dom from "./ui/dom";
import { refreshLayers, initLayerCamera } from "./ui/layers";
import { initTweakControls } from "./ui/tweak";
import { refreshMaterialUI } from "./ui/material";
import { refreshDeformUI } from "./ui/deform";
import { refreshPostUI } from "./ui/post";
import { refreshBGUI } from "./ui/background";
import { refreshRenderUI, setQualityChangeCallback } from "./ui/render";

// Presets
import {
  serializeRootObject,
  getStore,
  setStore,
  applySerializedMaterial,
  clearSceneObjects,
} from "./state/presets";
import { firstPhysicalMaterial } from "./ui/addSlider";
import { initCollapsibleSections } from "./ui/sections";
import { initSidebarToggle } from "@shared/ui/sidebar-toggle";

// ========================================
// INICIO - CALIDAD LOW POR DEFECTO
// ========================================

console.log(
  "%c🚀 ETER WEB 3D EDITOR",
  "background: #222; color: #0f0; font-size: 14px; font-weight: bold; padding: 8px",
);
console.log("%c📊 Starting with LOW quality for fast load", "color: #888");

// Asegurar que iniciamos en LOW
setQualityPreset("high");

if (!dom.canvas) {
  throw new Error("Canvas not found");
}

// --- FORZAR CANVAS A OCUPAR TODA LA VENTANA ---
dom.canvas.style.position = "absolute";
dom.canvas.style.top = "0";
dom.canvas.style.left = "0";
dom.canvas.style.width = "100vw";
dom.canvas.style.height = "100vh";
dom.canvas.style.display = "block";

// --- AJUSTAR DIMENSIONES DEL CANVAS AL INICIO ---
dom.canvas.width = window.innerWidth;
dom.canvas.height = window.innerHeight;

// ========================================
// INICIALIZACIÓN CORE
// ========================================

const renderer = createRenderer(dom.canvas);
renderer.setClearColor(0x111122, 1); // Forzar fondo oscuro
console.log("[DEBUG] renderer.domElement:", renderer.domElement);
console.log("[DEBUG] dom.canvas:", dom.canvas);
dom.canvas.style.background = "#111122";

// Inicializar environment map para Liquid Ribbon
initEnvironment(renderer);

const scene = createScene(dom.bgColorEl?.value || "#1a1a2e", renderer);
const ground = (scene as any)._ground;
const camera = createCamera();

// Llamar después de inicializar scene, camera, renderer
debugSceneLightsAndObjects();

// --- FORZAR POSICIÓN Y ORIENTACIÓN DE LA CÁMARA (siempre ver objetos) ---
camera.position.set(4, 4, 8);
camera.lookAt(0, 2, 0);
camera.aspect = window.innerWidth / window.innerHeight;
camera.updateProjectionMatrix();
console.log("[DEBUG] Cámara forzada a", camera.position, "lookAt (0,2,0)");

// NOTE: Removed debug helper sphere on load so scene starts empty/black

const { orbit, transform } = initControls(camera, renderer, scene);

// Asegurar listeners de wheel y pointermove para OrbitControls
dom.canvas.addEventListener(
  "wheel",
  (_e) => {
    // OrbitControls ya maneja el evento, pero esto asegura que no se bloquee
    // y que el canvas tenga focus para scroll
    if (document.activeElement !== dom.canvas) dom.canvas.focus();
  },
  { passive: false },
);

dom.canvas.addEventListener(
  "pointermove",
  (_e) => {
    // Dummy handler para asegurar que OrbitControls reciba eventos
  },
  { passive: true },
);

console.log("🕹️ OrbitControls activo:", orbit);

// Inicializar referencia de cámara para auto-focus en layers
initLayerCamera(camera, orbit);

const composer = createComposer(renderer, scene, camera);

// --- HANDLER DE RESIZE ---
function handleResize() {
  dom.canvas.width = window.innerWidth;
  dom.canvas.height = window.innerHeight;
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  composer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", handleResize);
handleResize();

// ========================================
// APLICAR CONFIGURACIÓN DE CALIDAD INICIAL
// ========================================

function applyQualityToRenderer(): void {
  // Pixel Ratio
  renderer.setPixelRatio(quality.pixelRatio);
  composer.setPixelRatio(quality.pixelRatio);

  const canvas = renderer.domElement;
  composer.setSize(canvas.clientWidth, canvas.clientHeight);

  // FXAA
  if (fxaaPass) {
    fxaaPass.enabled = quality.fxaaEnabled;
    if (quality.fxaaEnabled) {
      const resolution = new THREE.Vector2(
        canvas.clientWidth * quality.pixelRatio,
        canvas.clientHeight * quality.pixelRatio,
      );
      fxaaPass.uniforms["resolution"].value.set(1 / resolution.x, 1 / resolution.y);
    }
  }

  // Bloom
  if (bloomPass) {
    bloomPass.enabled = quality.bloomEnabled;
    bloomPass.strength = quality.bloomStrength;
    bloomPass.radius = quality.bloomRadius;
    bloomPass.threshold = quality.bloomThreshold;
  }

  // Chromatic Aberration
  if (caPass) {
    caPass.enabled = quality.caEnabled;
    if (caPass.uniforms?.uAmount) {
      caPass.uniforms.uAmount.value = quality.caAmount;
    }
  }

  // Grain
  if (grainPass) {
    grainPass.enabled = quality.grainEnabled;
    if (grainPass.uniforms?.uAmount) {
      grainPass.uniforms.uAmount.value = quality.grainAmount;
    }
  }

  // Film
  if (filmPass) {
    filmPass.enabled = !!(quality.bloomEnabled && quality.preset !== "low");
    if (filmPass.uniforms?.uIntensity) {
      filmPass.uniforms.uIntensity.value = quality.bloomStrength || 0.0;
    }
  }

  // Vignette
  if (vignettePass) {
    vignettePass.enabled = !!(quality.preset === "high" || quality.preset === "ultra");
    if (vignettePass.uniforms?.uAmount) {
      vignettePass.uniforms.uAmount.value = quality.preset === "ultra" ? 0.35 : 0.12;
    }
    if (vignettePass.uniforms?.uSmooth) {
      vignettePass.uniforms.uSmooth.value = 0.65;
    }
  }

  console.log(`🎨 Quality applied: ${quality.preset.toUpperCase()}`);
}

// Aplicar calidad inicial
applyQualityToRenderer();

// Callback para cambios de calidad desde UI
setQualityChangeCallback(() => {
  applyQualityToRenderer();

  // Metaballs/Liquid: aplicar isolation en runtime y rebuild cuando cambia la resolución
  updateMetaballsQuality(scene);
  const rebuilt = rebuildMetaballsIfNeeded(scene);
  if (rebuilt.length) {
    // Mantener selección si el objeto seleccionado fue reemplazado
    for (const pair of rebuilt) {
      if (selected === pair.from) {
        setSelected(pair.to as any, scene);
      }
    }
    refreshLayers(scene);
  }

  // Actualizar ImagePlanes existentes
  scene.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && obj.userData._isImagePlane) {
      updateImagePlaneQuality(obj as THREE.Mesh);
    }
  });
});

// Debug: exponer en window
(window as any).renderer = renderer;
(window as any).composer = composer;
(window as any).quality = quality;
(window as any).getQualityInfo = getQualityInfo;
(window as any).scene = scene;
(window as any).camera = camera;

// Force scene to start empty with black background and no ground/layers
try {
  scene.background = new THREE.Color("#000000");
} catch (e) {}

// Remove ground plane if createScene added one
try {
  if ((scene as any)._ground) {
    scene.remove((scene as any)._ground);
    (scene as any)._ground = undefined;
  }
} catch (e) {}

// Ensure layers UI is visible and populated
try {
  const layersEl = document.getElementById("layers");
  if (layersEl) {
    layersEl.style.display = "";
    // Populate layers list based on current scene
    refreshLayers(scene);
  }
} catch (e) {}

// ========================================
// TWEAK CONTROLS
// ========================================

initTweakControls(dom.canvas, bloomPass, caPass);

// ========================================
// SELECCIÓN CON CLICK
// ========================================

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

// Type guard for Three.js meshes
function isMesh(object: THREE.Object3D): object is THREE.Mesh {
  return !!((object as any).isMesh === true || (object as THREE.Mesh).isMesh === true);
}

// Placement mode state (click to place objects)
let placementEnabled: boolean = false;
let placementType: "drops" | "glass" | "molecules" = "drops";

// Bind placement controls from UI if present; otherwise create a floating fallback toolbar
const btnTogglePlacement = document.getElementById(
  "btnTogglePlacement",
) as HTMLButtonElement | null;
const modeSelect = document.getElementById("placementModeSelect") as HTMLSelectElement | null;

if (btnTogglePlacement) {
  btnTogglePlacement.addEventListener("click", () => {
    placementEnabled = !placementEnabled;
    btnTogglePlacement.textContent = placementEnabled ? "🖱️ Placement ON" : "🖱️ Placement";
    btnTogglePlacement.classList.toggle("active", placementEnabled);
  });
}
if (modeSelect) {
  modeSelect.addEventListener("change", (e) => {
    placementType = (e.target as HTMLSelectElement).value as any;
  });
}

function createPlacedObjectAt(position: THREE.Vector3) {
  if (placementType === "drops") {
    const drop = addSphere(scene);
    drop.position.copy(position);
    drop.scale.setScalar(0.15);
    try {
      drop.material = makeIridescent();
    } catch (e) {}
    setSelected(drop, scene);
    if (transform && typeof transform.attach === "function") transform.attach(drop);
    refreshLayers(scene);
    refreshMaterialUI();
    return;
  }

  if (placementType === "glass") {
    const g = addSphere(scene);
    g.position.copy(position);
    g.scale.setScalar(0.28);
    try {
      g.material = makeGlass();
    } catch (e) {}
    setSelected(g, scene);
    if (transform && typeof transform.attach === "function") transform.attach(g);
    refreshLayers(scene);
    refreshMaterialUI();
    return;
  }

  // molecules: group of small spheres
  if (placementType === "molecules") {
    const group = new THREE.Group();
    const count = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      const s = addSphere(scene);
      s.scale.setScalar(0.12 + Math.random() * 0.12);
      s.position.set(
        (Math.random() - 0.5) * 0.4,
        (Math.random() - 0.5) * 0.4,
        (Math.random() - 0.5) * 0.4,
      );
      try {
        s.material = makeIridescent();
      } catch (e) {}
      group.add(s);
    }
    group.position.copy(position);
    group.name = "Molecule";
    group.userData._rootSelectable = true;
    scene.add(group);
    setSelected(group as any, scene);
    if (transform && typeof transform.attach === "function") transform.attach(group as any);
    refreshLayers(scene);
    refreshMaterialUI();
    return;
  }
}

dom.canvas.addEventListener("pointerdown", (e) => {
  // Ignorar si el ribbon está activo (tiene su propio handler con capture:true)
  if (ribbonActive && e.button === 0) return;

  if ((transform as any).dragging) return;
  if (e.shiftKey) return;

  const rect = dom.canvas.getBoundingClientRect();
  mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);

  raycaster.setFromCamera(mouse, camera);
  // If placement mode is active, place an object at the clicked world position
  if (placementEnabled) {
    let worldPos: THREE.Vector3 | null = null;
    // Prefer intersecting the ground if available
    try {
      if (ground) {
        const gHit = raycaster.intersectObject(ground, true);
        if (gHit && gHit.length) worldPos = gHit[0].point.clone();
      }
    } catch (e) {}

    // Fallback to plane at y=0
    if (!worldPos) {
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const ip = raycaster.ray.intersectPlane(plane, new THREE.Vector3());
      if (ip) worldPos = ip.clone();
    }

    if (worldPos) {
      createPlacedObjectAt(worldPos);
      console.log("[PLACEMENT] Placed", placementType, "at", worldPos);
      return;
    }
  }
  const hits = raycaster
    .intersectObjects(scene.children, true)
    .filter(
      (h) =>
        h.object &&
        isMesh(h.object) &&
        h.object !== ground &&
        !h.object.userData?._neverSelect &&
        !isInTransformGizmo(h.object),
    );

  // If marchings cubes (metaballs) don't provide proper raycast hits,
  // try a fallback sphere intersection against objects named 'Metaballs'.
  const finalHits: Array<any> = hits.slice();
  if (finalHits.length === 0) {
    scene.traverse((obj: any) => {
      if (obj.name === "Metaballs") {
        const worldPos = new THREE.Vector3();
        obj.getWorldPosition(worldPos);
        const radius = (obj.scale?.x || 1) * 1.5; // approx
        const sphere = new THREE.Sphere(worldPos, radius);
        const ip = raycaster.ray.intersectSphere(sphere, new THREE.Vector3());
        if (ip) {
          finalHits.push({ distance: raycaster.ray.origin.distanceTo(ip), object: obj, point: ip });
        }
      }
    });
    // sort by distance
    finalHits.sort((a, b) => a.distance - b.distance);
  }

  if (finalHits.length) {
    // Use finalHits[0] (may be from fallback) if hits was empty
    const chosen = finalHits[0];
    let o = chosen.object;
    while (o.parent && o.parent !== scene && !o.userData._rootSelectable) o = o.parent;
    setSelected(o, scene);
    if (transform && typeof transform.attach === "function") transform.attach(o);
    console.log("%c[INTERACT] Objeto seleccionado:", "color: #0af; font-weight: bold", o);
    setTimeout(() => refreshMaterialUI(), 10);
  } else {
    setSelected(null, scene);
    if (transform && typeof transform.detach === "function") transform.detach();
    console.log(
      "%c[INTERACT] Deselección, ningún objeto bajo el cursor",
      "color: #fa0; font-weight: bold",
    );
    refreshMaterialUI();
  }

  console.log("%c[INTERACT] Click en canvas. Mouse:", "color: #888", mouse, "Hits:", hits.length);
});

// ========================================
// KEYBOARD SHORTCUTS
// ========================================

window.addEventListener("keydown", (e) => {
  if (
    document.activeElement?.tagName === "INPUT" ||
    document.activeElement?.tagName === "TEXTAREA"
  ) {
    return;
  }

  switch (e.code) {
    case "Space": {
      e.preventDefault();
      const { resize } = initResize(renderer, camera, composer, () => paused);
      togglePause(clock, dom.btnPlayPause, resize);
      break;
    }
    // Gizmo mode shortcuts (W/E/R)
    case "KeyW":
      transform.setMode("translate");
      updateToolButtons("translate");
      showGizmoToast("↔️ Move (W)");
      break;
    case "KeyE":
      transform.setMode("rotate");
      updateToolButtons("rotate");
      showGizmoToast("🔄 Rotate (E)");
      break;
    case "KeyR":
      transform.setMode("scale");
      updateToolButtons("scale");
      showGizmoToast("↕️ Scale (R)");
      break;
    case "KeyG": {
      // Toggle local/world space
      const newSpace = transform.space === "local" ? "world" : "local";
      transform.setSpace(newSpace);
      showGizmoToast(`🌐 Space: ${newSpace.toUpperCase()}`);
      break;
    }
    case "Delete":
    case "Backspace":
      deleteSelected(scene);
      refreshMaterialUI();
      break;
    case "KeyF":
      frameSelected(camera, orbit);
      break;
    case "Escape":
      setSelected(null, scene);
      refreshMaterialUI();
      break;
    // Quality shortcuts
    case "Digit1":
      if (e.ctrlKey) {
        setQualityPreset("high");
        applyQualityToRenderer();
        refreshRenderUI();
      }
      break;
    case "Digit2":
      if (e.ctrlKey) {
        setQualityPreset("high");
        applyQualityToRenderer();
        refreshRenderUI();
      }
      break;
    case "Digit3":
      if (e.ctrlKey) {
        setQualityPreset("high");
        applyQualityToRenderer();
        refreshRenderUI();
      }
      break;
    case "Digit4":
      if (e.ctrlKey) {
        setQualityPreset("ultra");
        applyQualityToRenderer();
        refreshRenderUI();
      }
      break;
  }

  // Snapping con Shift
  if (e.shiftKey && !gizmoSnapping) {
    gizmoSnapping = true;
    transform.setTranslationSnap(0.1);
    transform.setRotationSnap(Math.PI / 12);
    transform.setScaleSnap(0.1);
    showGizmoToast("📐 Snap: ON");
  }
});

// Desactivar snapping al soltar Shift
let gizmoSnapping = false;
window.addEventListener("keyup", (e) => {
  if (!e.shiftKey && gizmoSnapping) {
    gizmoSnapping = false;
    transform.setTranslationSnap(null);
    transform.setRotationSnap(null);
    transform.setScaleSnap(null);
    showGizmoToast("📐 Snap: OFF");
  }
});

// Toast para feedback visual del gizmo
let gizmoToastEl: HTMLElement | null = null;
let gizmoToastTimeout: ReturnType<typeof setTimeout> | null = null;

function showGizmoToast(msg: string) {
  if (!gizmoToastEl) {
    gizmoToastEl = document.createElement("div");
    gizmoToastEl.style.cssText = `
      position: fixed;
      bottom: 80px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(0,0,0,0.9);
      color: #fff;
      padding: 12px 24px;
      border-radius: 8px;
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
      font-size: 14px;
      font-weight: 500;
      z-index: 10000;
      pointer-events: none;
      transition: opacity 0.2s;
      border: 1px solid rgba(255,255,255,0.15);
      box-shadow: 0 8px 32px rgba(0,0,0,0.4);
    `;
    document.body.appendChild(gizmoToastEl);
  }
  gizmoToastEl.textContent = msg;
  gizmoToastEl.style.opacity = "1";
  if (gizmoToastTimeout) clearTimeout(gizmoToastTimeout);
  gizmoToastTimeout = setTimeout(() => {
    if (gizmoToastEl) gizmoToastEl.style.opacity = "0";
  }, 1000);
}

function updateToolButtons(mode: "translate" | "rotate" | "scale") {
  const btnMove = document.getElementById("btnToolMove");
  const btnRotate = document.getElementById("btnToolRotate");
  const btnScale = document.getElementById("btnToolScale");
  [btnMove, btnRotate, btnScale].forEach((b) => {
    b?.classList.remove("active");
  });
  if (mode === "translate") btnMove?.classList.add("active");
  if (mode === "rotate") btnRotate?.classList.add("active");
  if (mode === "scale") btnScale?.classList.add("active");
}

// Transform tool buttons (Move/Rotate/Scale) - click handlers
document.getElementById("btnToolMove")?.addEventListener("click", () => {
  transform.setMode("translate");
  updateToolButtons("translate");
  showGizmoToast("↔️ Move (W)");
});
document.getElementById("btnToolRotate")?.addEventListener("click", () => {
  transform.setMode("rotate");
  updateToolButtons("rotate");
  showGizmoToast("🔄 Rotate (E)");
});
document.getElementById("btnToolScale")?.addEventListener("click", () => {
  transform.setMode("scale");
  updateToolButtons("scale");
  showGizmoToast("↕️ Scale (R)");
});

// ========================================
// BOTONES DE ESCENA
// ========================================

document.getElementById("btnAddSphere")?.addEventListener("click", () => {
  const mesh = addSphere(scene);
  if (mesh) {
    setSelected(mesh, scene);
    refreshLayers(scene);
    refreshMaterialUI();
  }
});

document.getElementById("btnAddPlane")?.addEventListener("click", () => {
  const mesh = addPlane(scene);
  if (mesh) {
    setSelected(mesh, scene);
    refreshLayers(scene);
    refreshMaterialUI();
  }
});

document.getElementById("btnAddMetaballs")?.addEventListener("click", () => {
  const metaballs = addMetaballs(scene);
  if (metaballs) {
    setSelected(metaballs, scene);
    refreshLayers(scene);
    refreshMaterialUI();
  }
});

// ========================================
// GRADIENT LIQUID BUTTONS
// ========================================
document.getElementById("btnAddLiquidSunset")?.addEventListener("click", () => {
  const liquid = addLiquid(scene, "sunset");
  if (liquid) {
    setSelected(liquid, scene);
    refreshLayers(scene);
    refreshMaterialUI();
  }
});

document.getElementById("btnAddLiquidOcean")?.addEventListener("click", () => {
  const liquid = addLiquid(scene, "ocean");
  if (liquid) {
    setSelected(liquid, scene);
    refreshLayers(scene);
    refreshMaterialUI();
  }
});

document.getElementById("btnAddLiquidNeon")?.addEventListener("click", () => {
  const liquid = addLiquid(scene, "neon");
  if (liquid) {
    setSelected(liquid, scene);
    refreshLayers(scene);
    refreshMaterialUI();
  }
});

document.getElementById("btnAddLiquidAurora")?.addEventListener("click", () => {
  const liquid = addLiquid(scene, "aurora");
  if (liquid) {
    setSelected(liquid, scene);
    refreshLayers(scene);
    refreshMaterialUI();
  }
});

document.getElementById("btnAddGlassOrb")?.addEventListener("click", () => {
  const orb = addGlassOrb(scene);
  if (orb) {
    setSelected(orb, scene);
    refreshLayers(scene);
    refreshMaterialUI();
  }
});

document.getElementById("btnAddCube")?.addEventListener("click", () => {
  const mesh = addCube(scene);
  if (mesh) {
    setSelected(mesh, scene);
    refreshLayers(scene);
    refreshMaterialUI();
  }
});

document.getElementById("btnAddTorus")?.addEventListener("click", () => {
  const mesh = addTorus(scene);
  if (mesh) {
    setSelected(mesh, scene);
    refreshLayers(scene);
    refreshMaterialUI();
  }
});

document.getElementById("btnAddCylinder")?.addEventListener("click", () => {
  const mesh = addCylinder(scene);
  if (mesh) {
    setSelected(mesh, scene);
    refreshLayers(scene);
    refreshMaterialUI();
  }
});

document.getElementById("btnAddCone")?.addEventListener("click", () => {
  const mesh = addCone(scene);
  if (mesh) {
    setSelected(mesh, scene);
    refreshLayers(scene);
    refreshMaterialUI();
  }
});

document.getElementById("btnAddWaterDrop")?.addEventListener("click", () => {
  const mesh = addWaterDrop(scene);
  if (mesh) {
    setSelected(mesh, scene);
    refreshLayers(scene);
    refreshMaterialUI();
  }
});

document.getElementById("btnAddMercury")?.addEventListener("click", () => {
  const mesh = addMercuryBlob(scene);
  if (mesh) {
    setSelected(mesh, scene);
    refreshLayers(scene);
    refreshMaterialUI();
  }
});

document.getElementById("btnAddCrystal")?.addEventListener("click", () => {
  const mesh = addCrystal(scene);
  if (mesh) {
    setSelected(mesh, scene);
    refreshLayers(scene);
    refreshMaterialUI();
  }
});

document.getElementById("btnAddHologram")?.addEventListener("click", () => {
  const mesh = addHologram(scene);
  if (mesh) {
    setSelected(mesh, scene);
    refreshLayers(scene);
    refreshMaterialUI();
  }
});

document.getElementById("btnAddKnot")?.addEventListener("click", () => {
  const mesh = addKnot(scene);
  if (mesh) {
    setSelected(mesh, scene);
    refreshLayers(scene);
    refreshMaterialUI();
  }
});

document.getElementById("btnAddNeonRing")?.addEventListener("click", () => {
  const mesh = addNeonRing(scene);
  if (mesh) {
    setSelected(mesh, scene);
    refreshLayers(scene);
    refreshMaterialUI();
  }
});

document.getElementById("btnAddPlasma")?.addEventListener("click", () => {
  const mesh = addPlasmaSphere(scene);
  if (mesh) {
    setSelected(mesh, scene);
    refreshLayers(scene);
    refreshMaterialUI();
  }
});

document.getElementById("btnDelete")?.addEventListener("click", () => {
  deleteSelected(scene);
  refreshMaterialUI();
});

document.getElementById("btnFrame")?.addEventListener("click", () => {
  frameSelected(camera, orbit);
});

document.getElementById("btnPlayPause")?.addEventListener("click", () => {
  const { resize } = initResize(renderer, camera, composer, () => paused);
  togglePause(clock, dom.btnPlayPause, resize);
});

// ========================================
// BOTONES DE MATERIALES
// ========================================

document.getElementById("matChrome")?.addEventListener("click", () => {
  applyMaterialPreset(makeChrome);
  refreshMaterialUI();
});

document.getElementById("matGlass")?.addEventListener("click", () => {
  applyMaterialPreset(makeGlass);
  refreshMaterialUI();
});

document.getElementById("matIridescent")?.addEventListener("click", () => {
  applyMaterialPreset(makeIridescent);
  refreshMaterialUI();
});

// Liquid Glass Premium
document.getElementById("matLiquidSubtle")?.addEventListener("click", () => {
  applyMaterialPreset(makeLiquidGlassSubtle);
  refreshMaterialUI();
});

document.getElementById("matLiquidEditorial")?.addEventListener("click", () => {
  applyMaterialPreset(makeLiquidGlassEditorial);
  refreshMaterialUI();
});

document.getElementById("matLiquidAgro")?.addEventListener("click", () => {
  applyMaterialPreset(makeLiquidGlassAggressive);
  refreshMaterialUI();
});

// Líquidos
document.getElementById("matWater")?.addEventListener("click", () => {
  applyMaterialPreset(makeWater);
  refreshMaterialUI();
});

document.getElementById("matDeepWater")?.addEventListener("click", () => {
  applyMaterialPreset(makeDeepWater);
  refreshMaterialUI();
});

document.getElementById("matMercury")?.addEventListener("click", () => {
  applyMaterialPreset(makeMercury);
  refreshMaterialUI();
});

document.getElementById("matHoney")?.addEventListener("click", () => {
  applyMaterialPreset(makeHoney);
  refreshMaterialUI();
});

document.getElementById("matOil")?.addEventListener("click", () => {
  applyMaterialPreset(makeOil);
  refreshMaterialUI();
});

// Modernos
document.getElementById("matHolographic")?.addEventListener("click", () => {
  applyMaterialPreset(makeHolographic);
  refreshMaterialUI();
});

document.getElementById("matNeonGlow")?.addEventListener("click", () => {
  applyMaterialPreset(makeNeonGlow);
  refreshMaterialUI();
});

document.getElementById("matPlasma")?.addEventListener("click", () => {
  applyMaterialPreset(makePlasma);
  refreshMaterialUI();
});

document.getElementById("matCrystal")?.addEventListener("click", () => {
  applyMaterialPreset(makeCrystal);
  refreshMaterialUI();
});

// Metálicos
document.getElementById("matGold")?.addEventListener("click", () => {
  applyMaterialPreset(makeGold);
  refreshMaterialUI();
});

document.getElementById("matRoseGold")?.addEventListener("click", () => {
  applyMaterialPreset(makeRoseGold);
  refreshMaterialUI();
});

document.getElementById("matCopper")?.addEventListener("click", () => {
  applyMaterialPreset(makeCopper);
  refreshMaterialUI();
});

document.getElementById("matObsidian")?.addEventListener("click", () => {
  applyMaterialPreset(makeObsidian);
  refreshMaterialUI();
});

// Especiales
document.getElementById("matPearl")?.addEventListener("click", () => {
  applyMaterialPreset(makePearl);
  refreshMaterialUI();
});

document.getElementById("matVelvet")?.addEventListener("click", () => {
  applyMaterialPreset(makeVelvet);
  refreshMaterialUI();
});

document.getElementById("matCeramic")?.addEventListener("click", () => {
  applyMaterialPreset(makeCeramic);
  refreshMaterialUI();
});

document.getElementById("matFrostedGlass")?.addEventListener("click", () => {
  applyMaterialPreset(makeFrostedGlass);
  refreshMaterialUI();
});

// ========================================
// SCENE PRESETS
// ========================================

document.getElementById("sceneStudio")?.addEventListener("click", () => {
  applyScenePreset(scene, "studio");
});

document.getElementById("sceneSunset")?.addEventListener("click", () => {
  applyScenePreset(scene, "sunset");
});

document.getElementById("sceneNight")?.addEventListener("click", () => {
  applyScenePreset(scene, "night");
});

document.getElementById("sceneUnderwater")?.addEventListener("click", () => {
  applyScenePreset(scene, "underwater");
});

document.getElementById("sceneNeon")?.addEventListener("click", () => {
  applyScenePreset(scene, "neon");
});

document.getElementById("sceneMinimal")?.addEventListener("click", () => {
  applyScenePreset(scene, "minimal");
});

// ========================================
// COLOR PICKERS
// ========================================

dom.bgColorEl?.addEventListener("input", () => {
  const color = new THREE.Color(dom.bgColorEl.value);
  scene.background = color;
  if (ground?.material) {
    (ground.material as THREE.MeshStandardMaterial).color.copy(color);
  }
});

// ========================================
// PRESETS
// ========================================

const GLOBAL_PRESET_KEY = "eterlab_global_presets";
const OBJ_PRESET_KEY = "eterlab_obj_presets";

const presetNameInput = document.getElementById("presetName") as HTMLInputElement | null;
const presetList = document.getElementById("presetList") as HTMLSelectElement | null;
const objPresetNameInput = document.getElementById("objPresetName") as HTMLInputElement | null;
const objPresetList = document.getElementById("objPresetList") as HTMLSelectElement | null;

const btnPresetSave = document.getElementById("btnPresetSave");
const btnPresetLoad = document.getElementById("btnPresetLoad");
const btnPresetDelete = document.getElementById("btnPresetDelete");
const btnObjPresetSave = document.getElementById("btnObjPresetSave");
const btnObjPresetLoad = document.getElementById("btnObjPresetLoad");
const btnObjPresetDelete = document.getElementById("btnObjPresetDelete");

function updatePresetLists() {
  // Global presets
  if (presetList) {
    const globalPresets = getStore(GLOBAL_PRESET_KEY);
    presetList.innerHTML = "";
    Object.keys(globalPresets).forEach((name) => {
      const opt = document.createElement("option");
      opt.value = name;
      opt.textContent = name;
      presetList.appendChild(opt);
    });
  }

  // Object presets
  if (objPresetList) {
    const objPresets = getStore(OBJ_PRESET_KEY);
    objPresetList.innerHTML = "";
    Object.keys(objPresets).forEach((name) => {
      const opt = document.createElement("option");
      opt.value = name;
      opt.textContent = name;
      objPresetList.appendChild(opt);
    });
  }
}

btnPresetSave?.addEventListener("click", () => {
  const name = presetNameInput?.value?.trim();
  if (!name) {
    alert("Ingresa un nombre para el preset");
    return;
  }

  const sceneData = {
    background: (scene.background as THREE.Color)?.getHexString() || "000000",
    objects: [] as any[],
  };

  scene.children.forEach((child) => {
    if (child.userData._rootSelectable) {
      sceneData.objects.push(
        serializeRootObject(child, deform, firstPhysicalMaterial, MarchingCubes),
      );
    }
  });

  const globalPresets = getStore(GLOBAL_PRESET_KEY);
  globalPresets[name] = sceneData;
  setStore(GLOBAL_PRESET_KEY, globalPresets);

  updatePresetLists();
  console.log("💾 Global preset guardado:", name);
});

btnPresetLoad?.addEventListener("click", () => {
  const name = presetList?.value;
  if (!name) return;

  const globalPresets = getStore(GLOBAL_PRESET_KEY);
  const sceneData = globalPresets[name];
  if (!sceneData) return;

  // Clear scene
  clearSceneObjects(
    () => getSelectableRoots(scene),
    transform,
    scene,
    dom.selName,
    () => applySolo(scene, null),
  );

  // Apply background
  if (sceneData.background) {
    scene.background = new THREE.Color("#" + sceneData.background);
    if (dom.bgColorEl) dom.bgColorEl.value = "#" + sceneData.background;
  }

  refreshLayers(scene);
  refreshMaterialUI();
  console.log("📂 Global preset cargado:", name);
});

btnPresetDelete?.addEventListener("click", () => {
  const name = presetList?.value;
  if (!name) return;

  if (!confirm(`¿Eliminar preset "${name}"?`)) return;

  const globalPresets = getStore(GLOBAL_PRESET_KEY);
  delete globalPresets[name];
  setStore(GLOBAL_PRESET_KEY, globalPresets);

  updatePresetLists();
  console.log("🗑️ Global preset eliminado:", name);
});

btnObjPresetSave?.addEventListener("click", () => {
  if (!selected) {
    alert("Selecciona un objeto primero");
    return;
  }

  const name = objPresetNameInput?.value?.trim();
  if (!name) {
    alert("Ingresa un nombre para el preset");
    return;
  }

  const objData = serializeRootObject(selected, deform, firstPhysicalMaterial, MarchingCubes);

  const objPresets = getStore(OBJ_PRESET_KEY);
  objPresets[name] = objData;
  setStore(OBJ_PRESET_KEY, objPresets);

  updatePresetLists();
  console.log("💾 Object preset guardado:", name);
});

btnObjPresetLoad?.addEventListener("click", () => {
  if (!selected) {
    alert("Selecciona un objeto primero");
    return;
  }

  const name = objPresetList?.value;
  if (!name) return;

  const objPresets = getStore(OBJ_PRESET_KEY);
  const objData = objPresets[name];
  if (!objData) return;

  selected.position.fromArray(objData.position);
  selected.rotation.set(objData.rotation[0], objData.rotation[1], objData.rotation[2]);
  selected.scale.fromArray(objData.scale);

  if (objData.material) {
    const m = firstPhysicalMaterial(selected);
    if (m) applySerializedMaterial(m, objData.material);
  }

  refreshMaterialUI();
  console.log("📂 Object preset cargado:", name);
});

btnObjPresetDelete?.addEventListener("click", () => {
  const name = objPresetList?.value;
  if (!name) return;

  if (!confirm(`¿Eliminar preset "${name}"?`)) return;

  const objPresets = getStore(OBJ_PRESET_KEY);
  delete objPresets[name];
  setStore(OBJ_PRESET_KEY, objPresets);

  updatePresetLists();
  console.log("🗑️ Object preset eliminado:", name);
});

updatePresetLists();

// ========================================
// EXPORT
// ========================================

let mediaRecorder: MediaRecorder | null = null;
let recordedChunks: Blob[] = [];

function findButtonByText(text: string): HTMLElement | null {
  const buttons = document.querySelectorAll("button, .btn");
  for (const btn of buttons) {
    if (btn.textContent?.includes(text)) {
      return btn as HTMLElement;
    }
  }
  return null;
}

const btnExportPNG = findButtonByText("Export PNG") || document.getElementById("btnExportPNG");
btnExportPNG?.addEventListener("click", () => {
  composer.render();

  dom.canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.download = `eter-3d-${Date.now()}.png`;
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 100);
    console.log("✅ PNG exportado");
  }, "image/png");
});

const btnRecord = findButtonByText("Record") || document.getElementById("btnRecord");
btnRecord?.addEventListener("click", () => {
  try {
    recordedChunks = [];
    const stream = dom.canvas.captureStream(60);

    const options: any = { videoBitsPerSecond: 8000000 };

    if (MediaRecorder.isTypeSupported("video/webm;codecs=vp9")) {
      options.mimeType = "video/webm;codecs=vp9";
    } else if (MediaRecorder.isTypeSupported("video/webm;codecs=vp8")) {
      options.mimeType = "video/webm;codecs=vp8";
    } else {
      options.mimeType = "video/webm";
    }

    mediaRecorder = new MediaRecorder(stream, options);

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) recordedChunks.push(e.data);
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.download = `eter-3d-${Date.now()}.webm`;
      link.href = url;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 100);
      recordedChunks = [];
    };

    mediaRecorder.start(100);

    if (btnRecord) {
      btnRecord.style.background = "#ccc";
      btnRecord.style.opacity = "0.5";
    }

    console.log("🎥 Grabando...");
  } catch (error) {
    console.error("❌", error);
    alert("Error: Tu navegador no soporta grabación de video.");
  }
});

const btnStop = findButtonByText("Stop") || document.getElementById("btnStop");
btnStop?.addEventListener("click", () => {
  if (mediaRecorder && mediaRecorder.state !== "inactive") {
    mediaRecorder.stop();

    if (btnRecord) {
      btnRecord.style.background = "";
      btnRecord.style.opacity = "";
    }

    console.log("⏹️ Grabación detenida");
  }
});

const btnExportGLB = findButtonByText("Export GLB") || document.getElementById("btnExportGLB");
btnExportGLB?.addEventListener("click", async () => {
  try {
    const { GLTFExporter } = await import("three/addons/exporters/GLTFExporter.js");

    const exportGroup = new THREE.Group();

    scene.children.forEach((child) => {
      if (child.userData._rootSelectable && child.userData.visible !== false) {
        if (child instanceof MarchingCubes) {
          const geom = child.geometry.clone();
          const mat = Array.isArray(child.material)
            ? child.material[0].clone()
            : child.material.clone();
          const mesh = new THREE.Mesh(geom, mat);
          mesh.position.copy(child.position);
          mesh.rotation.copy(child.rotation);
          mesh.scale.copy(child.scale);
          mesh.name = child.name || "Metaballs";
          exportGroup.add(mesh);
        } else {
          exportGroup.add(child.clone(true));
        }
      }
    });

    if (exportGroup.children.length === 0) {
      alert("No hay objetos para exportar");
      return;
    }

    const exporter = new GLTFExporter();
    exporter.parse(
      exportGroup,
      (result) => {
        const blob = new Blob([result as ArrayBuffer], { type: "application/octet-stream" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.download = `eter-3d-${Date.now()}.glb`;
        link.href = url;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 100);
        console.log("✅ GLB exportado");
      },
      (error) => console.error("❌", error),
      { binary: true },
    );
  } catch (error) {
    console.error("❌", error);
  }
});

// ========================================
// RESIZE
// ========================================

const { resize } = initResize(renderer, camera, composer, () => paused);
window.addEventListener("resize", resize);
resize();

// ========================================
// UI SLIDERS
// ========================================

initSidebarToggle();
initCollapsibleSections();
refreshMaterialUI();
refreshDeformUI();
refreshPostUI();
refreshBGUI();
refreshRenderUI();

// ========================================
// CONTENIDO INICIAL
// ========================================

// No initial metaballs placed on load — start with empty scene/background only

// ========================================

const fileImageInput = document.getElementById("fileImage") as HTMLInputElement;
if (fileImageInput) {
  setupImageImport(scene, fileImageInput, () => frameSelected(camera, orbit));
  console.log("📷 Image import habilitado");
}

const fileNormalMapInput = document.getElementById("fileImageNormal") as HTMLInputElement;
let lastNormalMapMesh: THREE.Mesh | null = null;
const normalMapOptions = {
  strength: 1.0,
  blur: 1,
  invertR: false,
  invertG: false,
  useDisplacement: true,
  displacementScale: 0.3,
};
if (fileNormalMapInput) {
  setupNormalMapImport(
    scene,
    fileNormalMapInput,
    () => {
      frameSelected(camera, orbit);
      // Guardar referencia al último mesh creado
      lastNormalMapMesh =
        getSelectableRoots(scene)
          .filter(isMesh)
          .find((m) => m.userData._hasNormalMap) || null;
    },
    () => normalMapOptions,
  );
  console.log("🟣 Normal map import habilitado");
}

// Sliders para normal map
const normalStrengthSlider = document.getElementById("normalStrength") as HTMLInputElement;
const normalStrengthVal = document.getElementById("normalStrengthVal");
const dispScaleSlider = document.getElementById("dispScale") as HTMLInputElement;
const dispScaleVal = document.getElementById("dispScaleVal");

if (normalStrengthSlider && normalStrengthVal) {
  normalStrengthSlider.addEventListener("input", () => {
    normalMapOptions.strength = parseFloat(normalStrengthSlider.value);
    normalStrengthVal.textContent = normalStrengthSlider.value;
    if (lastNormalMapMesh) {
      import("./core/normalMapGenerator").then((mod) => {
        mod.updateNormalMapOptions(lastNormalMapMesh!, { strength: normalMapOptions.strength });
      });
    }
  });
}
if (dispScaleSlider && dispScaleVal) {
  dispScaleSlider.addEventListener("input", () => {
    normalMapOptions.displacementScale = parseFloat(dispScaleSlider.value);
    dispScaleVal.textContent = dispScaleSlider.value;
    if (lastNormalMapMesh) {
      import("./core/normalMapGenerator").then((mod) => {
        mod.updateNormalMapOptions(lastNormalMapMesh!, {
          displacementScale: normalMapOptions.displacementScale,
        });
      });
    }
  });
}

// ========================================
// LIQUID DRAWING SYSTEM
// ========================================

const drawPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const liquidDrawing = initLiquidDrawing(dom.canvas, camera, scene, () => {
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  drawPlane.setFromNormalAndCoplanarPoint(dir.negate(), new THREE.Vector3(0, 1, 0));
  return drawPlane;
});

const btnLiquidToggle = document.getElementById("btnLiquidToggle");
btnLiquidToggle?.addEventListener("click", () => {
  if (liquidDrawing.isActive()) {
    liquidDrawing.stopDrawing();
    btnLiquidToggle.textContent = "🎨 Draw: OFF";
    btnLiquidToggle.style.background = "";
    orbit.enabled = true;
  } else {
    liquidDrawing.startDrawing();
    btnLiquidToggle.textContent = "🎨 Draw: ON";
    btnLiquidToggle.style.background = "#4a4";
    orbit.enabled = false;
  }
});

document.getElementById("liquidTypeSelect")?.addEventListener("change", (e) => {
  const type = (e.target as HTMLSelectElement).value as
    | "water"
    | "mercury"
    | "honey"
    | "oil"
    | "plasma";
  setLiquidType(type);
  console.log(`💧 Liquid type: ${type}`);
});

document.getElementById("btnLiquidMerge")?.addEventListener("click", () => {
  const merged = liquidDrawing.mergeDrops();
  if (merged) {
    console.log("🔗 Drops merged");
  }
});

document.getElementById("btnLiquidClear")?.addEventListener("click", () => {
  liquidDrawing.clearDrops();
  console.log("🗑️ Drops cleared");
});

// ========================================
// LIQUID RIBBON SYSTEM
// ========================================

const ribbon = new LiquidRibbon(scene, camera, dom.canvas, () => {
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  drawPlane.setFromNormalAndCoplanarPoint(dir.negate(), new THREE.Vector3(0, 1, 0));
  return drawPlane;
});

let ribbonActive = false;
let isDrawingRibbon = false;

// Botón toggle ribbon
const btnRibbonToggle = document.getElementById("btnRibbonToggle");
btnRibbonToggle?.addEventListener("click", () => {
  ribbonActive = !ribbonActive;
  if (ribbonActive) {
    btnRibbonToggle.textContent = "🌊 Ribbon: ON";
    btnRibbonToggle.style.background = "#4a4";
    orbit.enabled = false;
  } else {
    btnRibbonToggle.textContent = "🌊 Ribbon: OFF";
    btnRibbonToggle.style.background = "";
    orbit.enabled = true;
    if (isDrawingRibbon) {
      ribbon.stopDrawing();
      isDrawingRibbon = false;
    }
  }
});

// Botón clear - elimina TODOS los ribbons
document.getElementById("btnRibbonClear")?.addEventListener("click", () => {
  ribbon.clearAll();
  refreshLayers(scene);
  console.log("🗑️ All ribbons cleared");
});

// Botón export
document.getElementById("btnRibbonExport")?.addEventListener("click", () => {
  const json = ribbon.exportJSON();
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "liquid-ribbon.json";
  a.click();
  URL.revokeObjectURL(url);
  console.log("💾 Ribbon exported");
});

// Botón import
document.getElementById("btnRibbonImport")?.addEventListener("click", () => {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "application/json";
  input.onchange = (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const json = ev.target?.result as string;
        ribbon.importJSON(json);
        refreshLayers(scene);
        console.log("📂 Ribbon imported");
      };
      reader.readAsText(file);
    }
  };
  input.click();
});

// Sliders
const ribbonRadiusEl = document.getElementById("ribbonRadius") as HTMLInputElement;
const ribbonRadiusVal = document.getElementById("ribbonRadiusVal");
ribbonRadiusEl?.addEventListener("input", () => {
  const val = parseFloat(ribbonRadiusEl.value);
  if (ribbonRadiusVal) ribbonRadiusVal.textContent = val.toFixed(2);
  ribbon.setParams({ radius: val });
});

const ribbonTensionEl = document.getElementById("ribbonTension") as HTMLInputElement;
const ribbonTensionVal = document.getElementById("ribbonTensionVal");
ribbonTensionEl?.addEventListener("input", () => {
  const val = parseFloat(ribbonTensionEl.value);
  if (ribbonTensionVal) ribbonTensionVal.textContent = val.toFixed(2);
  ribbon.setParams({ tension: val });
});

// Material selector buttons
const materialButtons = document.querySelectorAll("[data-mat]");
materialButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    // Remove active from all
    materialButtons.forEach((b) => {
      b.classList.remove("active");
    });
    // Add active to clicked
    btn.classList.add("active");
    // Set material type
    const matType = btn.getAttribute("data-mat") as
      | "glass"
      | "water"
      | "metal"
      | "chrome"
      | "bubble"
      | "candy"
      | "lava"
      | "neon";
    ribbon.setMaterialType(matType);
  });
});

// Normal Map type selector
const normalMapButtons = document.querySelectorAll("[data-nm]");
normalMapButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    // Remove active from all
    normalMapButtons.forEach((b) => {
      b.classList.remove("active");
    });
    // Add active to clicked
    btn.classList.add("active");
    // Set normal map type
    const nmType = btn.getAttribute("data-nm") as "ripple" | "noise" | "scratches" | "bumps";
    ribbon.setNormalMapType(nmType);
  });
});

// Auto-Loop toggle
const btnAutoLoop = document.getElementById("btnAutoLoop");
let autoLoopEnabled = true;
btnAutoLoop?.addEventListener("click", () => {
  autoLoopEnabled = !autoLoopEnabled;
  ribbon.setAutoLoop(autoLoopEnabled);
  btnAutoLoop.textContent = autoLoopEnabled ? "🔗 Auto-Loop: ON" : "🔗 Auto-Loop: OFF";
  btnAutoLoop.classList.toggle("active", autoLoopEnabled);
});

// Eventos de pointer para dibujar ribbon
dom.canvas.addEventListener(
  "pointerdown",
  (e) => {
    if (!ribbonActive) return;
    if (e.button !== 0) return;
    if (e.altKey) return;

    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();

    isDrawingRibbon = true;
    ribbon.startDrawing();
    ribbon.addPoint(e.clientX, e.clientY);

    console.log("🌊 Liquid Ribbon: Drawing started");
  },
  { capture: true },
);

dom.canvas.addEventListener(
  "pointermove",
  (e) => {
    if (!isDrawingRibbon || !ribbonActive) return;

    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();

    ribbon.addPoint(e.clientX, e.clientY);
  },
  { capture: true },
);

dom.canvas.addEventListener(
  "pointerup",
  (e) => {
    if (!isDrawingRibbon) return;

    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();

    isDrawingRibbon = false;
    ribbon.stopDrawing();
    refreshLayers(scene);

    console.log("🌊 Liquid Ribbon: Drawing finished");
  },
  { capture: true },
);

dom.canvas.addEventListener(
  "pointercancel",
  () => {
    if (!isDrawingRibbon) return;
    isDrawingRibbon = false;
    ribbon.stopDrawing();
  },
  { capture: true },
);

dom.canvas.style.pointerEvents = "auto";

console.log('🌊 Liquid Ribbon ready - Click "Ribbon: ON" y mantén presionado mientras dibujas');

// ========================================
// OBJECT DRAGGING (Alt+Click)
// ========================================

initObjectDragging(
  dom.canvas,
  camera,
  scene,
  orbit,
  () => selected,
  () => (transform as any).dragging,
);

console.log("🖱️ Alt+Click para arrastrar objetos");

// ========================================
// ANIMATION LOOP
// ========================================

function animate() {
  orbit.update();

  const t = paused ? frozenTime : clock.getElapsedTime();
  const deltaTime = clock.getDelta();

  if (grainPass?.uniforms?.uTime) {
    grainPass.uniforms.uTime.value = t;
  }

  updateDeformUniforms(t, scene, deform);
  updateMetaballs(t, scene);

  // Actualizar animación de liquid ribbon
  ribbon.update(deltaTime);

  // Actualizar LOD de objetos según distancia y selección
  updateSceneLOD(scene, camera, selected);

  composer.render();
  requestAnimationFrame(animate);
}

animate();

// ========================================
// READY
// ========================================

console.log("%c✅ READY", "background: #222; color: #0f0; font-weight: bold; padding: 4px");
console.log("Quality shortcuts: Ctrl+1 (Low), Ctrl+2 (Med), Ctrl+3 (High), Ctrl+4 (Ultra)");
console.log("Run getQualityInfo() in console for current settings");
