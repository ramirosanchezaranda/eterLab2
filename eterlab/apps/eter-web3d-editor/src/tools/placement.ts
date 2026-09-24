// Modo "placement": click en el canvas para colocar gotas, orbes de vidrio o moléculas.
import * as THREE from "three";
import { select } from "../actions";
import { makeGlass, makeIridescent } from "../core/materials";
import { addSphere } from "../core/primitives";

type PlacementType = "drops" | "glass" | "molecules";

// Altura del piso del editor (donde createScene coloca el ground).
const FLOOR = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1);

function placeDrop(scene: THREE.Scene, position: THREE.Vector3): THREE.Object3D {
  const drop = addSphere(scene);
  drop.position.copy(position);
  drop.scale.setScalar(0.15);
  drop.material = makeIridescent();
  return drop;
}

function placeGlass(scene: THREE.Scene, position: THREE.Vector3): THREE.Object3D {
  const orb = addSphere(scene);
  orb.position.copy(position);
  orb.scale.setScalar(0.28);
  orb.material = makeGlass();
  return orb;
}

function placeMolecule(scene: THREE.Scene, position: THREE.Vector3): THREE.Object3D {
  const group = new THREE.Group();
  const count = 3 + Math.floor(Math.random() * 3);
  for (let i = 0; i < count; i++) {
    const atom = addSphere(scene);
    atom.scale.setScalar(0.12 + Math.random() * 0.12);
    atom.position.set(
      (Math.random() - 0.5) * 0.4,
      (Math.random() - 0.5) * 0.4,
      (Math.random() - 0.5) * 0.4,
    );
    atom.material = makeIridescent();
    group.add(atom);
  }
  group.position.copy(position);
  group.name = "Molecule";
  group.userData._rootSelectable = true;
  scene.add(group);
  return group;
}

const PLACERS: Record<PlacementType, typeof placeDrop> = {
  drops: placeDrop,
  glass: placeGlass,
  molecules: placeMolecule,
};

export interface Placement {
  /** Si el modo está activo, coloca un objeto donde apunta el rayo. Devuelve true si colocó. */
  tryPlace(ray: THREE.Ray): boolean;
}

export function initPlacement(scene: THREE.Scene): Placement {
  let enabled = false;
  let type: PlacementType = "drops";

  const toggle = document.getElementById("btnTogglePlacement");
  toggle?.addEventListener("click", () => {
    enabled = !enabled;
    toggle.textContent = enabled ? "🖱️ Placement ON" : "🖱️ Placement";
    toggle.classList.toggle("active", enabled);
  });

  const modeSelect = document.getElementById("placementModeSelect") as HTMLSelectElement | null;
  modeSelect?.addEventListener("change", () => {
    type = modeSelect.value as PlacementType;
  });

  return {
    tryPlace(ray) {
      if (!enabled) return false;
      const point = ray.intersectPlane(FLOOR, new THREE.Vector3());
      if (!point) return false;
      select(scene, PLACERS[type](scene, point));
      return true;
    },
  };
}
