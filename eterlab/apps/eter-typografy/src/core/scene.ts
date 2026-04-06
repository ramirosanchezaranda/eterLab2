// ── Scene setup ──

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { TransformControls } from "three/addons/controls/TransformControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

import { canvas, bgColorEl } from "../ui/dom";

export const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
  preserveDrawingBuffer: true,
  powerPreference: "high-performance",
});
renderer.setPixelRatio(Math.min(2.5, window.devicePixelRatio || 1));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

export const scene = new THREE.Scene();
scene.background = new THREE.Color(bgColorEl.value);

export const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 400);
camera.position.set(2.4, 1.6, 3.2);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

export const keyL = new THREE.DirectionalLight(0xffffff, 1.4);
keyL.position.set(3, 4, 2);
export const fillL = new THREE.DirectionalLight(0xffffff, 0.7);
fillL.position.set(-3, 2, -2);
export const ambL = new THREE.AmbientLight(0xffffff, 0.25);
scene.add(keyL, fillL, ambL);

export const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 60),
  new THREE.MeshStandardMaterial({
    color: new THREE.Color(bgColorEl.value),
    roughness: 1,
    metalness: 0,
  }),
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -1.1;
ground.userData._neverSelect = true;
scene.add(ground);

export const orbit = new OrbitControls(camera, canvas);
orbit.enableDamping = true;

export const transform = new TransformControls(camera, canvas);
(scene as unknown as THREE.Object3D).add(transform as unknown as THREE.Object3D);
transform.addEventListener("dragging-changed", (e) => {
  orbit.enabled = !e.value;
});
