import * as THREE from "three";
import { MarchingCubes } from "three/addons/objects/MarchingCubes.js";
import { quality } from "./quality";
import {
  makeIridescent,
  makeGradientLiquidSunset,
  makeGradientLiquidOcean,
  makeGradientLiquidNeon,
  makeGradientLiquidAurora,
} from "./materials";

// ========================================
// LIQUID PRESETS
// ========================================
export type LiquidPreset = "iridescent" | "sunset" | "ocean" | "neon" | "aurora";

const liquidPresets: Record<LiquidPreset, () => THREE.Material> = {
  iridescent: makeIridescent,
  sunset: makeGradientLiquidSunset,
  ocean: makeGradientLiquidOcean,
  neon: makeGradientLiquidNeon,
  aurora: makeGradientLiquidAurora,
};

// ========================================
// QUALITY HELPERS (avoid "spiky" liquids)
// ========================================

// MarchingCubes es O(res^3). 24–96 es un rango razonable para realtime.
// Permitimos hasta 128 para "bake" / máquinas potentes, pero lo tratamos como tope seguro.
const METABALL_RES_MIN = 24;
const METABALL_RES_MAX = 128;

function clampMetaballResolution(v?: number, fallback = 40): number {
  const n = typeof v === "number" && Number.isFinite(v) ? v : fallback;
  // mantener enteros (MarchingCubes lo asume)
  return Math.max(METABALL_RES_MIN, Math.min(METABALL_RES_MAX, Math.round(n)));
}

function desiredMetaballIsolation(v?: number, fallback = 65): number {
  const n = typeof v === "number" && Number.isFinite(v) ? v : fallback;
  return Math.max(1, Math.min(200, n));
}

/**
 * Crea liquid (metaballs) con preset de material
 * @param scene - Escena donde añadir
 * @param preset - Preset de material: 'iridescent' | 'sunset' | 'ocean' | 'neon' | 'aurora'
 */
export function addLiquid(
  scene: THREE.Scene,
  preset: LiquidPreset = "sunset",
): MarchingCubes | null {
  try {
    const resolution = clampMetaballResolution(quality.metaballResolution, 40);
    const materialFn = liquidPresets[preset] || liquidPresets.sunset;
    const mat = materialFn();

    // Ajustes para líquido sólido (no transparente)
    try {
      (mat as any).roughness = 0.12;
      (mat as any).envMapIntensity = 2.0;
      (mat as any).metalness = 0.0;
      (mat as any).clearcoat = 1.0;
      (mat as any).transmission = 0.0; // opaco, reflejante
      (mat as any).side = THREE.DoubleSide;
      (mat as any).needsUpdate = true;
    } catch (e) {
      /* ignore */
    }

    // MarchingCubes: usar (enableUvs=true, enableColors=true) para inicialización más robusta
    const liquid = new MarchingCubes(resolution, mat, true, true);

    liquid.scale.set(1.5, 1.5, 1.5);
    liquid.position.set(0, 0.3, 0.0);
    liquid.name = "Liquid";
    liquid.isolation = desiredMetaballIsolation(quality.metaballIsolation, 65);
    liquid.enableUvs = false;
    liquid.enableColors = false;

    /* Evita culling incorrecto con geometría dinámica */
    liquid.frustumCulled = false;

    liquid.userData._rootSelectable = true;
    liquid.userData.visible = true;
    liquid.userData.locked = false;
    liquid.userData._qualityResolution = resolution;
    liquid.userData._qualityIsolation = liquid.isolation;
    liquid.userData._liquidPreset = preset;
    liquid.userData._isLiquid = true;

    // Configuración de bolas más orgánica
    liquid.userData.balls = [
      { x: 0.4, y: 0.35, z: 0.45, r: 0.5 },
      { x: 0.6, y: 0.5, z: 0.55, r: 0.45 },
      { x: 0.5, y: 0.6, z: 0.4, r: 0.48 },
      { x: 0.55, y: 0.4, z: 0.6, r: 0.42 },
      { x: 0.45, y: 0.55, z: 0.5, r: 0.38 },
    ];

    scene.add(liquid);

    // Helper visual para selección
    try {
      const helperGeo = new THREE.SphereGeometry(1, 16, 12);
      const helperMat = new THREE.MeshBasicMaterial({
        color: 0xff00ff,
        wireframe: true,
        transparent: true,
        opacity: 0.6,
        depthTest: true,
      });
      const helper = new THREE.Mesh(helperGeo, helperMat);
      helper.name = "LiquidHelper";
      helper.scale.copy(liquid.scale).multiplyScalar(1.0);
      helper.userData._isLiquidHelper = true;
      helper.visible = false; // Oculto por defecto
      liquid.add(helper);
      liquid.userData._helper = helper;
    } catch (e) {
      console.warn("Liquid helper creation failed", e);
    }

    console.log(`✅ Liquid creado - Preset: ${preset}, Resolution: ${resolution}`);
    return liquid;
  } catch (error) {
    console.error("❌ Error creando liquid:", error);
    return null;
  }
}

