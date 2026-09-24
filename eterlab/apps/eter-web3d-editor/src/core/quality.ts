/**
 * Sistema de Calidad Centralizado
 *
 * Controla todos los aspectos de calidad visual:
 *
 * 1. FORMA (Geometry):
 *    - tessellation: Resolución de malla para primitivas
 *    - metaballResolution: Resolución de isosuperficie para metaballs/SDF
 *    - Afecta: faceting, triangulation artifacts, curvatura suave
 *
 * 2. BORDES (Render):
 *    - pixelRatio: Resolución del canvas (aliasing de silueta)
 *    - fxaa: Anti-aliasing de post-proceso
 *    - bloom: Suavizado de brillos (muy sutil = mejor)
 *    - chromaticAberration: CASI SIEMPRE ARRUINA BORDES - desactivado por defecto
 */

export interface QualitySettings {
  // === IDENTIFICADOR ===
  preset: "low" | "medium" | "high" | "ultra" | "custom";

  // === FORMA (Geometry) ===
  /** Segmentos para esferas (widthSegments = heightSegments) */
  sphereSegments: number;
  /** Segmentos para planos (widthSegments = heightSegments) */
  planeSegments: number;
  /** Resolución de isosuperficie para MarchingCubes (metaballs) */
  metaballResolution: number;
  /** Isolation value para metaballs (mayor = más suave) */
  metaballIsolation: number;

  // === BORDES (Render) ===
  /** Ratio de píxeles del renderer */
  pixelRatio: number;
  /** Anti-aliasing en WebGLRenderer */
  antialias: boolean;
  /** FXAA post-process */
  fxaaEnabled: boolean;
  /** Bloom - DEBE SER SUTIL para no afectar bordes */
  bloomEnabled: boolean;
  bloomStrength: number;
  bloomRadius: number;
  bloomThreshold: number;
  /** Chromatic Aberration - ARRUINA BORDES, desactivado por defecto */
  caEnabled: boolean;
  caAmount: number;
  /** Grain - puede afectar bordes si es muy fuerte */
  grainEnabled: boolean;
  grainAmount: number;
}

/**
 * Presets de calidad predefinidos
 */
export const QUALITY_PRESETS: Record<string, QualitySettings> = {
  low: {
    preset: "low",
    // Forma - Baja tessellation = más rápido pero más facetado
    sphereSegments: 16,
    planeSegments: 16,
    // Metaballs: MarchingCubes es O(res^3). Valores "realistas" para realtime.
    metaballResolution: 32,
    metaballIsolation: 55,
    // Bordes - Mínimo procesamiento
    pixelRatio: 1.0,
    antialias: false,
    fxaaEnabled: false,
    bloomEnabled: false,
    bloomStrength: 0,
    bloomRadius: 0,
    bloomThreshold: 1,
    caEnabled: false,
    caAmount: 0,
    grainEnabled: false,
    grainAmount: 0,
  },

  medium: {
    preset: "medium",
    // Forma - Tessellation moderada
    sphereSegments: 32,
    planeSegments: 32,
    metaballResolution: 48,
    metaballIsolation: 60,
    // Bordes - FXAA básico
    pixelRatio: 1.5,
    antialias: true,
    fxaaEnabled: true,
    bloomEnabled: true,
    bloomStrength: 0.15,
    bloomRadius: 0.3,
    bloomThreshold: 0.95,
    caEnabled: false, // Siempre desactivado por defecto
    caAmount: 0,
    grainEnabled: false,
    grainAmount: 0,
  },

  high: {
    preset: "high",
    // Forma - Alta tessellation = curvas suaves
    sphereSegments: 64,
    planeSegments: 64,
    metaballResolution: 72,
    metaballIsolation: 65,
    // Bordes - Buena calidad
    pixelRatio: 2.0,
    antialias: true,
    fxaaEnabled: true,
    bloomEnabled: true,
    bloomStrength: 0.2,
    bloomRadius: 0.35,
    bloomThreshold: 0.9,
    caEnabled: false,
    caAmount: 0,
    grainEnabled: false,
    grainAmount: 0,
  },

  ultra: {
    preset: "ultra",
    // Forma - Máxima tessellation = superficies perfectas
    sphereSegments: 128,
    planeSegments: 180,
    metaballResolution: 96,
    metaballIsolation: 70,
    // Bordes - Máxima calidad
    pixelRatio: Math.min(window.devicePixelRatio * 2, 4),
    antialias: true,
    fxaaEnabled: true,
    bloomEnabled: true,
    bloomStrength: 0.25,
    bloomRadius: 0.4,
    bloomThreshold: 0.85,
    caEnabled: false, // Incluso en ultra, CA arruina bordes
    caAmount: 0,
    grainEnabled: false,
    grainAmount: 0,
  },
};

/**
 * Estado actual de calidad - INICIA EN LOW
 */
export const quality: QualitySettings = { ...QUALITY_PRESETS.low };

/**
 * Listeners para cambios de calidad
 */
type QualityChangeListener = (newQuality: QualitySettings, changedKeys: string[]) => void;
const listeners: QualityChangeListener[] = [];

export function onQualityChange(listener: QualityChangeListener): () => void {
  listeners.push(listener);
  return () => {
    const index = listeners.indexOf(listener);
    if (index > -1) listeners.splice(index, 1);
  };
}

function notifyListeners(changedKeys: string[]) {
  listeners.forEach((listener) => {
    listener(quality, changedKeys);
  });
}

/**
 * Aplica un preset de calidad
 */
export function setQualityPreset(presetName: "low" | "medium" | "high" | "ultra"): void {
  const preset = QUALITY_PRESETS[presetName];
  if (!preset) {
    console.warn(`Preset "${presetName}" no encontrado`);
    return;
  }

  const changedKeys: string[] = [];
  Object.keys(preset).forEach((key) => {
    if ((quality as any)[key] !== (preset as any)[key]) {
      changedKeys.push(key);
      (quality as any)[key] = (preset as any)[key];
    }
  });

  if (changedKeys.length > 0) {
    console.log(`🎨 Calidad: ${presetName.toUpperCase()}`, quality);
    notifyListeners(changedKeys);
  }
}

/**
 * Modifica un valor específico de calidad
 */
export function setQualityValue<K extends keyof QualitySettings>(
  key: K,
  value: QualitySettings[K],
): void {
  if (quality[key] !== value) {
    quality[key] = value;
    quality.preset = "custom";
    notifyListeners([key]);
  }
}

/**
 * Obtiene el nombre descriptivo del preset actual
 */
export function getQualityLabel(): string {
  const labels: Record<string, string> = {
    low: "Low (Fast)",
    medium: "Medium",
    high: "High",
    ultra: "Ultra (Slow)",
    custom: "Custom",
  };
  return labels[quality.preset] || "Unknown";
}

/**
 * Información de calidad para debugging
 */
export function getQualityInfo(): string {
  return `
Quality: ${quality.preset.toUpperCase()}
─────────────────────────
FORMA (Geometry):
  Sphere segments: ${quality.sphereSegments}
  Plane segments: ${quality.planeSegments}
  Metaball resolution: ${quality.metaballResolution}
  Metaball isolation: ${quality.metaballIsolation}

BORDES (Render):
  Pixel ratio: ${quality.pixelRatio}x
  Antialias: ${quality.antialias}
  FXAA: ${quality.fxaaEnabled}
  Bloom: ${quality.bloomEnabled} (str: ${quality.bloomStrength})
  Chrom. Aberration: ${quality.caEnabled} ⚠️
  Grain: ${quality.grainEnabled}
─────────────────────────
  `.trim();
}
