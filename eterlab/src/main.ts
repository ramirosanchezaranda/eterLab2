
   // -------------------------
    // Initial content
    // BLOQUE: Inicialización de contenido por defecto
    // Qué hace: Aplica fondo, añade metaballs, refresca UI y centra cámara
    // Destino Vite: src/main.ts
    //
import { applyBG } from "../apps/eter-web3d-editor/src/ui/background";
import { addMetaballs } from "../apps/eter-web3d-editor/src/core/metaballs";
import { refreshLayers } from "../apps/eter-web3d-editor/src/ui/layers";
import { refreshAllUI } from "../apps/eter-web3d-editor/src/ui/refresh";
import { frameSelected } from "../apps/eter-web3d-editor/src/core/camera";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { selected } from "../apps/eter-web3d-editor/src/core/selection";
import { createScene } from "../apps/eter-web3d-editor/src/core/scene";
import { createRenderer } from "../apps/eter-web3d-editor/src/core/renderer";
import { createCamera } from "../apps/eter-web3d-editor/src/core/camera";
import { presetKey, objPresetKey, presetListEl, objPresetListEl } from "../apps/eter-web3d-editor/src/ui/dom";
import * as THREE from "three";

// Inicialización de instancias principales
const renderer = createRenderer(document.getElementById("c") as HTMLCanvasElement);
const scene = createScene((document.getElementById("bgColor") as HTMLInputElement)?.value || "#000", renderer);

const camera = createCamera();
const orbit = new OrbitControls(camera, document.getElementById("c") as HTMLCanvasElement);
orbit.enableDamping = true;

// Acceso a ground y luces desde la escena (ver createScene)
const ground = (scene as any)._ground as THREE.Mesh;
const { keyL, fillL, ambL } = (scene as any)._lights as { keyL: THREE.DirectionalLight, fillL: THREE.DirectionalLight, ambL: THREE.AmbientLight };

applyBG(scene, ground, keyL, fillL, ambL, renderer);
addMetaballs(scene);
refreshLayers(scene);
refreshAllUI(scene, ground, keyL, fillL, ambL, renderer, presetKey, objPresetKey, presetListEl, objPresetListEl);
frameSelected(selected, camera, orbit);