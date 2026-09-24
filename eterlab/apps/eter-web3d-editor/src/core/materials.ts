import * as THREE from "three";
import { selected } from "./selection";
import { patchMeshForDeform } from "./deform";
import { MarchingCubes } from "three/addons/objects/MarchingCubes.js";
import { refreshMaterialUI } from "../ui/material";

// ========================================
// LIQUID GLASS PREMIUM (editorial-quality)
// ========================================

export interface LiquidGlassOptions {
  transmission?: number;
  ior?: number;
  thickness?: number;
  roughness?: number;
  metalness?: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  envMapIntensity?: number;
  attenuationColor?: string;
  attenuationDistance?: number;
}

/**
 * Liquid Glass Material - Vidrio refractivo premium
 * Para ese look "liquid glass / iridescent refractive"
 */
export function createLiquidGlassMaterial(
  opts?: Partial<LiquidGlassOptions>,
): THREE.MeshPhysicalMaterial {
  const m = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: opts?.metalness ?? 0.0,
    roughness: opts?.roughness ?? 0.06,

    transmission: opts?.transmission ?? 1.0, // vidrio real (usa refraction)
    ior: opts?.ior ?? 1.45, // 1.33 agua | 1.45 vidrio | 1.5+
    thickness: opts?.thickness ?? 1.0, // "volumen" del vidrio
    transparent: true,

    clearcoat: opts?.clearcoat ?? 1.0, // capa glossy extra
    clearcoatRoughness: opts?.clearcoatRoughness ?? 0.02,

    attenuationColor: new THREE.Color(opts?.attenuationColor ?? "#ffffff"),
    attenuationDistance: opts?.attenuationDistance ?? 0.0, // 0 = sin tinte volumétrico
  });

  m.envMapIntensity = opts?.envMapIntensity ?? 1.25;
  return m;
}

export interface ThinFilmParams {
  strength?: number;
  scale?: number;
}

/**
 * Iridiscencia tipo burbuja (thin-film) aplicable a cualquier MeshPhysicalMaterial
 * Usa onBeforeCompile para agregar efecto arco iris en bordes
 */
export function enableThinFilmIridescence(
  material: THREE.MeshPhysicalMaterial,
  params?: Partial<ThinFilmParams>,
): THREE.MeshPhysicalMaterial {
  const strength = params?.strength ?? 0.65; // 0..1
  const scale = params?.scale ?? 2.8; // frecuencia del patrón

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uIriStrength = { value: strength };
    shader.uniforms.uIriScale = { value: scale };

    // función "palette" para colores tipo thin-film
    shader.fragmentShader = shader.fragmentShader.replace(
      `#include <common>`,
      `#include <common>
       uniform float uIriStrength;
       uniform float uIriScale;

       vec3 iriPalette(float t){
         // paleta suave tipo burbuja (sin ruido)
         vec3 a = vec3(0.55);
         vec3 b = vec3(0.45);
         vec3 c = vec3(1.0);
         vec3 d = vec3(0.00, 0.10, 0.20);
         return a + b*cos(6.28318*(c*t + d));
       }
      `,
    );

    // 1) calculamos un "edge factor" según ángulo de vista
    shader.fragmentShader = shader.fragmentShader.replace(
      `#include <normal_fragment_begin>`,
      `#include <normal_fragment_begin>
       vec3 viewDir = normalize(vViewPosition);
       float ndv = clamp(dot(normal, -viewDir), 0.0, 1.0);
       float edge = pow(1.0 - ndv, 2.0); // más color en bordes
       float t = fract(edge * uIriScale);
       vec3 iri = iriPalette(t);
      `,
    );

    // 2) teñimos la componente especular (lo más "real" para este efecto)
    shader.fragmentShader = shader.fragmentShader.replace(
      `#include <lights_fragment_end>`,
      `#include <lights_fragment_end>
       // teñir highlights sin destruir el vidrio
       reflectedLight.specular *= mix(vec3(1.0), iri, uIriStrength * edge);
      `,
    );
  };

  material.needsUpdate = true;
  return material;
}

