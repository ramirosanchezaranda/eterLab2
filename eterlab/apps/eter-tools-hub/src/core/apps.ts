// Datos de apps exportados como módulo TS
export interface App {
  title: string;
  tag: string;
  href: string;
  desc: string;
  meta: string[];
  type: "main" | "lab";
}

export const APPS: App[] = [
  {
    title: "ETER • Web3D Editor",
    tag: "spline-like",
    href: "apps/eter-web3d-editor/index.html",
    desc: "Editor 3D estilo Spline: primitivas, gizmos W/E/R, import GLB, materiales y post.",
    meta: ["Primitivas", "Gizmos", "GLB", "PostFX"],
    type: "main",
  },
  {
    title: "ETER • Liquid Generator",
    tag: "liquid / glass",
    href: "apps/eter-liquid-generator/index.html",
    desc: "Generador de efectos liquid / metaballs con materiales glass, chrome e iridescent.",
    meta: ["Metaballs", "Liquid", "Bloom", "Export"],
    type: "main",
  },
  {
    title: "ETER • Web3D Sandbox",
    tag: "sandbox",
    href: "apps/eter-web3d-sandbox/index.html",
    desc: "Sandbox 3D para probar presets, materiales y post sin depender de HDR externos.",
    meta: ["Presets", "Studio Env", "PostFX", "Export"],
    type: "lab",
  },
  {
    title: "ETER • 2Design / FX",
    tag: "visual fx",
    href: "apps/eter-2design/index.html",
    desc: "Aplicación de efectos visuales y filtros gráficos (TOOLS.APP).",
    meta: ["FX", "2D", "Design", "Filters"],
    type: "main",
  },
  {
    title: "ETER • Liquid Lab",
    tag: "lab",
    href: "apps/eter-liquid-lab/index.html",
    desc: "Laboratorio experimental para shaders, materiales y features nuevas.",
    meta: ["Shaders", "Experimentos", "R&D"],
    type: "lab",
  },
  {
    title: "ETER • Nodes Lab",
    tag: "touch-like",
    href: "apps/eter-nodes-lab/index.html",
    desc: "Base para sistema tipo TouchDesigner: nodos, sliders y pipeline visual.",
    meta: ["Nodes", "Sliders", "Pipeline"],
    type: "lab",
  },
];
