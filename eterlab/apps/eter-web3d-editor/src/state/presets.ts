// ARCHIVO CORREGIDO: apps/eter-web3d-editor/src/state/presets.ts
// Cambios:
// 1. Prefijados parámetros no usados con _ en initPresetHandlers

/**
 * Helpers de presets (globales y por objeto)
 * Serializa y aplica presets usando localStorage
 */

export function getStore(key: string): any {
  try {
    return JSON.parse(localStorage.getItem(key) || "{}");
  } catch {
    return {};
  }
}
export function setStore(key: string, obj: any) {
  localStorage.setItem(key, JSON.stringify(obj));
}

export function refreshPresetLists(
  presetKey: string,
  objPresetKey: string,
  presetListEl: HTMLSelectElement,
  objPresetListEl: HTMLSelectElement,
) {
  const presets = getStore(presetKey);
  presetListEl.innerHTML = "";
  const names = Object.keys(presets).sort();
  if (!names.length) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "—";
    presetListEl.appendChild(opt);
  } else {
    for (const n of names) {
      const opt = document.createElement("option");
      opt.value = n;
      opt.textContent = n;
      presetListEl.appendChild(opt);
    }
  }

  const objp = getStore(objPresetKey);
  objPresetListEl.innerHTML = "";
  const onames = Object.keys(objp).sort();
  if (!onames.length) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "—";
    objPresetListEl.appendChild(opt);
  } else {
    for (const n of onames) {
      const opt = document.createElement("option");
      opt.value = n;
      opt.textContent = n;
      objPresetListEl.appendChild(opt);
    }
  }
}

export function serializeMaterial(m: any) {
  if (!m || !m.isMeshPhysicalMaterial) return null;
  return {
    color: m.color.getHex(),
    emissive: m.emissive ? m.emissive.getHex() : 0x000000,
    metalness: m.metalness ?? 0,
    roughness: m.roughness ?? 0.3,
    transmission: m.transmission ?? 0,
    thickness: m.thickness ?? 0,
    ior: m.ior ?? 1.35,
    envMapIntensity: m.envMapIntensity ?? 1.0,
    clearcoat: m.clearcoat ?? 0,
    clearcoatRoughness: m.clearcoatRoughness ?? 0,
    iridescence: m.iridescence ?? 0,
    iridescenceIOR: m.iridescenceIOR ?? 1.3,
    iridescenceThicknessRange: m.iridescenceThicknessRange ?? [120, 420],
  };
}

export function applySerializedMaterial(m: any, rec: any) {
  if (!m || !rec) return;
  m.color.setHex(rec.color ?? 0xffffff);
  if (m.emissive) m.emissive.setHex(rec.emissive ?? 0x000000);
  m.metalness = rec.metalness ?? m.metalness;
  m.roughness = rec.roughness ?? m.roughness;
  if ("transmission" in m) m.transmission = rec.transmission ?? m.transmission;
  if ("thickness" in m) m.thickness = rec.thickness ?? m.thickness;
  if ("ior" in m) m.ior = rec.ior ?? m.ior;
  m.envMapIntensity = rec.envMapIntensity ?? m.envMapIntensity;
  m.clearcoat = rec.clearcoat ?? m.clearcoat;
  m.clearcoatRoughness = rec.clearcoatRoughness ?? m.clearcoatRoughness;
  if ("iridescence" in m) {
    m.iridescence = rec.iridescence ?? m.iridescence;
    m.iridescenceIOR = rec.iridescenceIOR ?? m.iridescenceIOR;
    m.iridescenceThicknessRange = rec.iridescenceThicknessRange ?? m.iridescenceThicknessRange;
  }
  m.needsUpdate = true;
}

export function serializeRootObject(
  root: any,
  deform: any,
  firstPhysicalMaterial: (obj: any) => any,
  MarchingCubes: any,
) {
  const base: any = {
    name: root.name || root.type,
    type: root instanceof MarchingCubes ? "metaballs" : "object",
    position: root.position.toArray(),
    rotation: [root.rotation.x, root.rotation.y, root.rotation.z],
    scale: root.scale.toArray(),
    visible: root.userData.visible !== false,
    locked: !!root.userData.locked,
    material: serializeMaterial(firstPhysicalMaterial(root)),
    deform: { ...deform },
  };
  if (root instanceof MarchingCubes) {
    base.metaballs = { isolation: root.isolation, balls: root.userData.balls || [] };
  }
  return base;
}

export function clearSceneObjects(
  getSelectableRoots: () => any[],
  transform: any,
  scene: any,
  selName: HTMLElement,
  applySolo: () => void,
) {
  const roots = getSelectableRoots();
  for (const o of roots) {
    transform.detach();
    scene.remove(o);
    o.traverse?.((n: any) => {
      if (n.isMesh) {
        n.geometry?.dispose?.();
        if (Array.isArray(n.material))
          n.material.forEach((mm: any) => {
            mm?.dispose?.();
          });
        else n.material?.dispose?.();
      }
    });
  }
  // selected, soloTarget deben ser gestionados en el estado global
  selName.textContent = "—";
  applySolo();
}

/**
 * Inicializa los handlers de eventos para presets
 * Nota: Los parámetros están prefijados con _ porque actualmente son stubs
 * pero se mantienen para compatibilidad futura cuando se implementen
 */
export function initPresetHandlers(
  _scene: any,
  _renderer: any,
  _composer: any,
  _bloomPass: any,
  _caPass: any,
  _grainPass: any,
  _deform: any,
) {
  // Esta función se puede expandir para manejar eventos de presets
  // Por ahora es un stub para evitar errores
  console.log("✅ Preset handlers initialized");
}