/**
 * Presets listos para usar
 */
export function makeLiquidGlassSubtle(): THREE.MeshPhysicalMaterial {
  const mat = createLiquidGlassMaterial({
    roughness: 0.1,
    ior: 1.42,
    thickness: 1.0,
    envMapIntensity: 1.0,
  });
  enableThinFilmIridescence(mat, { strength: 0.35, scale: 2.2 });
  return mat;
}

export function makeLiquidGlassEditorial(): THREE.MeshPhysicalMaterial {
  const mat = createLiquidGlassMaterial({
    roughness: 0.06,
    ior: 1.48,
    thickness: 1.4,
    envMapIntensity: 1.25,
  });
  enableThinFilmIridescence(mat, { strength: 0.65, scale: 2.8 });
  return mat;
}

export function makeLiquidGlassAggressive(): THREE.MeshPhysicalMaterial {
  const mat = createLiquidGlassMaterial({
    roughness: 0.035,
    ior: 1.52,
    thickness: 1.8,
    envMapIntensity: 1.6,
  });
  enableThinFilmIridescence(mat, { strength: 0.9, scale: 3.6 });
  return mat;
}

// ========================================
// MATERIALES CLÁSICOS
// ========================================

/**
 * Chrome - Metálico espejo ultra brillante
 */
export function makeChrome(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 1.0,
    roughness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.0,
    reflectivity: 1.0,
  });
}

/**
 * Glass - Vidrio cristalino transparente
 */
export function makeGlass(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.0,
    roughness: 0.0,
    transmission: 0.95,
    thickness: 0.5,
    ior: 1.5,
    envMapIntensity: 1.8,
    clearcoat: 0.5,
    clearcoatRoughness: 0.1,
  });
}

/**
 * Iridescent - Efecto arcoíris tipo burbuja de jabón
 */
export function makeIridescent(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.0,
    roughness: 0.0,
    transmission: 1.0,
    thickness: 0.4,
    clearcoat: 1.0,
    clearcoatRoughness: 0.0,
    iridescence: 1.5,
    iridescenceIOR: 1.8,
    iridescenceThicknessRange: [100, 600],
    envMapIntensity: 1.5,
  });
}

// ========================================
// MATERIALES LÍQUIDOS / AGUA
// ========================================

/**
 * Water - Agua cristalina con refracción realista
 */
export function makeWater(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0x88ccff,
    metalness: 0.0,
    roughness: 0.0,
    transmission: 0.98,
    thickness: 1.5,
    ior: 1.333, // IOR real del agua
    envMapIntensity: 1.2,
    clearcoat: 0.3,
    clearcoatRoughness: 0.0,
    transparent: true,
    opacity: 0.95,
  });
}

/**
 * Deep Water - Agua profunda con tinte azul
 */
export function makeDeepWater(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0x1a5f7a,
    metalness: 0.0,
    roughness: 0.05,
    transmission: 0.85,
    thickness: 3.0,
    ior: 1.333,
    envMapIntensity: 0.8,
    attenuationColor: new THREE.Color(0x004466),
    attenuationDistance: 2.0,
    transparent: true,
  });
}

/**
 * Liquid Mercury - Mercurio líquido metálico
 */
export function makeMercury(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xc0c0c0,
    metalness: 1.0,
    roughness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.0,
    envMapIntensity: 3.0,
    reflectivity: 1.0,
    sheen: 0.5,
    sheenColor: new THREE.Color(0x8888aa),
  });
}

/**
 * Honey - Miel dorada viscosa
 */
export function makeHoney(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xffaa00,
    metalness: 0.0,
    roughness: 0.1,
    transmission: 0.9,
    thickness: 2.0,
    ior: 1.504, // IOR real de la miel
    envMapIntensity: 1.0,
    attenuationColor: new THREE.Color(0xcc6600),
    attenuationDistance: 1.5,
    clearcoat: 0.8,
    clearcoatRoughness: 0.1,
  });
}