/**
 * Crea metaballs con la resolución definida por el sistema de calidad
 */
export function addMetaballs(scene: THREE.Scene): MarchingCubes | null {
  try {
    // Use a nicer default material and resolution that matches the original single-file version
    const resolution = clampMetaballResolution(quality.metaballResolution, 40);
    const mat = makeIridescent();
    // Tweak material for stronger reflections / glossy look
    try {
      (mat as any).roughness = 0.02;
      (mat as any).envMapIntensity = 2.0;
      (mat as any).metalness = 0.0;
      (mat as any).clearcoat = 1.0;
      (mat as any).transmission = 0.0; // opaque, reflective
      (mat as any).side = THREE.DoubleSide;
    } catch (e) {
      // ignore if properties not supported
    }
    try {
      (mat as any).needsUpdate = true;
    } catch (e) {}

    // MarchingCubes: usar (enableUvs=true, enableColors=true) para inicialización más robusta
    const metaballs = new MarchingCubes(resolution, mat, true, true);

    // Match original layout/scale from the single-file implementation
    metaballs.scale.set(1.35, 1.35, 1.35);
    metaballs.position.set(0, 0.3, 0.0);
    metaballs.name = "Metaballs";

    // Isolation controla suavidad de la superficie
    metaballs.isolation = desiredMetaballIsolation(quality.metaballIsolation, 65);
    metaballs.enableUvs = false;
    metaballs.enableColors = false;

    /* Evita culling incorrecto con geometría dinámica */
    metaballs.frustumCulled = false;

    metaballs.userData._rootSelectable = true;
    metaballs.userData.visible = true;
    metaballs.userData.locked = false;

    // Guardar resolución actual para detectar cambios
    metaballs.userData._qualityResolution = resolution;
    metaballs.userData._qualityIsolation = metaballs.isolation;

    // Configuración inicial de las bolas — usar radios (r) como referencia
    metaballs.userData.balls = [
      { x: 0.35, y: 0.3, z: 0.5, r: 0.55 },
      { x: 0.65, y: 0.55, z: 0.35, r: 0.5 },
      { x: 0.45, y: 0.62, z: 0.62, r: 0.48 },
      { x: 0.58, y: 0.35, z: 0.65, r: 0.52 },
    ];

    scene.add(metaballs);

    // Añadir helper visual (wireframe sphere) para facilitar visibilidad y selección
    try {
      const helperGeo = new THREE.SphereGeometry(1, 16, 12);
      const helperMat = new THREE.MeshBasicMaterial({
        color: 0xff8800,
        wireframe: true,
        transparent: true,
        opacity: 0.9,
        depthTest: true,
      });
      const helper = new THREE.Mesh(helperGeo, helperMat);
      helper.name = "MetaballsHelper";
      // El helper se posiciona en el origen local del metaballs y se escala según el metaballs
      helper.position.set(0, 0, 0);
      helper.scale.copy(metaballs.scale).multiplyScalar(1.0);
      helper.userData._isMetaballsHelper = true;
      // Mantener helper para selección; mostrar temporalmente para depuración
      helper.visible = true;
      metaballs.add(helper);
      metaballs.userData._helper = helper;
    } catch (e) {
      // No crítico: si falla, seguimos sin helper
      console.warn("Metaballs helper creation failed", e);
    }

    console.log(
      `✅ Metaballs creadas - Resolution: ${resolution}, Isolation: ${metaballs.isolation}`,
    );

    return metaballs;
  } catch (error) {
    console.error("❌ Error creando metaballs:", error);
    return null;
  }
}

/**
 * Actualiza la resolución de metaballs existentes cuando cambia la calidad
 * NOTA: MarchingCubes no permite cambiar resolución en runtime,
 * hay que recrear el objeto. Esta función marca los metaballs
 * para ser recreados si es necesario.
 */
export function updateMetaballsQuality(scene: THREE.Scene): void {
  scene.traverse((obj: THREE.Object3D) => {
    if (!(obj instanceof MarchingCubes)) return;

    // Soportar Metaballs + Liquid + cualquier MarchingCubes marcado
    const isTarget =
      obj.name === "Metaballs" ||
      obj.name === "Liquid" ||
      obj.userData._isLiquid === true ||
      obj.userData._isMetaballs === true;
    if (!isTarget) return;

    const desiredRes = clampMetaballResolution(
      quality.metaballResolution,
      obj.userData._qualityResolution || 40,
    );
    const desiredIso = desiredMetaballIsolation(
      quality.metaballIsolation,
      obj.userData._qualityIsolation || 65,
    );

    // Isolation sí se puede cambiar en runtime
    if (obj.userData._qualityIsolation !== desiredIso) {
      obj.isolation = desiredIso;
      obj.userData._qualityIsolation = desiredIso;
    }

    // Resolución: MarchingCubes no permite update; marcamos para rebuild
    if (obj.userData._qualityResolution !== desiredRes) {
      obj.userData._needsResolutionUpdate = true;
      obj.userData._qualityResolutionTarget = desiredRes;
    }
  });
}

