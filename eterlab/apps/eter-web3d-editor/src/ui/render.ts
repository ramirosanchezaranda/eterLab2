/**
 * UI de Control de Calidad
 * 
 * Controla todos los aspectos de calidad visual:
 * - Preset selector (Low/Medium/High/Ultra)
 * - Sliders individuales para forma y bordes
 */

import { addSlider } from "./addSlider";
import { slidersRender } from "./dom";
import { 
  quality, 
  setQualityPreset, 
  setQualityValue,
  getQualityLabel,
  QUALITY_PRESETS
} from "../core/quality";

// Callbacks para actualizar el renderer y composer
let onQualityChangeCallback: (() => void) | null = null;

export function setQualityChangeCallback(callback: () => void): void {
  onQualityChangeCallback = callback;
}

function notifyQualityChange(): void {
  if (onQualityChangeCallback) {
    onQualityChangeCallback();
  }
}

/**
 * Renderiza la UI completa de calidad
 */
export function refreshRenderUI(): void {
  slidersRender.innerHTML = "";
  
  // === PRESET SELECTOR ===
  const presetContainer = document.createElement("div");
  presetContainer.className = "quality-presets";
  presetContainer.innerHTML = `
    <div class="section-title" style="margin-bottom: 8px;">QUALITY PRESET</div>
    <div class="toolbar" style="gap: 4px;">
      <button class="btn preset-btn ${quality.preset === 'low' ? 'active' : ''}" data-preset="low">Low</button>
      <button class="btn preset-btn ${quality.preset === 'medium' ? 'active' : ''}" data-preset="medium">Med</button>
      <button class="btn preset-btn ${quality.preset === 'high' ? 'active' : ''}" data-preset="high">High</button>
      <button class="btn preset-btn ${quality.preset === 'ultra' ? 'active' : ''}" data-preset="ultra">Ultra</button>
    </div>
    <div class="hint" style="margin-top: 4px; font-size: 10px;">
      Current: <strong>${getQualityLabel()}</strong>
    </div>
  `;
  slidersRender.appendChild(presetContainer);
  
  // Event listeners para presets
  presetContainer.querySelectorAll('.preset-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const preset = (e.target as HTMLElement).dataset.preset as 'low' | 'medium' | 'high' | 'ultra';
      setQualityPreset(preset);
      notifyQualityChange();
      refreshRenderUI(); // Actualizar UI
    });
  });
  
  // === SEPARADOR ===
  const sep1 = document.createElement("div");
  sep1.className = "section-title";
  sep1.style.marginTop = "12px";
  sep1.textContent = "GEOMETRY (Shape)";
  slidersRender.appendChild(sep1);
  
  // === FORMA (Geometry) ===
  
  addSlider(slidersRender, {
    label: "Sphere Segments",
    tip: "Resolución de malla para esferas. Mayor = curvas más suaves, menos faceting. Afecta nuevos objetos.",
    min: 8,
    max: 128,
    step: 8,
    get: () => quality.sphereSegments,
    set: (v: number) => {
      setQualityValue('sphereSegments', v);
      notifyQualityChange();
    },
    fmt: (v: number) => `${v}`
  });
  
  addSlider(slidersRender, {
    label: "Plane Segments",
    tip: "Resolución de malla para planos. Mayor = deformaciones más suaves. Afecta nuevos objetos.",
    min: 8,
    max: 180,
    step: 8,
    get: () => quality.planeSegments,
    set: (v: number) => {
      setQualityValue('planeSegments', v);
      notifyQualityChange();
    },
    fmt: (v: number) => `${v}`
  });
  
  addSlider(slidersRender, {
    label: "Metaball Resolution",
    tip: "Resolución de isosuperficie (MarchingCubes). Mayor = superficies más suaves, menos artifacts. Afecta nuevos metaballs.",
    min: 20,
    max: 200,
    step: 10,
    get: () => quality.metaballResolution,
    set: (v: number) => {
      setQualityValue('metaballResolution', v);
      notifyQualityChange();
    },
    fmt: (v: number) => `${v}`
  });
  
  addSlider(slidersRender, {
    label: "Metaball Isolation",
    tip: "Suavidad de superficie metaball. Mayor = más suave pero más difuso.",
    min: 30,
    max: 100,
    step: 5,
    get: () => quality.metaballIsolation,
    set: (v: number) => {
      setQualityValue('metaballIsolation', v);
      notifyQualityChange();
    },
    fmt: (v: number) => `${v}`
  });
  
  // === SEPARADOR ===
  const sep2 = document.createElement("div");
  sep2.className = "section-title";
  sep2.style.marginTop = "12px";
  sep2.textContent = "RENDER (Edges)";
  slidersRender.appendChild(sep2);
  
  // === BORDES (Render) ===
  
  addSlider(slidersRender, {
    label: "Pixel Ratio",
    tip: "Resolución del render. Mayor = bordes más nítidos (menos aliasing de silueta). Muy alto puede ralentizar.",
    min: 0.5,
    max: 4.0,
    step: 0.25,
    get: () => quality.pixelRatio,
    set: (v: number) => {
      setQualityValue('pixelRatio', v);
      notifyQualityChange();
    },
    fmt: (v: number) => `${v.toFixed(2)}x`
  });
  
  // === POST-PROCESSING ===
  const sep3 = document.createElement("div");
  sep3.className = "section-title";
  sep3.style.marginTop = "12px";
  sep3.textContent = "POST-PROCESSING";
  slidersRender.appendChild(sep3);
  
  // FXAA Toggle
  const fxaaContainer = document.createElement("div");
  fxaaContainer.className = "row";
  fxaaContainer.innerHTML = `
    <span>FXAA Anti-aliasing</span>
    <label class="toggle">
      <input type="checkbox" ${quality.fxaaEnabled ? 'checked' : ''}>
      <span class="slider"></span>
    </label>
  `;
  fxaaContainer.querySelector('input')?.addEventListener('change', (e) => {
    setQualityValue('fxaaEnabled', (e.target as HTMLInputElement).checked);
    notifyQualityChange();
  });
  slidersRender.appendChild(fxaaContainer);
  
  // Bloom Toggle
  const bloomContainer = document.createElement("div");
  bloomContainer.className = "row";
  bloomContainer.innerHTML = `
    <span>Bloom</span>
    <label class="toggle">
      <input type="checkbox" ${quality.bloomEnabled ? 'checked' : ''}>
      <span class="slider"></span>
    </label>
  `;
  bloomContainer.querySelector('input')?.addEventListener('change', (e) => {
    setQualityValue('bloomEnabled', (e.target as HTMLInputElement).checked);
    notifyQualityChange();
  });
  slidersRender.appendChild(bloomContainer);
  
  if (quality.bloomEnabled) {
    addSlider(slidersRender, {
      label: "Bloom Strength",
      tip: "Intensidad del bloom. MUY SUTIL es mejor para bordes limpios.",
      min: 0,
      max: 1.0,
      step: 0.05,
      get: () => quality.bloomStrength,
      set: (v: number) => {
        setQualityValue('bloomStrength', v);
        notifyQualityChange();
      },
      fmt: (v: number) => `${v.toFixed(2)}`
    });
  }
  
  // Chromatic Aberration Toggle (con warning)
  const caContainer = document.createElement("div");
  caContainer.className = "row";
  caContainer.innerHTML = `
    <span>Chrom. Aberration ⚠️</span>
    <label class="toggle">
      <input type="checkbox" ${quality.caEnabled ? 'checked' : ''}>
      <span class="slider"></span>
    </label>
  `;
  caContainer.querySelector('input')?.addEventListener('change', (e) => {
    const enabled = (e.target as HTMLInputElement).checked;
    if (enabled) {
      // Warning porque CA arruina bordes
      console.warn('⚠️ Chromatic Aberration puede arruinar bordes y siluetas');
    }
    setQualityValue('caEnabled', enabled);
    notifyQualityChange();
  });
  slidersRender.appendChild(caContainer);
  
  if (quality.caEnabled) {
    const caWarning = document.createElement("div");
    caWarning.className = "hint";
    caWarning.style.color = "#f90";
    caWarning.textContent = "⚠️ CA puede crear fringing en bordes";
    slidersRender.appendChild(caWarning);
    
    addSlider(slidersRender, {
      label: "CA Amount",
      tip: "Cantidad de aberración. Valores muy bajos son mejores.",
      min: 0,
      max: 0.01,
      step: 0.0005,
      get: () => quality.caAmount,
      set: (v: number) => {
        setQualityValue('caAmount', v);
        notifyQualityChange();
      },
      fmt: (v: number) => `${(v * 1000).toFixed(1)}`
    });
  }
  
  // Grain Toggle
  const grainContainer = document.createElement("div");
  grainContainer.className = "row";
  grainContainer.innerHTML = `
    <span>Film Grain</span>
    <label class="toggle">
      <input type="checkbox" ${quality.grainEnabled ? 'checked' : ''}>
      <span class="slider"></span>
    </label>
  `;
  grainContainer.querySelector('input')?.addEventListener('change', (e) => {
    setQualityValue('grainEnabled', (e.target as HTMLInputElement).checked);
    notifyQualityChange();
  });
  slidersRender.appendChild(grainContainer);
  
  if (quality.grainEnabled) {
    addSlider(slidersRender, {
      label: "Grain Amount",
      tip: "Intensidad del grain. Muy alto puede afectar bordes.",
      min: 0,
      max: 0.15,
      step: 0.01,
      get: () => quality.grainAmount,
      set: (v: number) => {
        setQualityValue('grainAmount', v);
        notifyQualityChange();
      },
      fmt: (v: number) => `${(v * 100).toFixed(0)}%`
    });
  }
  
  // === INFO ===
  const infoContainer = document.createElement("div");
  infoContainer.className = "hint";
  infoContainer.style.marginTop = "12px";
  infoContainer.style.fontSize = "10px";
  infoContainer.style.lineHeight = "1.4";
  infoContainer.innerHTML = `
    <strong>Tips:</strong><br>
    • Geometry changes affect new objects only<br>
    • Higher pixel ratio = sharper edges<br>
    • CA almost always ruins edges ⚠️
  `;
  slidersRender.appendChild(infoContainer);
}

// Re-exportar para compatibilidad
export { quality as renderQuality } from "../core/quality";