/**
 * Oil - Aceite oscuro iridiscente
 */
export function makeOil(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0x1a1a1a,
    metalness: 0.1,
    roughness: 0.0,
    transmission: 0.7,
    thickness: 2.0,
    ior: 1.47,
    envMapIntensity: 1.5,
    iridescence: 1.0,
    iridescenceIOR: 1.3,
    iridescenceThicknessRange: [200, 1000],
    clearcoat: 1.0,
    clearcoatRoughness: 0.0,
  });
}

// ========================================
// GRADIENT LIQUID (estilo imagen orgánica)
// ========================================

/**
 * Gradient Liquid - Líquido con degradado morado-rosa-naranja
 * Usa la misma técnica que Liquid Glass para shader confiable
 */
export function makeGradientLiquid(
  colorA: string = "#8B5CF6", // Morado
  colorB: string = "#EC4899", // Rosa
  colorC: string = "#F97316", // Naranja
): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.0,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.0,
    sheen: 0.8,
    sheenRoughness: 0.15,
    sheenColor: new THREE.Color(colorB),
  });

  // Usar la misma técnica que enableThinFilmIridescence
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    shader.uniforms.uColorA = { value: new THREE.Color(colorA) };
    shader.uniforms.uColorB = { value: new THREE.Color(colorB) };
    shader.uniforms.uColorC = { value: new THREE.Color(colorC) };

    // Agregar uniforms y funciones al fragment shader (mismo lugar que thin-film)
    shader.fragmentShader = shader.fragmentShader.replace(
      `#include <common>`,
      `#include <common>
       uniform float uTime;
       uniform vec3 uColorA;
       uniform vec3 uColorB;
       uniform vec3 uColorC;
       
       vec3 gradientMix3(vec3 a, vec3 b, vec3 c, float t) {
         t = clamp(t, 0.0, 1.0);
         if (t < 0.5) {
           return mix(a, b, t * 2.0);
         } else {
           return mix(b, c, (t - 0.5) * 2.0);
         }
       }
      `,
    );

    // Calcular gradiente basado en normal y view (igual que thin-film)
    shader.fragmentShader = shader.fragmentShader.replace(
      `#include <normal_fragment_begin>`,
      `#include <normal_fragment_begin>
       // Gradiente basado en posición de vista y tiempo
       vec3 viewDir = normalize(vViewPosition);
       float ndv = clamp(dot(normal, -viewDir), 0.0, 1.0);
       
       // Mezclar posición Y con ángulo de vista para gradiente orgánico
       float posY = vViewPosition.y * 0.3;
       float posX = vViewPosition.x * 0.15;
       float timeOffset = sin(uTime * 0.4) * 0.15;
       float gradT = fract(posY + posX + ndv * 0.5 + timeOffset + 0.5);
       
       vec3 gradientColor = gradientMix3(uColorA, uColorB, uColorC, gradT);
      `,
    );

    // Aplicar el gradiente al color difuso (después de las luces)
    shader.fragmentShader = shader.fragmentShader.replace(
      `#include <lights_fragment_end>`,
      `#include <lights_fragment_end>
       // Aplicar gradiente al color final
       reflectedLight.directDiffuse *= gradientColor;
       reflectedLight.indirectDiffuse *= gradientColor;
       // Tinte sutil en especular para cohesión
       reflectedLight.directSpecular *= mix(vec3(1.0), gradientColor, 0.3);
      `,
    );

    // Guardar referencia para actualizar uTime en el loop
    mat.userData.shader = shader;
  };

  mat.userData.isGradientLiquid = true;
  mat.userData.gradientColors = { colorA, colorB, colorC };
  mat.needsUpdate = true;

  return mat;
}

