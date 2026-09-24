// Registro de apps del hub: agregar una app acá la publica en la home.
// El slug es la carpeta en apps/ y también la entrada en vite.config.ts.

export interface AppEntry {
  slug: string;
  title: string;
  description: string;
  tags: string[];
}

export const APPS: AppEntry[] = [
  {
    slug: "eter-web3d-editor",
    title: "Web3D Editor",
    description:
      "Editor 3D estilo Spline: primitivas, metaballs, materiales PBR, liquid ribbon y post-procesamiento.",
    tags: ["Metaballs", "PBR", "Bloom", "GLB"],
  },
  {
    slug: "eter-liquid-generator",
    title: "Liquid Generator",
    description: "Playground de líquidos por raymarching con pins, deformación y presets.",
    tags: ["Raymarch", "Pins", "Shader"],
  },
  {
    slug: "eter-draw-lab",
    title: "Draw Lab",
    description: "Dibujá un trazo y extruilo a 3D, con materiales, DOF y presets con miniatura.",
    tags: ["Trazo → 3D", "DOF", "Presets"],
  },
  {
    slug: "eter-typografy",
    title: "Typografy",
    description: "Tipografía 3D con vidrio líquido, metaballs y grano editorial.",
    tags: ["Texto 3D", "Glass", "Editorial"],
  },
  {
    slug: "eter-td-nodes",
    title: "TD Nodes",
    description: "Pipeline visual por nodos estilo TouchDesigner: fondo, objetos y post.",
    tags: ["Nodos", "Pipeline", "Post"],
  },
  {
    slug: "eter-2design",
    title: "2Design",
    description: "Efectos sobre imágenes en tiempo real: feedback, bloom, TAA y grabación.",
    tags: ["Imagen", "FX", "Grabación"],
  },
];
