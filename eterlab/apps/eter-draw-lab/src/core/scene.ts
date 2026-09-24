// @ts-nocheck — TODO: remove (needs Three.js type guards)
// eter-draw-lab — Three.js renderer, scene, camera, lights, environment, controls, post-processing

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { TransformControls } from "three/addons/controls/TransformControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { BokehPass } from "three/addons/postprocessing/BokehPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { FXAAShader } from "three/addons/shaders/FXAAShader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { canvas, bgColorEl } from "../ui/dom";

// ── Renderer ──────────────────────────────────────
export const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
  preserveDrawingBuffer: true,
  powerPreference: "high-performance",
});
renderer.setPixelRatio(Math.min(2.5, window.devicePixelRatio || 1));
renderer.setSize(1, 1, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// ── Scene ─────────────────────────────────────────
export const scene = new THREE.Scene();
scene.background = new THREE.Color(bgColorEl.value);

// ── Camera ────────────────────────────────────────
export const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 500);
camera.position.set(2.6, 1.6, 3.3);

// ── Environment ───────────────────────────────────
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

// ── Lights (studio 3-point + ambient) ─────────────
export const key = new THREE.DirectionalLight(0xffffff, 2.0);
key.position.set(3.5, 4.5, 2.5);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.near = 0.5;
key.shadow.camera.far = 30;
key.shadow.camera.left = -8;
key.shadow.camera.right = 8;
key.shadow.camera.top = 8;
key.shadow.camera.bottom = -8;

export const fill = new THREE.DirectionalLight(0xffffff, 0.9);
fill.position.set(-3.5, 2.2, -2.2);

export const rim = new THREE.DirectionalLight(0xffffff, 0.8);
rim.position.set(0.0, 3.5, -4.5);

export const amb = new THREE.AmbientLight(0xffffff, 0.12);

scene.add(key, fill, rim, amb);

// ── Shadow catcher ────────────────────────────────
export const shadowCatcherMat = new THREE.ShadowMaterial({ opacity: 0.55 });
export const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), shadowCatcherMat);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -1.1;
floor.receiveShadow = true;
floor.name = "ShadowCatcher";
floor.userData._neverSelect = true;
scene.add(floor);

// ── Back plate ────────────────────────────────────
export const backPlate = new THREE.Mesh(
  new THREE.PlaneGeometry(40, 20),
  new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }),
);
backPlate.position.set(0, 5, -10);
backPlate.userData._neverSelect = true;
scene.add(backPlate);

// ── Controls ──────────────────────────────────────
export const orbit = new OrbitControls(camera, canvas);
orbit.enableDamping = true;

export const transform = new TransformControls(camera, canvas);
scene.add(transform.getHelper());
transform.addEventListener("dragging-changed", (e) => (orbit.enabled = !e.value));

// ── Post-processing ───────────────────────────────
export const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

export const dof = { focus: 7.0, aperture: 0.0022, maxblur: 0.008 };
export const bokehPass = new BokehPass(scene, camera, {
  focus: dof.focus,
  aperture: dof.aperture,
  maxblur: dof.maxblur,
});
composer.addPass(bokehPass);

export const fxaaPass = new ShaderPass(FXAAShader);
composer.addPass(fxaaPass);
