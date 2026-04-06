/**
 * Sistema de Layers tipo Figma con agrupación por tipo
 * - Carpetas automáticas por tipo de objeto
 * - Auto-focus de cámara al seleccionar
 * - Jerarquía visual
 */

import * as THREE from "three";
import { getSelectableRoots, setSelected, setSoloTarget, frameSelected } from "../core/selection";
import { applyVisibility, applySolo, toggleLock } from "../core/visibility";
import { layersEl, selName } from "./dom";
import { soloTarget, selected } from "../core/selection";

const collapsedGroups = new Set<string>();

// Referencia a cámara y orbit para auto-focus
let cameraRef: THREE.PerspectiveCamera | null = null;
let orbitRef: any = null;

/**
 * Inicializa las referencias de cámara para auto-focus
 */
export function initLayerCamera(camera: THREE.PerspectiveCamera, orbit: any): void {
  cameraRef = camera;
  orbitRef = orbit;
}

const typeIcons: Record<string, string> = {
  Sphere: '🔵',
  Plane: '⬜',
  Cube: '🟫',
  Torus: '🍩',
  Cylinder: '🧱',
  Cone: '📐',
  WaterDrop: '💧',
  MercuryBlob: '🪩',
  Crystal: '💎',
  Hologram: '🔮',
  NeonRing: '💡',
  PlasmaSphere: '⚡',
  Knot: '🔗',
  GlassOrb: '✨',
  Metaballs: '🫧',
  ImagePlane: '🖼️',
  Liquid: '🌊',
  default: '◻️'
};

const typeCategories: Record<string, string> = {
  Sphere: 'Básicos',
  Plane: 'Básicos',
  Cube: 'Básicos',
  Torus: 'Básicos',
  Cylinder: 'Básicos',
  Cone: 'Básicos',
  WaterDrop: 'Líquidos',
  MercuryBlob: 'Líquidos',
  Metaballs: 'Líquidos',
  Liquid: 'Líquidos',
  Crystal: 'Especiales',
  Hologram: 'Especiales',
  GlassOrb: 'Especiales',
  Knot: 'Especiales',
  NeonRing: 'Luminosos',
  PlasmaSphere: 'Luminosos',
  ImagePlane: 'Imágenes',
  default: 'Otros'
};

function getIcon(name: string): string {
  return typeIcons[name] || typeIcons.default;
}

function getCategory(name: string): string {
  return typeCategories[name] || typeCategories.default;
}

/**
 * Agrupa objetos por categoría
 */
function groupByCategory(objects: THREE.Object3D[]): Map<string, THREE.Object3D[]> {
  const groups = new Map<string, THREE.Object3D[]>();
  
  for (const obj of objects) {
    const baseName = obj.name.replace(/\d+$/, '').replace(/_\d+$/, '');
    const category = getCategory(baseName);
    
    if (!groups.has(category)) {
      groups.set(category, []);
    }
    groups.get(category)!.push(obj);
  }
  
  return groups;
}

/**
 * Renderiza un item de layer
 */
