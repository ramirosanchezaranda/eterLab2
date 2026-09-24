// Botones "agregar objeto": cada id del HTML crea un objeto y lo selecciona.
import type * as THREE from "three";
import { select } from "../actions";
import { addLiquid, addMetaballs } from "../core/metaballs";
import {
  addCone,
  addCrystal,
  addCube,
  addCylinder,
  addGlassOrb,
  addHologram,
  addKnot,
  addMercuryBlob,
  addNeonRing,
  addPlane,
  addPlasmaSphere,
  addSphere,
  addTorus,
  addWaterDrop,
} from "../core/primitives";

type Factory = (scene: THREE.Scene) => THREE.Object3D | null | undefined;

const FACTORIES: Record<string, Factory> = {
  btnAddSphere: addSphere,
  btnAddPlane: addPlane,
  btnAddCube: addCube,
  btnAddTorus: addTorus,
  btnAddCylinder: addCylinder,
  btnAddCone: addCone,
  btnAddKnot: addKnot,
  btnAddWaterDrop: addWaterDrop,
  btnAddMercury: addMercuryBlob,
  btnAddMetaballs: addMetaballs,
  btnAddGlassOrb: addGlassOrb,
  btnAddCrystal: addCrystal,
  btnAddHologram: addHologram,
  btnAddNeonRing: addNeonRing,
  btnAddPlasma: addPlasmaSphere,
  btnAddLiquidSunset: (scene) => addLiquid(scene, "sunset"),
  btnAddLiquidOcean: (scene) => addLiquid(scene, "ocean"),
  btnAddLiquidNeon: (scene) => addLiquid(scene, "neon"),
  btnAddLiquidAurora: (scene) => addLiquid(scene, "aurora"),
};

export function initAddObjectPanel(scene: THREE.Scene): void {
  for (const [id, create] of Object.entries(FACTORIES)) {
    document.getElementById(id)?.addEventListener("click", () => {
      const obj = create(scene);
      if (obj) select(scene, obj);
    });
  }
}
