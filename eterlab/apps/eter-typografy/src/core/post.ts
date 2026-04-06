// ── Post-processing pipeline ──

import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { FXAAShader } from "three/addons/shaders/FXAAShader.js";

import { renderer, scene, camera } from "./scene";

export const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

export const bloomPass = new UnrealBloomPass(new THREE.Vector2(1024, 1024), 0.45, 0.75, 0.85);
composer.addPass(bloomPass);

export const fxaaPass = new ShaderPass(FXAAShader);
composer.addPass(fxaaPass);

const ChromAberrationShader = {
  uniforms: { tDiffuse: { value: null }, uAmount: { value: 0.0018 }, uAngle: { value: 0.0 } },
  vertexShader:
    "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} ",
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uAmount; uniform float uAngle; varying vec2 vUv;
    void main(){
      vec2 dir=vec2(cos(uAngle),sin(uAngle)); vec2 off=dir*uAmount;
      float r=texture2D(tDiffuse,vUv+off).r; float g=texture2D(tDiffuse,vUv).g; float b=texture2D(tDiffuse,vUv-off).b;
      gl_FragColor=vec4(r,g,b,1.0);
    }`,
};
export const caPass = new ShaderPass(ChromAberrationShader as any);
composer.addPass(caPass);

const GrainShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uAmount: { value: 0.012 },
    uScale: { value: 1100.0 },
  },
  vertexShader:
    "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} ",
  fragmentShader: `
    precision highp float;
    uniform sampler2D tDiffuse; uniform float uTime; uniform float uAmount; uniform float uScale; varying vec2 vUv;
    float hash(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
    void main(){
      vec4 c=texture2D(tDiffuse,vUv);
      float n=hash(floor(vUv*uScale)+fract(uTime)*100.0)-0.5;
      c.rgb += n*uAmount;
      gl_FragColor=vec4(c.rgb,1.0);
    }`,
};
export const grainPass = new ShaderPass(GrainShader as any);
composer.addPass(grainPass);

export function resizePost(w: number, h: number): void {
  composer.setSize(w, h);
  fxaaPass.material.uniforms["resolution"].value.set(
    1 / (w * renderer.getPixelRatio()),
    1 / (h * renderer.getPixelRatio()),
  );
}
