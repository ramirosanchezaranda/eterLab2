/**
 * Sistema de diagnóstico para verificar la inicialización
 */

export async function logDiagnostics() {
  console.log('%c🔍 DIAGNÓSTICO DE INICIALIZACIÓN', 'background: #222; color: #bada55; font-size: 14px; font-weight: bold; padding: 4px');
  
  // Verificar módulos de Three.js
  try {
    const THREE = await import('three');
    console.log('✅ Three.js cargado correctamente');
  } catch (e) {
    console.error('❌ Error cargando Three.js:', e);
  }
  
  // Verificar canvas
  const canvas = document.getElementById('c');
  if (canvas) {
    console.log('✅ Canvas encontrado:', canvas);
  } else {
    console.error('❌ Canvas no encontrado');
  }
  
  // Verificar event listeners
  console.log('📊 Event listeners que deberían estar activos:');
  console.log('  - Canvas: pointerdown (selección con click)');
  console.log('  - Canvas: pointerdown + Shift (tweak)');
  console.log('  - Canvas: wheel + Shift (bloom)');
  console.log('  - Window: keydown (W/E/R/Space/F/Delete/Esc)');
  
  console.log('%c💡 TIP: Abre la pestaña Elements y busca event listeners en el canvas', 'color: #3b9eff');
}

/**
 * Prueba de controles básicos
 */
export function testControls() {
  console.log('%c🎮 TEST DE CONTROLES', 'background: #222; color: #ff6b6b; font-size: 14px; font-weight: bold; padding: 4px');
  
  const canvas = document.getElementById('c') as HTMLCanvasElement;
  if (!canvas) {
    console.error('❌ Canvas no encontrado para test');
    return;
  }
  
  // Test de event listeners
  let hasPointerDown = false;
  let hasWheel = false;
  let hasKeyDown = false;
  
  canvas.addEventListener('pointerdown', function testPointer() {
    hasPointerDown = true;
    console.log('✅ pointerdown funciona');
    canvas.removeEventListener('pointerdown', testPointer);
  }, { once: true });
  
  canvas.addEventListener('wheel', function testWheel() {
    hasWheel = true;
    console.log('✅ wheel funciona');
    canvas.removeEventListener('wheel', testWheel);
  }, { once: true });
  
  window.addEventListener('keydown', function testKey() {
    hasKeyDown = true;
    console.log('✅ keydown funciona');
    window.removeEventListener('keydown', testKey);
  }, { once: true });
  
  console.log('📝 Haz click en el canvas, gira la rueda y presiona una tecla para probar los controles');
}
