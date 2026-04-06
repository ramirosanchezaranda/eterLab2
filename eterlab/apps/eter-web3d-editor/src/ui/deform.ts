import { slidersDeform } from "./dom";
import { addSlider } from "./addSlider";
import { deform } from "../core/deform";
import { selected } from "../core/selection";
import { MarchingCubes } from "three/addons/objects/MarchingCubes.js";

/**
 * Sliders y controles para deformación de objetos.
 */
export function refreshDeformUI() {
  slidersDeform.innerHTML = "";
  addSlider(slidersDeform, {
    label: "Deform Enabled",
    tip: "Activa/desactiva la deformación por ruido en los vértices del objeto.",
    min: 0,
    max: 1,
    step: 1,
    get: () => deform.enabled,
    set: (v: number) => {
      deform.enabled = v;
    },
  });
  addSlider(slidersDeform, {
    label: "Deform Amount",
    tip: "Fuerza de la deformación (cuánto se desplaza el mesh).",
    min: 0,
    max: 1.2,
    step: 0.01,
    get: () => deform.amount,
    set: (v: number) => {
      deform.amount = v;
    },
  });
  addSlider(slidersDeform, {
    label: "Deform Scale",
    tip: "Escala del ruido (tamaño de las ondulaciones).",
    min: 0.2,
    max: 10,
    step: 0.01,
    get: () => deform.scale,
    set: (v: number) => {
      deform.scale = v;
    },
  });
  addSlider(slidersDeform, {
    label: "Deform Speed",
    tip: "Velocidad de la animación del ruido (solo si no está en Pause).",
    min: 0,
    max: 3,
    step: 0.01,
    get: () => deform.speed,
    set: (v: number) => {
      deform.speed = v;
    },
  });
  if (selected instanceof MarchingCubes) {
    addSlider(slidersDeform, {
      label: "Metaballs Isolation",
      tip: "Nivel de “umbral” del marching cubes: cambia cuánto se fusionan/separan las metaballs.",
      min: 10,
      max: 120,
      step: 1,
      get: () => (selected as any).isolation,
      set: (v: number) => {
        (selected as any).isolation = v;
      },
    });
  }
}
