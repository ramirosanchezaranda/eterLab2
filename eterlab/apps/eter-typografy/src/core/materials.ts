// ── Material presets y liquid glass ──

import * as THREE from "three";
import { appState } from "../state/app";

export function makeChrome(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 1.0,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.6,
  });
}

export function makeGlass(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.0,
    roughness: 0.06,
    transmission: 1.0,
    thickness: 0.7,
    ior: 1.35,
    envMapIntensity: 1.6,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
}

export function makeIridescent(): THREE.MeshPhysicalMaterial {
  const m = makeGlass();
  m.iridescence = 1.0;
  m.iridescenceIOR = 1.3;
  m.iridescenceThicknessRange = [140, 520];
  m.roughness = 0.07;
  return m;
}

export function makeLiquidGlassMaterial(): THREE.MeshPhysicalMaterial {
  const m = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.0,
    roughness: 0.08,
    transmission: 1.0,
    thickness: 0.35,
    ior: 1.42,
    envMapIntensity: 1.7,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    iridescence: 0.65,
    iridescenceIOR: 1.3,
    iridescenceThicknessRange: [120, 420],
  });

  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    shader.uniforms.uLiquidEnabled = { value: appState.liquid.enabled };
    shader.uniforms.uLiquidDist = { value: appState.liquid.distortion };
    shader.uniforms.uLiquidScale = { value: appState.liquid.scale };
    shader.uniforms.uLiquidSpeed = { value: appState.liquid.speed };
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <normal_fragment_maps>",
      `
      #include <normal_fragment_maps>
      if(uLiquidEnabled > 0.5){
        vec2 uv = vUv * uLiquidScale;
        float t = uTime * uLiquidSpeed;
        float n = sin(uv.x*2.2 + t) * cos(uv.y*2.0 - t*1.1);
        float n2 = sin((uv.x+uv.y)*1.7 - t*0.9);
        float amt = (n*0.6 + n2*0.4) * uLiquidDist;
        normal = normalize(normal + vec3(amt, -amt, amt*0.6));
      }`,
    );
    m.userData._shader = shader;
  };
  m.needsUpdate = true;
  return m;
}

export function updateLiquidUniforms(scene: THREE.Scene, t: number): void {
  scene.traverse((n: any) => {
    if (n.isMesh) {
      const sh = n.material?.userData?._shader;
      if (sh) {
        sh.uniforms.uTime.value = t;
        sh.uniforms.uLiquidEnabled.value = appState.liquid.enabled;
        sh.uniforms.uLiquidDist.value = appState.liquid.distortion;
        sh.uniforms.uLiquidScale.value = appState.liquid.scale;
        sh.uniforms.uLiquidSpeed.value = appState.liquid.speed;
      }
    }
  });
}
