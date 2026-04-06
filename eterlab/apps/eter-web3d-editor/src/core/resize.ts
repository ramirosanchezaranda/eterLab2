import * as THREE from "three";

export function initResize(
  renderer: THREE.WebGLRenderer,
  camera: THREE.PerspectiveCamera,
  composer: any,
  getPaused: () => boolean
) {
  const canvas = renderer.domElement;
  
  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    
    // Mantener el pixelRatio actual (no cambiarlo en resize)
    renderer.getPixelRatio(); // read current ratio (kept for renderer state)
    
    renderer.setSize(width, height, false);
    
    if (composer) {
      composer.setSize(width, height);
    }
    
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    
    if (getPaused()) {
      if (composer) {
        composer.render();
      } else {
        renderer.render((renderer as any).scene, camera);
      }
    }
  }
  
  return { resize };
}