/**
 * Rebuild seguro de MarchingCubes (Metaballs/Liquid) para aplicar cambios de resolución.
 * Devuelve un mapping para que el caller pueda re-linkear selección/refs.
 */
export function rebuildMetaballsIfNeeded(
  scene: THREE.Scene,
): Array<{ from: THREE.Object3D; to: THREE.Object3D }> {
  const list: MarchingCubes[] = [];
  scene.traverse((obj) => {
    if (obj instanceof MarchingCubes && obj.userData._needsResolutionUpdate) {
      list.push(obj);
    }
  });

  const mapping: Array<{ from: THREE.Object3D; to: THREE.Object3D }> = [];

  for (const oldObj of list) {
    const parent = oldObj.parent || scene;
    const oldIndex = parent.children.indexOf(oldObj);

    const position = oldObj.position.clone();
    const quaternion = oldObj.quaternion.clone();
    const scale = oldObj.scale.clone();

    const balls = Array.isArray(oldObj.userData.balls)
      ? oldObj.userData.balls.map((b: any) => ({ ...b }))
      : [];
    const material = Array.isArray(oldObj.material) ? oldObj.material[0] : oldObj.material;

    const desiredRes = clampMetaballResolution(
      oldObj.userData._qualityResolutionTarget ?? quality.metaballResolution,
      oldObj.userData._qualityResolution || 40,
    );
    const desiredIso = desiredMetaballIsolation(
      quality.metaballIsolation,
      oldObj.userData._qualityIsolation || 65,
    );

    // Re-crear
    const newObj = new MarchingCubes(desiredRes, material, true, true);
    newObj.position.copy(position);
    newObj.quaternion.copy(quaternion);
    newObj.scale.copy(scale);
    newObj.name = oldObj.name;
    newObj.isolation = desiredIso;
    newObj.enableUvs = oldObj.enableUvs;
    newObj.enableColors = oldObj.enableColors;

    // UserData: preservar flags + data
    newObj.userData = { ...oldObj.userData };
    newObj.userData.balls = balls;
    newObj.userData._qualityResolution = desiredRes;
    newObj.userData._qualityIsolation = desiredIso;
    newObj.userData._needsResolutionUpdate = false;
    delete newObj.userData._qualityResolutionTarget;

    // Reattach helper si existía
    const helper = oldObj.userData._helper;
    if (helper && helper.isObject3D) {
      try {
        // Al remover oldObj, su child tree se desengancha; re-usamos la instancia
        newObj.add(helper);
        newObj.userData._helper = helper;
      } catch {
        // ignore
      }
    }

    // swap in scene graph
    parent.remove(oldObj);
    try {
      oldObj.geometry?.dispose();
    } catch {}

    parent.add(newObj);
    if (oldIndex >= 0) {
      // mantener orden visual en layers
      const newIndex = parent.children.indexOf(newObj);
      if (newIndex !== oldIndex) {
        parent.children.splice(newIndex, 1);
        parent.children.splice(oldIndex, 0, newObj);
      }
    }

    mapping.push({ from: oldObj, to: newObj });
  }

  return mapping;
}

/**
 * Recrea un metaball con nueva resolución (costoso, usar con cuidado)
 */
export function recreateMetaball(
  oldMetaball: MarchingCubes,
  scene: THREE.Scene,
): MarchingCubes | null {
  // Guardar estado
  const position = oldMetaball.position.clone();
  const rotation = oldMetaball.rotation.clone();
  const scale = oldMetaball.scale.clone();
  const balls = oldMetaball.userData.balls || [];
  // Asegurarse de que el material es un solo Material, no un array
  const material = Array.isArray(oldMetaball.material)
    ? oldMetaball.material[0]
    : oldMetaball.material;

  // Eliminar viejo
  scene.remove(oldMetaball);
  oldMetaball.geometry?.dispose();

  // Crear nuevo con resolución actualizada
  const newMetaball = new MarchingCubes(
    clampMetaballResolution(
      quality.metaballResolution,
      oldMetaball.userData._qualityResolution || 40,
    ),
    material,
    true,
    true,
  );

  newMetaball.position.copy(position);
  newMetaball.rotation.copy(rotation);
  newMetaball.scale.copy(scale);
  newMetaball.name = "Metaballs";
  newMetaball.isolation = desiredMetaballIsolation(
    quality.metaballIsolation,
    oldMetaball.userData._qualityIsolation || 65,
  );
  newMetaball.userData._rootSelectable = true;
  newMetaball.userData.visible = true;
  newMetaball.userData.locked = false;
  newMetaball.userData.balls = balls;
  newMetaball.userData._qualityResolution =
    (newMetaball as any).resolution || clampMetaballResolution(quality.metaballResolution, 40);
  newMetaball.userData._qualityIsolation = newMetaball.isolation;

  scene.add(newMetaball);

  console.log(`✅ Metaballs recreados - Resolution: ${newMetaball.userData._qualityResolution}`);

  return newMetaball;
}
