// Presets de material para el objeto seleccionado.
import type * as THREE from "three";
import {
  applyMaterialPreset,
  makeCeramic,
  makeChrome,
  makeCopper,
  makeCrystal,
  makeDeepWater,
  makeFrostedGlass,
  makeGlass,
  makeGold,
  makeHolographic,
  makeHoney,
  makeIridescent,
  makeLiquidGlassAggressive,
  makeLiquidGlassEditorial,
  makeLiquidGlassSubtle,
  makeMercury,
  makeNeonGlow,
  makeObsidian,
  makeOil,
  makePearl,
  makePlasma,
  makeRoseGold,
  makeVelvet,
  makeWater,
} from "../core/materials";
import { refreshMaterialUI } from "../ui/material";

const PRESETS: Record<string, () => THREE.Material> = {
  matChrome: makeChrome,
  matGlass: makeGlass,
  matIridescent: makeIridescent,
  matLiquidSubtle: makeLiquidGlassSubtle,
  matLiquidEditorial: makeLiquidGlassEditorial,
  matLiquidAgro: makeLiquidGlassAggressive,
  matWater: makeWater,
  matDeepWater: makeDeepWater,
  matMercury: makeMercury,
  matHoney: makeHoney,
  matOil: makeOil,
  matHolographic: makeHolographic,
  matNeonGlow: makeNeonGlow,
  matPlasma: makePlasma,
  matCrystal: makeCrystal,
  matGold: makeGold,
  matRoseGold: makeRoseGold,
  matCopper: makeCopper,
  matObsidian: makeObsidian,
  matPearl: makePearl,
  matVelvet: makeVelvet,
  matCeramic: makeCeramic,
  matFrostedGlass: makeFrostedGlass,
};

export function initMaterialPanel(): void {
  for (const [id, make] of Object.entries(PRESETS)) {
    document.getElementById(id)?.addEventListener("click", () => {
      applyMaterialPreset(make);
      refreshMaterialUI();
    });
  }
}
