/**
 * Shortcuts - Atajos de teclado estilo Spline para el Gizmo
 */

import type { TransformControls } from "three/addons/controls/TransformControls.js";
import { 
  enablePrecisionSnapping, 
  disableSnapping, 
  toggleGizmoSpace,
  setGizmoMode 
} from "./gizmo";

export interface ShortcutCallbacks {
  onModeChange?: (mode: 'translate' | 'rotate' | 'scale') => void;
  onSpaceChange?: (space: 'local' | 'world') => void;
  onSnappingChange?: (enabled: boolean) => void;
}

let snappingEnabled = false;
let toastTimeout: ReturnType<typeof setTimeout> | null = null;

/**
 * Muestra un toast temporal en pantalla
 */
function showToast(message: string): void {
  let toast = document.getElementById('gizmo-toast');
  
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'gizmo-toast';
    toast.style.cssText = `
      position: fixed;
      bottom: 80px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(0, 0, 0, 0.85);
      color: #fff;
      padding: 10px 20px;
      border-radius: 8px;
      font-family: 'SF Pro', -apple-system, sans-serif;
      font-size: 14px;
      font-weight: 500;
      z-index: 10000;
      pointer-events: none;
      transition: opacity 0.2s ease;
      border: 1px solid rgba(255,255,255,0.1);
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    `;
    document.body.appendChild(toast);
  }
  
  toast.textContent = message;
  toast.style.opacity = '1';
  
  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    if (toast) toast.style.opacity = '0';
  }, 1200);
}

/**
 * Vincula atajos de teclado estilo Spline al gizmo
 * W = Translate, E = Rotate, R = Scale
 * G = Toggle local/world
 * Shift = Snapping mientras se mantiene presionado
 */
export function bindGizmoShortcuts(
  gizmo: TransformControls,
  callbacks?: ShortcutCallbacks
): () => void {
  const handleKeyDown = (e: KeyboardEvent) => {
    // Ignorar si estamos escribiendo en un input
    if (isTypingInInput(e.target as Element)) return;
    
    const key = e.key.toLowerCase();
    
    switch (key) {
      case 'w':
        setGizmoMode(gizmo, 'translate');
        callbacks?.onModeChange?.('translate');
        showToast('↔️ Move (W)');
        break;
        
      case 'e':
        setGizmoMode(gizmo, 'rotate');
        callbacks?.onModeChange?.('rotate');
        showToast('🔄 Rotate (E)');
        break;
        
      case 'r':
        setGizmoMode(gizmo, 'scale');
        callbacks?.onModeChange?.('scale');
        showToast('↕️ Scale (R)');
        break;
        
      case 'g':
        const newSpace = toggleGizmoSpace(gizmo);
        callbacks?.onSpaceChange?.(newSpace);
        showToast(`🌐 Space: ${newSpace.toUpperCase()}`);
        break;
    }
    
    // Shift para snapping (usar e.shiftKey es más confiable)
    if (e.shiftKey && !snappingEnabled) {
      snappingEnabled = true;
      enablePrecisionSnapping(gizmo);
      callbacks?.onSnappingChange?.(true);
      showToast('📐 Snapping: ON');
    }
  };
  
  const handleKeyUp = (e: KeyboardEvent) => {
    // Cuando se suelta Shift
    if (!e.shiftKey && snappingEnabled) {
      snappingEnabled = false;
      disableSnapping(gizmo);
      callbacks?.onSnappingChange?.(false);
      showToast('📐 Snapping: OFF');
    }
  };
  
  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  
  // Retorna función de cleanup
  return () => {
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('keyup', handleKeyUp);
  };
}

/**
 * Verifica si el evento viene de un elemento de entrada de texto
 */
function isTypingInInput(target: Element | null): boolean {
  if (!target) return false;
  const tagName = target.tagName.toLowerCase();
  return (
    tagName === 'input' ||
    tagName === 'textarea' ||
    tagName === 'select' ||
    (target as HTMLElement).isContentEditable
  );
}

/**
 * Muestra indicador visual del modo actual (opcional, para UI)
 */
export function getModeIcon(mode: string): string {
  switch (mode) {
    case 'translate': return '↔️';
    case 'rotate': return '🔄';
    case 'scale': return '↕️';
    default: return '•';
  }
}

/**
 * Muestra indicador de espacio (opcional, para UI)
 */
export function getSpaceLabel(space: string): string {
  return space === 'local' ? 'Local' : 'World';
}