/**
 * Presets de Gradient Liquid
 */
export function makeGradientLiquidSunset(): THREE.MeshPhysicalMaterial {
  return makeGradientLiquid("#8B5CF6", "#EC4899", "#F97316"); // Morado → Rosa → Naranja
}

export function makeGradientLiquidOcean(): THREE.MeshPhysicalMaterial {
  return makeGradientLiquid("#06B6D4", "#3B82F6", "#8B5CF6"); // Cyan → Azul → Morado
}

export function makeGradientLiquidNeon(): THREE.MeshPhysicalMaterial {
  return makeGradientLiquid("#22D3EE", "#A855F7", "#F43F5E"); // Cyan → Púrpura → Rosa
}

export function makeGradientLiquidAurora(): THREE.MeshPhysicalMaterial {
  return makeGradientLiquid("#10B981", "#6366F1", "#EC4899"); // Verde → Índigo → Rosa
}

// ========================================
// MATERIALES MODERNOS / ESPECIALES
// ========================================

/**
 * Holographic - Efecto holograma futurista
 */
export function makeHolographic(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.3,
    roughness: 0.0,
    transmission: 0.6,
    thickness: 0.2,
    ior: 2.0,
    iridescence: 2.0,
    iridescenceIOR: 2.5,
    iridescenceThicknessRange: [50, 400],
    envMapIntensity: 2.5,
    clearcoat: 1.0,
    clearcoatRoughness: 0.0,
    specularIntensity: 2.0,
    specularColor: new THREE.Color(0xff88ff),
  });
}

/**
 * Neon Glow - Material con efecto neón brillante
 */
export function makeNeonGlow(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0x00ffff,
    metalness: 0.0,
    roughness: 0.2,
    transmission: 0.8,
    thickness: 0.3,
    ior: 1.5,
    emissive: new THREE.Color(0x00ffff),
    emissiveIntensity: 0.5,
    envMapIntensity: 1.0,
    clearcoat: 0.5,
    clearcoatRoughness: 0.1,
  });
}

/**
 * Plasma - Efecto plasma energético
 */
export function makePlasma(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xff00ff,
    metalness: 0.0,
    roughness: 0.0,
    transmission: 0.9,
    thickness: 0.5,
    ior: 1.8,
    emissive: new THREE.Color(0xff00ff),
    emissiveIntensity: 0.8,
    envMapIntensity: 2.0,
    iridescence: 0.8,
    iridescenceIOR: 1.5,
    iridescenceThicknessRange: [100, 300],
  });
}

/**
 * Obsidian - Vidrio volcánico negro brillante
 */
export function makeObsidian(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0x0a0a0a,
    metalness: 0.0,
    roughness: 0.0,
    transmission: 0.3,
    thickness: 2.0,
    ior: 1.5,
    envMapIntensity: 2.5,
    clearcoat: 1.0,
    clearcoatRoughness: 0.0,
    reflectivity: 1.0,
  });
}

/**
 * Crystal - Cristal con dispersión de luz
 */
export function makeCrystal(): THREE.MeshPhysicalMaterial {
  // Nota: `dispersion` no está tipado en algunas versiones de @types/three.
  // Lo aplicamos post-creación para mantener TS limpio y conservar el look.
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xeeffff,
    metalness: 0.0,
    roughness: 0.0,
    transmission: 1.0,
    thickness: 1.0,
    ior: 2.42, // IOR del diamante
    envMapIntensity: 2.0,
    clearcoat: 0.5,
    clearcoatRoughness: 0.0,
    specularIntensity: 1.5,
  });

  (mat as any).dispersion = 0.1; // Dispersión cromática (si existe en runtime)
  return mat;
}

/**
 * Frosted Glass - Vidrio esmerilado
 */
export function makeFrostedGlass(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.0,
    roughness: 0.5,
    transmission: 0.9,
    thickness: 0.8,
    ior: 1.5,
    envMapIntensity: 0.8,
  });
}

