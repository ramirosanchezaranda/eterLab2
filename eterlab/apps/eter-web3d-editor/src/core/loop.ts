import * as THREE from "three";
import { MarchingCubes } from "three/addons/objects/MarchingCubes.js";

export const clock = new THREE.Clock();
export let paused = false;
export let frozenTime = 0;

export function togglePause(
  clock: THREE.Clock,
  btnPlayPause: HTMLElement | null,
  resize?: () => void,
) {
  paused = !paused;
  if (paused) {
    frozenTime = clock.getElapsedTime();
    if (btnPlayPause) btnPlayPause.textContent = "▶";
  } else {
    if (btnPlayPause) btnPlayPause.textContent = "⏸";
  }
  if (resize) resize();
}

export function updateDeformUniforms(t: number, scene: THREE.Scene, deform: any) {
  scene.traverse((obj: any) => {
    if (
      obj.isMesh &&
      obj.material &&
      obj.material.userData?.deformEnabled &&
      obj.material.onBeforeCompile?.deformPatched
    ) {
      const uniforms = obj.material.userData.deformUniforms;
      if (uniforms) {
        uniforms.uTime.value = t;
        uniforms.uAmount.value = deform.amount;
        uniforms.uScale.value = deform.scale;
        uniforms.uSpeed.value = deform.speed;
      }
    }
  });
}

export function updateMetaballs(t: number, scene: THREE.Scene) {
  scene.traverse((obj: any) => {
    // Animar cualquier MarchingCubes relevante (Metaballs/Liquid)
    const isTarget =
      obj instanceof MarchingCubes &&
      (obj.name === "Metaballs" ||
        obj.name === "Liquid" ||
        String(obj.name || "")
          .toLowerCase()
          .includes("metaball") ||
        String(obj.name || "")
          .toLowerCase()
          .includes("liquid") ||
        obj.userData?._isLiquid === true ||
        obj.userData?._isMetaballs === true);

    if (isTarget) {
      obj.reset();

      // ✅ Inicializar balls si no existen
      if (
        !obj.userData.balls ||
        !Array.isArray(obj.userData.balls) ||
        obj.userData.balls.length === 0
      ) {
        obj.userData.balls = [
          { x: 0, y: 0.3, z: 0, strength: 1.2, subtract: 10 },
          { x: 0.4, y: 0, z: 0.2, strength: 0.8, subtract: 10 },
          { x: -0.3, y: 0.1, z: -0.2, strength: 0.9, subtract: 10 },
        ];
      }

      const balls = obj.userData.balls;

      // Animación suave de las bolas
      balls.forEach((ball: any, i: number) => {
        // Normalizar propiedades posibles (soporta formatos {x,y,z,strength,subtract} y {x,y,z,r})
        if (typeof ball.x !== "number") ball.x = 0;
        if (typeof ball.y !== "number") ball.y = 0;
        if (typeof ball.z !== "number") ball.z = 0;

        const phase = i * 2.0;
        const x = ball.x + Math.sin(t * 0.5 + phase) * 0.15;
        const y = ball.y + Math.cos(t * 0.7 + phase + 1) * 0.12;
        const z = ball.z + Math.sin(t * 0.6 + phase + 2) * 0.15;

        // Si la bola usa 'r' (radio) en la data, usarlo directamente como 'strength' y subtract por defecto (12)
        if (typeof ball.r === "number") {
          obj.addBall(x, y, z, ball.r, 12);
        } else {
          const strength = typeof ball.strength === "number" ? ball.strength : 1.0;
          const subtract = typeof ball.subtract === "number" ? ball.subtract : 10;
          obj.addBall(x, y, z, strength, subtract);
        }
      });

      // ✅ CRÍTICO: MarchingCubes necesita update() para polygonize y generar geometría
      // (en el HTML original se llamaba explícitamente). Sin esto, puede quedar vacío.
      if (typeof obj.update === "function") obj.update();

      // MarchingCubes.update() ya escribe normales; evitar recomputar cada frame (caro).

      // ✅ Actualizar shader de gradiente si existe
      const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      if (mat?.userData?.shader?.uniforms?.uTime) {
        mat.userData.shader.uniforms.uTime.value = t;
      }
    }
  });
}
