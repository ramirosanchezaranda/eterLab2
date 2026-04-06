import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

// ========================================
// SCENE PRESETS
// ========================================

export type ScenePreset = 'studio' | 'sunset' | 'night' | 'underwater' | 'neon' | 'minimal';

export interface SceneConfig {
  background: THREE.Color | THREE.Texture;
  ambientColor: number;
  ambientIntensity: number;
  keyLightColor: number;
  keyLightIntensity: number;
  fillLightColor: number;
  fillLightIntensity: number;
  backLightColor: number;
  backLightIntensity: number;
  envIntensity: number;
}

const scenePresets: Record<ScenePreset, SceneConfig> = {
  studio: {
    background: new THREE.Color(0x1a1a2e),
    ambientColor: 0xffffff,
    ambientIntensity: 0.5,
    keyLightColor: 0xffffff,
    keyLightIntensity: 2.0,
    fillLightColor: 0xffffff,
    fillLightIntensity: 0.8,
    backLightColor: 0xffffff,
    backLightIntensity: 0.6,
    envIntensity: 1.8
  },
  sunset: {
    background: new THREE.Color(0x1a0a1a),
    ambientColor: 0xffaa66,
    ambientIntensity: 0.4,
    keyLightColor: 0xff8844,
    keyLightIntensity: 2.5,
    fillLightColor: 0x4466aa,
    fillLightIntensity: 0.6,
    backLightColor: 0xff6622,
    backLightIntensity: 1.0,
    envIntensity: 1.2
  },
  night: {
    background: new THREE.Color(0x050510),
    ambientColor: 0x2233ff,
    ambientIntensity: 0.2,
    keyLightColor: 0x6688ff,
    keyLightIntensity: 1.5,
    fillLightColor: 0x4422aa,
    fillLightIntensity: 0.4,
    backLightColor: 0x8866ff,
    backLightIntensity: 0.8,
    envIntensity: 0.8
  },
  underwater: {
    background: new THREE.Color(0x001122),
    ambientColor: 0x00aacc,
    ambientIntensity: 0.6,
    keyLightColor: 0x00ccff,
    keyLightIntensity: 1.8,
    fillLightColor: 0x006688,
    fillLightIntensity: 0.5,
    backLightColor: 0x00ffff,
    backLightIntensity: 0.4,
    envIntensity: 1.0
  },
  neon: {
    background: new THREE.Color(0x0a0a0a),
    ambientColor: 0xff00ff,
    ambientIntensity: 0.3,
    keyLightColor: 0xff00ff,
    keyLightIntensity: 2.0,
    fillLightColor: 0x00ffff,
    fillLightIntensity: 1.5,
    backLightColor: 0xffff00,
    backLightIntensity: 1.0,
    envIntensity: 1.5
  },
  minimal: {
    background: new THREE.Color(0xffffff),
    ambientColor: 0xffffff,
    ambientIntensity: 0.8,
    keyLightColor: 0xffffff,
    keyLightIntensity: 1.2,
    fillLightColor: 0xffffff,
    fillLightIntensity: 0.6,
    backLightColor: 0xffffff,
    backLightIntensity: 0.4,
    envIntensity: 1.0
  }
};

let currentPreset: ScenePreset = 'studio';

export function getCurrentScenePreset(): ScenePreset {
  return currentPreset;
}

export function getScenePresetNames(): ScenePreset[] {
  return Object.keys(scenePresets) as ScenePreset[];
}

export function createScene(bgColor: string, renderer: THREE.WebGLRenderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bgColor);
  
  // Environment de ALTA CALIDAD (como Spline)
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  // `environmentIntensity` no es parte del tipo THREE.Scene en r160.
  // Lo guardamos como propiedad custom para que UI/presets puedan usarlo.
  (scene as any).environmentIntensity = 1.8;
  
  // Key Light - Luz principal direccional
  const keyL = new THREE.DirectionalLight(0xffffff, 2.0);
  keyL.position.set(4, 6, 4);
  keyL.castShadow = true;
  keyL.shadow.mapSize.width = 2048;
  keyL.shadow.mapSize.height = 2048;
  keyL.shadow.camera.near = 0.5;
  keyL.shadow.camera.far = 50;
  keyL.shadow.radius = 2;
  keyL.shadow.bias = -0.0001;
  
  // Fill Light - Luz de relleno más suave
  const fillL = new THREE.DirectionalLight(0xffffff, 0.8);
  fillL.position.set(-4, 3, -2);
  
  // Back Light - Luz de contorno/rim
  const backL = new THREE.DirectionalLight(0xffffff, 0.6);
  backL.position.set(0, 4, -6);
  
  // Ambient Light - Luz ambiente suave
  const ambL = new THREE.AmbientLight(0xffffff, 0.5);
  
  // Hemisphere Light - Para mayor realismo
  const hemiL = new THREE.HemisphereLight(0xffffff, 0x444444, 0.4);
  hemiL.position.set(0, 10, 0);
  
  scene.add(keyL, fillL, backL, ambL, hemiL);
  
  // Ground con material reflectivo sutil
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(50, 50),
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(bgColor),
      roughness: 0.8,
      metalness: 0.1,
      envMapIntensity: 0.3
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -1.0;
  ground.receiveShadow = true;
  ground.name = "Ground";
  ground.userData._neverSelect = true;
  ground.userData._neverExport = true;
  scene.add(ground);
  
  // Referencias
  (scene as any)._ground = ground;
  (scene as any)._lights = { keyL, fillL, backL, ambL, hemiL };
  (scene as any)._pmrem = pmrem;
  
  return scene;
}

/**
 * Aplica un preset de escena
 */
export function applyScenePreset(
  scene: THREE.Scene,
  preset: ScenePreset,
  _renderer?: THREE.WebGLRenderer
): void {
  const config = scenePresets[preset];
  if (!config) return;
  
  currentPreset = preset;
  
  // Background
  scene.background = config.background;
  (scene as any).environmentIntensity = config.envIntensity;
  
  // Actualizar luces
  const lights = (scene as any)._lights;
  if (lights) {
    if (lights.ambL) {
      lights.ambL.color.setHex(config.ambientColor);
      lights.ambL.intensity = config.ambientIntensity;
    }
    if (lights.keyL) {
      lights.keyL.color.setHex(config.keyLightColor);
      lights.keyL.intensity = config.keyLightIntensity;
    }
    if (lights.fillL) {
      lights.fillL.color.setHex(config.fillLightColor);
      lights.fillL.intensity = config.fillLightIntensity;
    }
    if (lights.backL) {
      lights.backL.color.setHex(config.backLightColor);
      lights.backL.intensity = config.backLightIntensity;
    }
  }
  
  // Actualizar ground
  const ground = (scene as any)._ground;
  if (ground?.material) {
    (ground.material as THREE.MeshPhysicalMaterial).color.copy(
      config.background instanceof THREE.Color ? config.background : new THREE.Color(0x1a1a2e)
    );
  }
  
  console.log(`🎬 Scene preset aplicado: ${preset.toUpperCase()}`);
}

/**
 * Crea gradiente de fondo
 */
export function setGradientBackground(
  scene: THREE.Scene,
  topColor: number,
  bottomColor: number,
  _renderer: THREE.WebGLRenderer
): void {
  const canvas = document.createElement('canvas');
  canvas.width = 2;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  
  const gradient = ctx.createLinearGradient(0, 0, 0, 512);
  gradient.addColorStop(0, new THREE.Color(topColor).getStyle());
  gradient.addColorStop(1, new THREE.Color(bottomColor).getStyle());
  
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 2, 512);
  
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  scene.background = texture;
}