import * as THREE from "three";

export function createRenderer(canvas: HTMLCanvasElement): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,              // CRÍTICO
    alpha: true,                  // Para transparencias perfectas
    powerPreference: "high-performance",
    precision: "highp",           // Precisión alta
    stencil: true,
    depth: true,
    premultipliedAlpha: false,
    preserveDrawingBuffer: true   // Para capturas perfectas
  });
  
  // Configuración de calidad tipo Spline
  renderer.setPixelRatio(window.devicePixelRatio * 2); // 2x el pixelRatio del dispositivo
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  
  // Tone mapping para colores vibrantes como Spline
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15; // Optimizado para liquid glass
  
  // Sombras suaves (si las usas)
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  
  // Color space correcto
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  
  // Configuraciones adicionales de calidad
  (renderer as any).sortObjects = true;
  
  console.log('✅ Renderer configurado (Spline-quality)');
  console.log('   PixelRatio:', renderer.getPixelRatio());
  
  return renderer;
}