/**
 * Pearl - Perla con sheen nacarado
 */
export function makePearl(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xfff5ee,
    metalness: 0.0,
    roughness: 0.3,
    clearcoat: 0.8,
    clearcoatRoughness: 0.2,
    sheen: 1.0,
    sheenRoughness: 0.3,
    sheenColor: new THREE.Color(0xffcccc),
    envMapIntensity: 1.2,
    iridescence: 0.3,
    iridescenceIOR: 1.3,
    iridescenceThicknessRange: [200, 500],
  });
}

/**
 * Velvet - Terciopelo suave con sheen
 */
export function makeVelvet(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0x330033,
    metalness: 0.0,
    roughness: 0.9,
    sheen: 1.0,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color(0xff00ff),
    envMapIntensity: 0.3,
  });
}

/**
 * Ceramic - Cerámica brillante
 */
export function makeCeramic(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.0,
    roughness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.0,
    reflectivity: 0.5,
  });
}

/**
 * Gold - Oro pulido
 */
export function makeGold(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xffd700,
    metalness: 1.0,
    roughness: 0.1,
    envMapIntensity: 2.0,
    clearcoat: 0.3,
    clearcoatRoughness: 0.1,
  });
}

/**
 * Rose Gold - Oro rosa elegante
 */
export function makeRoseGold(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xb76e79,
    metalness: 1.0,
    roughness: 0.15,
    envMapIntensity: 1.8,
    clearcoat: 0.2,
    clearcoatRoughness: 0.1,
  });
}

/**
 * Copper - Cobre con pátina sutil
 */
export function makeCopper(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xb87333,
    metalness: 1.0,
    roughness: 0.25,
    envMapIntensity: 1.5,
    clearcoat: 0.1,
  });
}

// ========================================
// MAPA DE MATERIALES
// ========================================

export const materialPresets: Record<string, () => THREE.MeshPhysicalMaterial> = {
  chrome: makeChrome,
  glass: makeGlass,
  iridescent: makeIridescent,
  liquidGlassSubtle: makeLiquidGlassSubtle,
  liquidGlassEditorial: makeLiquidGlassEditorial,
  liquidGlassAggressive: makeLiquidGlassAggressive,
  water: makeWater,
  deepWater: makeDeepWater,
  mercury: makeMercury,
  honey: makeHoney,
  oil: makeOil,
  holographic: makeHolographic,
  neonGlow: makeNeonGlow,
  plasma: makePlasma,
  obsidian: makeObsidian,
  crystal: makeCrystal,
  frostedGlass: makeFrostedGlass,
  pearl: makePearl,
  velvet: makeVelvet,
  ceramic: makeCeramic,
  gold: makeGold,
  roseGold: makeRoseGold,
  copper: makeCopper,
};

/**
 * Aplica un material preset al objeto seleccionado
 */
export function applyMaterialPreset(presetFn: () => THREE.Material) {
  if (!selected) return;

  // Si es MarchingCubes, aplicar directamente
  if (selected instanceof MarchingCubes) {
    if (selected.material) {
      const oldMaterial = selected.material;
      if (Array.isArray(oldMaterial)) {
        oldMaterial.forEach((m) => {
          m?.dispose?.();
        });
      } else {
        oldMaterial?.dispose?.();
      }
    }
    selected.material = presetFn();
    refreshMaterialUI();
    return;
  }

  // Si es un mesh u otro objeto, recorrer sus children
  selected.traverse?.((n: any) => {
    if (n.isMesh) {
      if (n.material) {
        const oldMaterial = n.material;
        if (Array.isArray(oldMaterial)) {
          oldMaterial.forEach((m: any) => {
            m?.dispose?.();
          });
        } else {
          oldMaterial?.dispose?.();
        }
      }
      n.material = presetFn();
      patchMeshForDeform(n);
    }
  });

  refreshMaterialUI();
}
