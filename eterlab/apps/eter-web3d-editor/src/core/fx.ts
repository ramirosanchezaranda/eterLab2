import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { FXAAShader } from "three/addons/shaders/FXAAShader.js";

export let bloomPass: UnrealBloomPass;
export let fxaaPass: ShaderPass;
export let caPass: ShaderPass;
export let grainPass: ShaderPass;
export let vignettePass: ShaderPass;
export let filmPass: ShaderPass;

export function createComposer(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera
): EffectComposer {
  const composer = new EffectComposer(renderer);
  
  const canvas = renderer.domElement;
  const pixelRatio = renderer.getPixelRatio();
  composer.setPixelRatio(pixelRatio);
  composer.setSize(canvas.clientWidth, canvas.clientHeight);
  
  // 1. Render Pass básico
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);
  
  // 2. FXAA (Anti-aliasing adicional) - CRÍTICO para Spline-quality
  fxaaPass = new ShaderPass(FXAAShader);
  const resolution = new THREE.Vector2(
    canvas.clientWidth * pixelRatio,
    canvas.clientHeight * pixelRatio
  );
  fxaaPass.uniforms['resolution'].value.set(1 / resolution.x, 1 / resolution.y);
  composer.addPass(fxaaPass);
  
  // 3. Bloom MUY sutil (Spline usa bloom muy suave)
  const bloomResolution = new THREE.Vector2(
    canvas.clientWidth * pixelRatio,
    canvas.clientHeight * pixelRatio
  );
  
  bloomPass = new UnrealBloomPass(
    bloomResolution,
    0.25,  // strength - MUY bajo
    0.4,   // radius
    0.9    // threshold - alto (solo brillos muy intensos)
  );
  composer.addPass(bloomPass);
  
  // 4. Chromatic Aberration (DESACTIVADO por defecto)
  const ChromAberrationShader = {
    uniforms: {
      tDiffuse: { value: null },
      uAmount: { value: 0.0 },  // Desactivado
      uAngle: { value: 0.0 }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float uAmount;
      uniform float uAngle;
      varying vec2 vUv;
      
      void main() {
        if (uAmount == 0.0) {
          gl_FragColor = texture2D(tDiffuse, vUv);
          return;
        }
        vec2 dir = vec2(cos(uAngle), sin(uAngle));
        vec2 off = dir * uAmount;
        float r = texture2D(tDiffuse, vUv + off).r;
        float g = texture2D(tDiffuse, vUv).g;
        float b = texture2D(tDiffuse, vUv - off).b;
        gl_FragColor = vec4(r, g, b, 1.0);
      }
    `
  };
  
  caPass = new ShaderPass(ChromAberrationShader);
  caPass.enabled = false; // DESACTIVADO
  composer.addPass(caPass);
  
  // 5. Grain (DESACTIVADO por defecto)
  const GrainShader = {
    uniforms: {
      tDiffuse: { value: null },
      uTime: { value: 0 },
      uAmount: { value: 0.0 },  // Desactivado
      uScale: { value: 900.0 }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform sampler2D tDiffuse;
      uniform float uTime;
      uniform float uAmount;
      uniform float uScale;
      varying vec2 vUv;
      
      float hash(vec2 p) {
        p = fract(p * vec2(123.34, 345.45));
        p += dot(p, p + 34.345);
        return fract(p.x * p.y);
      }
      
      void main() {
        vec4 c = texture2D(tDiffuse, vUv);
        if (uAmount > 0.0) {
          float n = hash(floor(vUv * uScale) + fract(uTime) * 100.0) - 0.5;
          float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
          c.rgb += (n * uAmount) * mix(0.6, 1.0, l);
        }
        gl_FragColor = vec4(c.rgb, 1.0);
      }
    `
  };
  
  grainPass = new ShaderPass(GrainShader);
  grainPass.enabled = false; // DESACTIVADO
  composer.addPass(grainPass);

  // 6. Film/Contrast pass (subtle filmic grade)
  const FilmShader = {
    uniforms: {
      tDiffuse: { value: null },
      uIntensity: { value: 0.0 }
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uIntensity; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); if(uIntensity > 0.0){ float contrast = 1.0 + uIntensity*0.15; c.rgb = (c.rgb - 0.5) * contrast + 0.5; } gl_FragColor = c; }`
  };
  filmPass = new ShaderPass(FilmShader);
  filmPass.enabled = false;
  composer.addPass(filmPass);

  // 7. Vignette (DESACTIVADO por defecto)
  const VignetteShader = {
    uniforms: {
      tDiffuse: { value: null },
      uAmount: { value: 0.0 },
      uSmooth: { value: 0.6 }
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uAmount; uniform float uSmooth; varying vec2 vUv; void main(){ vec2 uv = vUv - 0.5; float r = length(uv); float vig = smoothstep(uSmooth, uSmooth - uAmount, r); vec4 c = texture2D(tDiffuse, vUv); c.rgb *= 1.0 - vig * uAmount * 0.6; gl_FragColor = c; }`
  };
  vignettePass = new ShaderPass(VignetteShader);
  vignettePass.enabled = false;
  composer.addPass(vignettePass);
  
  console.log('✅ Composer (Spline-quality): FXAA + Bloom sutil');
  
  return composer;
}