function createLayerItem(
  obj: THREE.Object3D,
  scene: THREE.Scene,
  isChild: boolean = false
): HTMLElement {
  const item = document.createElement('div');
  item.className = 'layer-item' + (selected === obj ? ' selected' : '');
  if (isChild) {
    item.classList.add('child');
    item.style.paddingLeft = '28px';
  }
  item.style.marginBottom = '6px';

  // Evitar duplicados visuales: si hay otro objeto con el mismo nombre, agregar sufijo
  const siblings = Array.from(document.querySelectorAll('.layer-item .layer-name')).map(e => e.textContent);
  let displayName = obj.name || obj.type || 'Object';
  let count = siblings.filter(n => n === displayName).length;
  if (count > 0) displayName += ` (${count+1})`;
  
  // Icon
  const icon = document.createElement('span');
  icon.className = 'layer-icon';
  const baseName = obj.name.replace(/\d+$/, '').replace(/_\d+$/, '');
  icon.textContent = getIcon(baseName);
  
  // Name
  const name = document.createElement('span');
  name.className = 'layer-name';
  name.textContent = displayName;
  
  // Actions
  const actions = document.createElement('div');
  actions.className = 'layer-actions';
  
  const eyeBtn = document.createElement('button');
  eyeBtn.textContent = obj.userData.visible !== false ? '👁' : '○';
  eyeBtn.className = obj.userData.visible !== false ? 'active' : '';
  eyeBtn.title = 'Visibility';
  eyeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    obj.userData.visible = !(obj.userData.visible !== false);
    applyVisibility(scene);
    applySolo(scene, soloTarget);
    refreshLayers(scene);
  });
  
  const lockBtn = document.createElement('button');
  lockBtn.textContent = obj.userData.locked ? '🔒' : '○';
  lockBtn.className = obj.userData.locked ? 'active' : '';
  lockBtn.title = 'Lock';
  lockBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleLock(obj, selected, scene);
    refreshLayers(scene);
  });
  
  actions.appendChild(eyeBtn);
  actions.appendChild(lockBtn);
  
  item.appendChild(icon);
  item.appendChild(name);
  item.appendChild(actions);
  
  // Click to select + auto-focus
  item.addEventListener('click', () => {
    setSelected(obj, scene);
    
    // Auto-focus camera on selected object
    if (cameraRef && orbitRef) {
      frameSelected(cameraRef, orbitRef);
    }
  });
  
  // Double click to rename
  item.addEventListener('dblclick', (e) => {
    e.stopPropagation();
    const input = document.createElement('input');
    input.type = 'text';
    input.value = obj.name || '';
    input.style.cssText = 'flex:1; font-size:11px; padding:2px 4px; border:1px solid #ccc; border-radius:4px;';
    
    name.replaceWith(input);
    input.focus();
    input.select();
    
    const finish = () => {
      obj.name = input.value.trim() || obj.name;
      if (selected === obj) selName.textContent = obj.name;
      refreshLayers(scene);
    };
    
    input.addEventListener('blur', finish);
    input.addEventListener('keydown', (ke) => {
      if (ke.key === 'Enter') finish();
      if (ke.key === 'Escape') refreshLayers(scene);
    });
  });
  
  return item;
}

/**
 * Renderiza una carpeta de categoría
 */
function createCategoryFolder(
  category: string,
  objects: THREE.Object3D[],
  scene: THREE.Scene,
  container: HTMLElement
): void {
  const isCollapsed = collapsedGroups.has(category);
  
  // Folder header
  const folder = document.createElement('div');
  folder.className = 'layer-folder';
  folder.innerHTML = `
    <span class="folder-expand">${isCollapsed ? '▶' : '▼'}</span>
    <span class="folder-icon">📁</span>
    <span class="folder-name">${category}</span>
    <span class="folder-count">(${objects.length})</span>
  `;
  folder.style.cssText = 'display:flex; align-items:center; gap:6px; padding:6px 8px; cursor:pointer; font-size:12px; font-weight:500; background:#f5f5f5; border-bottom:1px solid #eee;';
  
  folder.addEventListener('click', () => {
    if (collapsedGroups.has(category)) {
      collapsedGroups.delete(category);
    } else {
      collapsedGroups.add(category);
    }
    refreshLayers(scene);
  });
  
  container.appendChild(folder);
  
  // Folder contents
  if (!isCollapsed) {
    for (const obj of objects) {
      container.appendChild(createLayerItem(obj, scene, true));
    }
  }
}

/**
 * Actualiza la lista de layers con agrupación por categoría
 */
export function refreshLayers(scene: THREE.Scene): void {
  const container = document.getElementById('layers');
  if (!container) return;
  
  container.innerHTML = '';
  const roots = getSelectableRoots(scene);
  
  // Update count
  const countEl = document.getElementById('layerCount');
  if (countEl) {
    countEl.textContent = `(${roots.length})`;
  }
  
  if (!roots.length) {
    container.innerHTML = '<div class="hint" style="padding:12px;text-align:center;">No objects.<br>Add primitives or import.</div>';
    return;
  }
  
  // Group by category
  const groups = groupByCategory(roots);
  
  // Render each category folder
  const categoryOrder = ['Básicos', 'Líquidos', 'Especiales', 'Luminosos', 'Imágenes', 'Otros'];
  
  for (const category of categoryOrder) {
    const objects = groups.get(category);
    if (objects && objects.length > 0) {
      createCategoryFolder(category, objects, scene, container);
    }
  }
}

/**
 * Selecciona layer por índice
 */
export function selectLayerByIndex(scene: THREE.Scene, index: number): void {
  const roots = getSelectableRoots(scene);
  if (index >= 0 && index < roots.length) {
    setSelected(roots[index], scene);
    if (cameraRef && orbitRef) {
      frameSelected(cameraRef, orbitRef);
    }
  }
}

/**
 * Obtiene el número de layers
 */
export function getLayerCount(scene: THREE.Scene): number {
  return getSelectableRoots(scene).length;
}
