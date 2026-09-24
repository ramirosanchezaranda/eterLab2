// Presets guardados en localStorage: escena completa y objeto individual.
// El HTML todavía no tiene estos controles: sin ellos, el panel queda inactivo.
import * as THREE from "three";
import type { TransformControls } from "three/addons/controls/TransformControls.js";
import { MarchingCubes } from "three/addons/objects/MarchingCubes.js";
import { select } from "../actions";
import { deform } from "../core/deform";
import { getSelectableRoots, selected } from "../core/selection";
import { applySolo } from "../core/visibility";
import {
  applySerializedMaterial,
  clearSceneObjects,
  getStore,
  serializeRootObject,
  setStore,
} from "../state/presets";
import { firstPhysicalMaterial } from "../ui/addSlider";
import { bgColorEl, selName } from "../ui/dom";
import { refreshMaterialUI } from "../ui/material";

const GLOBAL_PRESET_KEY = "eterlab_global_presets";
const OBJ_PRESET_KEY = "eterlab_obj_presets";

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T | null;

function fillSelect(select: HTMLSelectElement | null, storeKey: string): void {
  if (!select) return;
  select.replaceChildren(...Object.keys(getStore(storeKey)).map((name) => new Option(name, name)));
}

function readName(input: HTMLInputElement | null): string | null {
  const name = input?.value.trim();
  if (!name) alert("Ingresa un nombre para el preset");
  return name || null;
}

function removePreset(storeKey: string, name: string | undefined, onDone: () => void): void {
  if (!name || !confirm(`¿Eliminar preset "${name}"?`)) return;
  const presets = getStore(storeKey);
  delete presets[name];
  setStore(storeKey, presets);
  onDone();
}

const serialize = (obj: THREE.Object3D) =>
  serializeRootObject(obj, deform, firstPhysicalMaterial, MarchingCubes);

export function initPresetsPanel(scene: THREE.Scene, transform: TransformControls): void {
  const globalName = byId<HTMLInputElement>("presetName");
  const globalList = byId<HTMLSelectElement>("presetList");
  const objName = byId<HTMLInputElement>("objPresetName");
  const objList = byId<HTMLSelectElement>("objPresetList");

  const refreshLists = () => {
    fillSelect(globalList, GLOBAL_PRESET_KEY);
    fillSelect(objList, OBJ_PRESET_KEY);
  };

  byId("btnPresetSave")?.addEventListener("click", () => {
    const name = readName(globalName);
    if (!name) return;
    const presets = getStore(GLOBAL_PRESET_KEY);
    presets[name] = {
      background: (scene.background as THREE.Color | null)?.getHexString?.() ?? "000000",
      objects: getSelectableRoots(scene).map(serialize),
    };
    setStore(GLOBAL_PRESET_KEY, presets);
    refreshLists();
  });

  // Cargar solo restaura el fondo: todavía no existe un deserializador que recree los objetos.
  byId("btnPresetLoad")?.addEventListener("click", () => {
    const data = globalList?.value && getStore(GLOBAL_PRESET_KEY)[globalList.value];
    if (!data) return;
    clearSceneObjects(
      () => getSelectableRoots(scene),
      transform,
      scene,
      selName,
      () => applySolo(scene, null),
    );
    select(scene, null);
    if (data.background) {
      scene.background = new THREE.Color(`#${data.background}`);
      if (bgColorEl) bgColorEl.value = `#${data.background}`;
    }
  });

  byId("btnPresetDelete")?.addEventListener("click", () =>
    removePreset(GLOBAL_PRESET_KEY, globalList?.value, refreshLists),
  );

  byId("btnObjPresetSave")?.addEventListener("click", () => {
    if (!selected) return alert("Selecciona un objeto primero");
    const name = readName(objName);
    if (!name) return;
    const presets = getStore(OBJ_PRESET_KEY);
    presets[name] = serialize(selected);
    setStore(OBJ_PRESET_KEY, presets);
    refreshLists();
  });

  byId("btnObjPresetLoad")?.addEventListener("click", () => {
    if (!selected) return alert("Selecciona un objeto primero");
    const data = objList?.value && getStore(OBJ_PRESET_KEY)[objList.value];
    if (!data) return;
    selected.position.fromArray(data.position);
    selected.rotation.set(data.rotation[0], data.rotation[1], data.rotation[2]);
    selected.scale.fromArray(data.scale);
    const material = data.material && firstPhysicalMaterial(selected);
    if (material) applySerializedMaterial(material, data.material);
    refreshMaterialUI();
  });

  byId("btnObjPresetDelete")?.addEventListener("click", () =>
    removePreset(OBJ_PRESET_KEY, objList?.value, refreshLists),
  );

  refreshLists();
}
