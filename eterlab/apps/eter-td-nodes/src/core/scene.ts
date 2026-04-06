// ── Scene, renderer, camera, controls ──

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { TransformControls } from "three/addons/controls/TransformControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

import { canvas } from "../ui/dom";

export const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
  powerPreference: "high-performance",
  preserveDrawingBuffer: false,
});
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
renderer.setClearColor(0x000000, 1);

export const isWebGL2 = renderer.capabilities.isWebGL2;
const hasHalfFloat =
  renderer.capabilities.isWebGL2 || renderer.extensions.has("OES_texture_half_float");
export const HDRType = hasHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType;

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(50, 1, 0.01, 200);
camera.position.set(0.0, 0.6, 4.0);

export const orbit = new OrbitControls(camera, canvas);
orbit.enableDamping = true;
orbit.dampingFactor = 0.06;

export const transform = new TransformControls(camera, canvas);
transform.visible = true;
scene.add(transform);
transform.addEventListener("dragging-changed", (e) => {
  orbit.enabled = !e.value;
});

const keyL = new THREE.DirectionalLight(0xffffff, 1.1);
keyL.position.set(3, 4, 2);
const fillL = new THREE.DirectionalLight(0xffffff, 0.35);
fillL.position.set(-3, 2, -2);
const ambL = new THREE.AmbientLight(0xffffff, 0.15);
scene.add(keyL, fillL, ambL);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

export const raycaster = new THREE.Raycaster();
export const mouseNDC = new THREE.Vector2();
