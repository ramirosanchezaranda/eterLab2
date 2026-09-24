// ── Metaballs (Marching Cubes) ──

import type * as THREE from "three";
import { MarchingCubes } from "three/addons/objects/MarchingCubes.js";

import { scene } from "./scene";
import { makeIridescent } from "./materials";
import { appState } from "../state/app";
import { setSelected, refreshLayers } from "./objects.ts";

function randomBalls(count = 6) {
  const balls = [] as Array<{ x: number; y: number; z: number; r: number }>;
  for (let i = 0; i < count; i++) {
    balls.push({
      x: 0.25 + Math.random() * 0.5,
      y: 0.25 + Math.random() * 0.5,
      z: 0.25 + Math.random() * 0.5,
      r: 0.34 + Math.random() * 0.34,
    });
  }
  return balls;
}

export function addMetaballs(): MarchingCubes {
  const mat = makeIridescent();
  const mc = new MarchingCubes(64, mat, true, true);
  mc.scale.set(1.35, 1.35, 1.35);
  mc.name = "Metaballs";
  mc.userData._rootSelectable = true;
  mc.userData.visible = true;
  mc.userData.locked = false;
  mc.isolation = 70;
  mc.userData.balls = randomBalls(6);
  scene.add(mc);
  setSelected(mc);
  refreshLayers();
  return mc;
}

export function reseedMetaballs(selected: THREE.Object3D | null): void {
  if (selected instanceof MarchingCubes) {
    selected.userData.balls = randomBalls(6);
  }
}

export function updateMetaballs(t: number): void {
  if (appState.paused) return;
  scene.traverse((o: any) => {
    if (o instanceof MarchingCubes) {
      const tt = t * 0.35;
      o.reset();
      const balls = o.userData.balls || [];
      for (let i = 0; i < balls.length; i++) {
        const b = balls[i];
        const x = b.x + 0.08 * Math.sin(tt + i * 1.3);
        const y = b.y + 0.08 * Math.cos(tt * 1.1 + i * 1.7);
        const z = b.z + 0.08 * Math.sin(tt * 0.9 + i * 2.1);
        o.addBall(x, y, z, b.r, 12);
      }
      o.update();
    }
  });
}
