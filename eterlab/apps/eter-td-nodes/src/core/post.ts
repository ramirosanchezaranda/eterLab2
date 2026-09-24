// ── Post FX pipeline + Node Graph ──

import * as THREE from "three";
import { renderer, scene, camera, orbit, isWebGL2, HDRType } from "./scene";
import { settings, nodeDefs, nodeState, nodePos, presetsByMode, SCOPE } from "../state/settings";
import { appState } from "../state/app";
import {
  canvas,
  statusText,
  statusSub,
  bgAEl,
  bgBEl,
  globalModeEl,
  btnMouse,
  btnToggleNodes,
  nodeOverlay,
  nodeSvg,
} from "../ui/dom";

// ---------- Fullscreen Pass System ----------
const fsScene = new THREE.Scene();
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const fsQuad = new THREE.Mesh(
  new THREE.PlaneGeometry(2, 2),
  new THREE.MeshBasicMaterial({ color: 0x000000 }),
) as THREE.Mesh<THREE.PlaneGeometry, THREE.Material>;
fsScene.add(fsQuad);

function makePass(fragmentShader: string, uniforms: Record<string, any>) {
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 vUv;
      void main(){
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader,
    depthTest: false,
    depthWrite: false,
  });
  return mat;
}

function renderPass(material: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) {
  fsQuad.material = material as unknown as THREE.Material;
  renderer.setRenderTarget(target);
  renderer.render(fsScene, fsCam);
  renderer.setRenderTarget(null);
}

// ---------- Shaders ----------
const bgPass = makePass(
  /*glsl*/ `
  precision highp float;
  varying vec2 vUv;
  uniform vec3 uA;
  uniform vec3 uB;
  uniform float uMix;
  uniform float uVig;
  uniform float uNoise;
  uniform float uNoiseScale;
  uniform float uTime;
  uniform float uFlow;

  float hash(vec2 p){
    p = fract(p*vec2(123.34, 345.45));
    p += dot(p, p+34.345);
    return fract(p.x*p.y);
  }

  void main(){
    vec2 uv = vUv;
    float t = uTime * uFlow;
    uv += vec2(sin(uv.y*2.1 + t)*0.01, cos(uv.x*1.7 - t)*0.01);

    vec3 c = mix(uA, uB, smoothstep(0.0, 1.0, uv.y*uMix + uv.x*(1.0-uMix)));
    vec2 d = vUv - 0.5;
    float vig = smoothstep(0.95, 0.25, dot(d,d));
    c *= mix(1.0, vig, uVig);

    float n = hash(floor(vUv*uNoiseScale*900.0) + fract(uTime)*100.0) - 0.5;
    c += n * uNoise;

    gl_FragColor = vec4(c, 1.0);
  }
`,
  {
    uA: { value: new THREE.Color(bgAEl.value) },
    uB: { value: new THREE.Color(bgBEl.value) },
    uMix: { value: settings.bg.mix },
    uVig: { value: settings.bg.vignette },
    uNoise: { value: settings.bg.noise },
    uNoiseScale: { value: settings.bg.noiseScale },
    uTime: { value: 0 },
    uFlow: { value: settings.bg.flow },
  },
);

const compositePass = makePass(
  /*glsl*/ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tBG;
  uniform sampler2D tOBJ;
  void main(){
    vec4 bg = texture2D(tBG, vUv);
    vec4 ob = texture2D(tOBJ, vUv);
    vec3 rgb = mix(bg.rgb, ob.rgb, ob.a);
    gl_FragColor = vec4(rgb, 1.0);
  }
`,
  {
    tBG: { value: null },
    tOBJ: { value: null },
  },
);

const bloomExtractPass = makePass(
  /*glsl*/ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tInput;
  uniform float uThreshold;
  uniform float uKnee;
  uniform float uIntensity;

  // three >= r16x ya inyecta luminance() en ShaderMaterial: nombre propio para evitar colisión.
  float lumaRec709(vec3 c){ return dot(c, vec3(0.2126,0.7152,0.0722)); }

  void main(){
    vec3 c = texture2D(tInput, vUv).rgb;
    float l = lumaRec709(c);
    float knee = max(uThreshold * uKnee, 1e-5);
    float x = max(l - uThreshold, 0.0);
    float soft = clamp(x / knee, 0.0, 1.0);
    float w = soft*soft*(3.0 - 2.0*soft);
    vec3 outC = c * w * uIntensity;
    gl_FragColor = vec4(outC, 1.0);
  }
`,
  {
    tInput: { value: null },
    uThreshold: { value: 1.0 },
    uKnee: { value: 0.5 },
    uIntensity: { value: 1.0 },
  },
);

const downsamplePass = makePass(
  /*glsl*/ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tInput;
  uniform vec2 uTexel;
  void main(){
    vec2 o = uTexel;
    vec3 a = texture2D(tInput, vUv + vec2(-o.x,-o.y)).rgb;
    vec3 b = texture2D(tInput, vUv + vec2( o.x,-o.y)).rgb;
    vec3 c = texture2D(tInput, vUv + vec2(-o.x, o.y)).rgb;
    vec3 d = texture2D(tInput, vUv + vec2( o.x, o.y)).rgb;
    gl_FragColor = vec4((a+b+c+d)*0.25, 1.0);
  }
`,
  {
    tInput: { value: null },
    uTexel: { value: new THREE.Vector2(1, 1) },
  },
);

const blurPass = makePass(
  /*glsl*/ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tInput;
  uniform vec2 uTexel;
  uniform vec2 uDir;
  uniform float uSigma;

  float gaussian(float x, float s){ return exp(-(x*x)/(2.0*s*s)); }

  void main(){
    vec3 acc = vec3(0.0);
    float wsum = 0.0;
    for(int i=-4;i<=4;i++){
      float fi = float(i);
      float w = gaussian(fi, uSigma);
      vec2 uv = vUv + uDir * uTexel * fi;
      acc += texture2D(tInput, uv).rgb * w;
      wsum += w;
    }
    gl_FragColor = vec4(acc / max(wsum, 1e-5), 1.0);
  }
`,
  {
    tInput: { value: null },
    uTexel: { value: new THREE.Vector2(1, 1) },
    uDir: { value: new THREE.Vector2(1, 0) },
    uSigma: { value: 3.0 },
  },
);

const upsampleAddPass = makePass(
  /*glsl*/ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tLow;
  uniform sampler2D tHigh;
  uniform float uGain;
  void main(){
    vec3 hi = texture2D(tHigh, vUv).rgb;
    vec3 lo = texture2D(tLow, vUv).rgb;
    gl_FragColor = vec4(hi + lo*uGain, 1.0);
  }
`,
  {
    tLow: { value: null },
    tHigh: { value: null },
    uGain: { value: 1.0 },
  },
);

const bloomCompositePass = makePass(
  /*glsl*/ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tBase;
  uniform sampler2D tBloom;
  uniform float uBloomGain;
  void main(){
    vec3 b = texture2D(tBase, vUv).rgb;
    vec3 g = texture2D(tBloom, vUv).rgb;
    gl_FragColor = vec4(b + g*uBloomGain, 1.0);
  }
`,
  {
    tBase: { value: null },
    tBloom: { value: null },
    uBloomGain: { value: 0.8 },
  },
);

const chromPass = makePass(
  /*glsl*/ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tInput;
  uniform float uAmount;
  uniform float uEdgeBoost;
  uniform vec2 uCenter;
  uniform vec2 uMouse;
  uniform float uMouseOn;

  float lum(vec3 c){ return dot(c, vec3(0.2126,0.7152,0.0722)); }

  void main(){
    vec2 center = mix(uCenter, uMouse, uMouseOn);
    vec2 d = vUv - center;
    float r2 = dot(d,d);
    vec3 base = texture2D(tInput, vUv).rgb;
    float e = smoothstep(0.18, 1.0, r2);
    float l = lum(base);
    float k = 1.0 + uEdgeBoost * smoothstep(0.6, 2.0, l);
    vec2 off = d * (uAmount * e * k);

    float R = texture2D(tInput, vUv + off).r;
    float G = texture2D(tInput, vUv).g;
    float B = texture2D(tInput, vUv - off).b;
    gl_FragColor = vec4(R,G,B,1.0);
  }
`,
  {
    tInput: { value: null },
    uAmount: { value: 0.0008 },
    uEdgeBoost: { value: 0.6 },
    uCenter: { value: new THREE.Vector2(0.5, 0.5) },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    uMouseOn: { value: 0.0 },
  },
);

const grainPass = makePass(
  /*glsl*/ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tInput;
  uniform float uTime;
  uniform float uAmount;
  uniform float uScale;
  uniform vec2 uResolution;

  float hash(vec2 p){
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main(){
    vec3 c = texture2D(tInput, vUv).rgb;
    vec2 px = vUv * uResolution;
    float j = hash(px + uTime*60.0);
    float n = hash(floor(px/uScale) + vec2(j, 1.0-j)) - 0.5;
    c += n * uAmount;
    gl_FragColor = vec4(c, 1.0);
  }
`,
  {
    tInput: { value: null },
    uTime: { value: 0 },
    uAmount: { value: 0.02 },
    uScale: { value: 1.0 },
    uResolution: { value: new THREE.Vector2(1, 1) },
  },
);

const vignettePass = makePass(
  /*glsl*/ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tInput;
  uniform float uAmount;
  uniform float uSoft;
  void main(){
    vec3 c = texture2D(tInput, vUv).rgb;
    vec2 d = vUv - 0.5;
    float r2 = dot(d,d);
    float v = smoothstep(0.8, uSoft, r2);
    c *= mix(1.0, v, uAmount);
    gl_FragColor = vec4(c, 1.0);
  }
`,
  {
    tInput: { value: null },
    uAmount: { value: 0.25 },
    uSoft: { value: 0.22 },
  },
);

const finalPass = makePass(
  /*glsl*/ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tInput;
  uniform float uExposure;
  uniform float uDither;
  uniform float uTime;
  uniform vec2 uResolution;

  vec3 tonemapACES(vec3 x){
    float a=2.51, b=0.03, c=2.43, d=0.59, e=0.14;
    return clamp((x*(a*x+b))/(x*(c*x+d)+e), 0.0, 1.0);
  }
  float hash12(vec2 p){
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main(){
    vec3 c = texture2D(tInput, vUv).rgb * uExposure;
    c = tonemapACES(c);
    vec2 px = vUv * uResolution;
    float n = hash12(px + uTime*60.0) - 0.5;
    c += (n * uDither) / 255.0;
    c = pow(c, vec3(1.0/2.2));
    gl_FragColor = vec4(c, 1.0);
  }
`,
  {
    tInput: { value: null },
    uExposure: { value: settings.post.exposure },
    uDither: { value: settings.post.dither },
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(1, 1) },
  },
);

const previewPass = makePass(
  /*glsl*/ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tInput;
  uniform float uExposure;

  vec3 tonemapACES(vec3 x){
    float a=2.51, b=0.03, c=2.43, d=0.59, e=0.14;
    return clamp((x*(a*x+b))/(x*(c*x+d)+e), 0.0, 1.0);
  }

  void main(){
    vec3 c = texture2D(tInput, vUv).rgb * uExposure;
    c = tonemapACES(c);
    c = pow(c, vec3(1.0/2.2));
    gl_FragColor = vec4(c, 1.0);
  }
`,
  {
    tInput: { value: null },
    uExposure: { value: 1.0 },
  },
);

// ---------- Render Targets ----------
let W = 1,
  H = 1;
const rtOptsHDR = {
  type: HDRType,
  format: THREE.RGBAFormat,
  minFilter: THREE.LinearFilter,
  magFilter: THREE.LinearFilter,
  depthBuffer: false,
  stencilBuffer: false,
};
const rtOptsLDR = {
  type: THREE.UnsignedByteType,
  format: THREE.RGBAFormat,
  minFilter: THREE.LinearFilter,
  magFilter: THREE.LinearFilter,
  depthBuffer: false,
  stencilBuffer: false,
};

let rtBG0: THREE.WebGLRenderTarget;
let rtBG1: THREE.WebGLRenderTarget;
let rtOBJ0: THREE.WebGLRenderTarget;
let rtOBJ1: THREE.WebGLRenderTarget;
let rtSCN0: THREE.WebGLRenderTarget;
let rtSCN1: THREE.WebGLRenderTarget;
let rtBloomExtract: THREE.WebGLRenderTarget;

const bloomMips: Array<{
  rtA: THREE.WebGLRenderTarget;
  rtB: THREE.WebGLRenderTarget;
  w: number;
  h: number;
}> = [];

const nodePreviewRT = new Map<string, THREE.WebGLRenderTarget>();
const nodePreviewCanvas = new Map<string, HTMLCanvasElement>();

function makeRT(w: number, h: number, opts: any) {
  const rt = new THREE.WebGLRenderTarget(w, h, opts);
  rt.texture.colorSpace = THREE.NoColorSpace;
  return rt;
}

function allocBloomMips(baseW: number, baseH: number, maxMips = 6) {
  bloomMips.length = 0;
  let w = Math.max(2, Math.floor(baseW / 2));
  let h = Math.max(2, Math.floor(baseH / 2));
  for (let i = 0; i < maxMips; i++) {
    bloomMips.push({
      w,
      h,
      rtA: makeRT(w, h, rtOptsHDR),
      rtB: makeRT(w, h, rtOptsHDR),
    });
    w = Math.max(2, Math.floor(w / 2));
    h = Math.max(2, Math.floor(h / 2));
  }
}

function disposeRT(rt?: THREE.WebGLRenderTarget) {
  if (rt) rt.dispose();
}

// ---------- Node System ----------
const linkDefs: Array<[string, string]> = [
  ["input", "bloom"],
  ["bloom", "chrom"],
  ["chrom", "grain"],
  ["grain", "vignette"],
  ["vignette", "output"],
];

const nodeEls = new Map<string, HTMLElement>();
type NodeId = keyof typeof nodeState;

function makeNodeEl(def: any) {
  const el = document.createElement("div");
  el.className = "node";
  el.dataset.id = def.id;

  const hdr = document.createElement("div");
  hdr.className = "hdr";

  const title = document.createElement("div");
  title.className = "title";
  title.innerHTML = `${def.title} <span class="badge">${def.badge}</span>`;

  const toggles = document.createElement("div");
  toggles.className = "toggles";

  const chipOn = document.createElement("div");
  chipOn.className = "chip active";
  chipOn.textContent = "ON";
  chipOn.title = "Habilita/deshabilita este nodo";
  chipOn.onclick = () => {
    def.enabled = !def.enabled;
    chipOn.classList.toggle("active", def.enabled);
    chipOn.textContent = def.enabled ? "ON" : "OFF";
  };

  toggles.appendChild(chipOn);
  hdr.append(title, toggles);

  const body = document.createElement("div");
  body.className = "body";

  const prev = document.createElement("canvas");
  prev.className = "preview";
  prev.width = 160;
  prev.height = 64;
  body.appendChild(prev);
  nodePreviewCanvas.set(def.id, prev);

  const row2 = document.createElement("div");
  row2.className = "row2";

  const scopeSel = document.createElement("select");
  scopeSel.title = "Scope: dónde aplica este nodo (BACKGROUND / OBJECTS / POST)";
  scopeSel.innerHTML = `
    <option value="bg">BACKGROUND</option>
    <option value="obj">OBJECTS</option>
    <option value="post" selected>POST</option>
  `;
  scopeSel.value = def.scope;
  scopeSel.onchange = () => {
    def.scope = scopeSel.value;
  };
  row2.appendChild(scopeSel);

  const modeSel = document.createElement("select");
  modeSel.title = "Mode: usa preset global o fija un modo por nodo";
  modeSel.innerHTML = `
    <option value="global" selected>GLOBAL</option>
    <option value="subtle">SUTIL</option>
    <option value="editorial">EDITORIAL</option>
    <option value="intense">INTENSO</option>
  `;
  const id = def.id as NodeId;
  modeSel.value = nodeState[id]?.mode || "global";
  modeSel.onchange = () => {
    nodeState[id].mode = modeSel.value;
    if (modeSel.value !== "global") {
      const mode = modeSel.value as keyof typeof presetsByMode;
      const p = presetsByMode[mode][id];
      Object.assign(nodeState[id], p);
      syncUniformsFromState(id);
    } else {
      applyGlobalMode();
    }
    updateNodeUIFromState();
  };
  row2.appendChild(modeSel);

  body.appendChild(row2);

  const paramsWrap = document.createElement("div");
  paramsWrap.style.display = "flex";
  paramsWrap.style.flexDirection = "column";
  paramsWrap.style.gap = "10px";

  function addNodeRange(
    id: NodeId,
    key: string,
    label: string,
    tip: string,
    min: number,
    max: number,
    step: number,
    fmt = (v: number) => v.toFixed(3),
  ) {
    const wrap = document.createElement("div");
    const lab = document.createElement("label");
    const val = document.createElement("span");
    lab.title = tip || "";
    val.textContent = fmt((nodeState as any)[id][key]);
    lab.innerHTML = `<span>${label}</span>`;
    lab.appendChild(val);

    const r = document.createElement("input");
    r.type = "range";
    r.min = String(min);
    r.max = String(max);
    r.step = String(step);
    r.value = String((nodeState as any)[id][key]);
    r.title = tip || "";
    r.oninput = () => {
      (nodeState as any)[id][key] = parseFloat(r.value);
      val.textContent = fmt((nodeState as any)[id][key]);
      (nodeState as any)[id].mode = "custom";
      syncUniformsFromState(id);
    };

    wrap.appendChild(lab);
    wrap.appendChild(r);
    paramsWrap.appendChild(wrap);
  }

  if (def.id === "bloom") {
    addNodeRange(
      "bloom",
      "threshold",
      "Threshold",
      "Bloom: desde qué luminancia se extrae (HDR linear).",
      0.5,
      2.5,
      0.01,
      (v) => v.toFixed(2),
    );
    addNodeRange(
      "bloom",
      "knee",
      "Knee",
      "Bloom: suaviza el umbral (menos flicker).",
      0.05,
      1.0,
      0.01,
      (v) => v.toFixed(2),
    );
    addNodeRange(
      "bloom",
      "gain",
      "Gain",
      "Bloom: cuánto se suma al color base.",
      0.0,
      2.0,
      0.01,
      (v) => v.toFixed(2),
    );
    addNodeRange(
      "bloom",
      "mips",
      "Mips",
      "Bloom: cantidad de niveles (escala del glow).",
      3,
      6,
      1,
      (v) => Math.round(v) + "",
    );
    addNodeRange(
      "bloom",
      "sigma",
      "Blur Sigma",
      "Bloom: radio relativo del blur (por mip).",
      1.5,
      5.0,
      0.05,
      (v) => v.toFixed(2),
    );
  }
  if (def.id === "chrom") {
    addNodeRange(
      "chrom",
      "amount",
      "Amount",
      "ChromAb: desplazamiento subpixel (micro).",
      0.0,
      0.003,
      0.00005,
      (v) => v.toFixed(5),
    );
    addNodeRange(
      "chrom",
      "edgeBoost",
      "Edge Boost",
      "ChromAb: más fuerte en highlights/bordes.",
      0.0,
      2.0,
      0.05,
      (v) => v.toFixed(2),
    );
    addNodeRange(
      "chrom",
      "centerX",
      "Center X",
      "Centro radial del efecto (si mouse OFF).",
      0.0,
      1.0,
      0.01,
      (v) => v.toFixed(2),
    );
    addNodeRange(
      "chrom",
      "centerY",
      "Center Y",
      "Centro radial del efecto (si mouse OFF).",
      0.0,
      1.0,
      0.01,
      (v) => v.toFixed(2),
    );
  }
  if (def.id === "grain") {
    addNodeRange("grain", "amount", "Amount", "Grain fino (anti-banding).", 0.0, 0.08, 0.001, (v) =>
      v.toFixed(3),
    );
  }
  if (def.id === "vignette") {
    addNodeRange(
      "vignette",
      "amount",
      "Amount",
      "Oscurece bordes (composición).",
      0.0,
      1.0,
      0.01,
      (v) => v.toFixed(2),
    );
    addNodeRange(
      "vignette",
      "soft",
      "Softness",
      "Radio/curva de la viñeta.",
      0.1,
      0.4,
      0.005,
      (v) => v.toFixed(3),
    );
  }

  body.appendChild(paramsWrap);
  el.append(hdr, body);

  let dragging = false,
    ox = 0,
    oy = 0;
  hdr.addEventListener("pointerdown", (e) => {
    dragging = true;
    const id = def.id;
    ox = e.clientX - nodePos[id].x;
    oy = e.clientY - nodePos[id].y;
    hdr.setPointerCapture(e.pointerId);
  });
  hdr.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const id = def.id;
    nodePos[id].x = e.clientX - ox;
    nodePos[id].y = e.clientY - oy;
    layoutNodes();
    drawLinks();
  });
  hdr.addEventListener("pointerup", (e) => {
    dragging = false;
    try {
      hdr.releasePointerCapture(e.pointerId);
    } catch {}
  });

  return el;
}

function makeSimpleNode(id: string, title: string, badge: string) {
  const el = document.createElement("div");
  el.className = "node";
  el.dataset.id = id;

  const hdr = document.createElement("div");
  hdr.className = "hdr";
  hdr.innerHTML = `<div class="title">${title} <span class="badge">${badge}</span></div><div class="toggles"></div>`;

  const body = document.createElement("div");
  body.className = "body";
  const prev = document.createElement("canvas");
  prev.className = "preview";
  prev.width = 160;
  prev.height = 64;
  body.appendChild(prev);
  nodePreviewCanvas.set(id, prev);

  const note = document.createElement("div");
  note.style.fontSize = "11px";
  note.style.opacity = ".85";
  note.textContent = id === "input" ? "Entrada (BG + Objects)" : "Salida final (post)";
  body.appendChild(note);

  el.append(hdr, body);

  let dragging = false,
    ox = 0,
    oy = 0;
  hdr.addEventListener("pointerdown", (e) => {
    dragging = true;
    ox = e.clientX - nodePos[id].x;
    oy = e.clientY - nodePos[id].y;
    hdr.setPointerCapture(e.pointerId);
  });
  hdr.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    nodePos[id].x = e.clientX - ox;
    nodePos[id].y = e.clientY - oy;
    layoutNodes();
    drawLinks();
  });
  hdr.addEventListener("pointerup", (e) => {
    dragging = false;
    try {
      hdr.releasePointerCapture(e.pointerId);
    } catch {}
  });

  return el;
}

export function initNodes(): void {
  nodeOverlay.querySelectorAll(".node").forEach((n) => {
    n.remove();
  });
  nodeEls.clear();

  const inNode = makeSimpleNode("input", "INPUT", "SCENE");
  const outNode = makeSimpleNode("output", "OUTPUT", "FINAL");

  nodeOverlay.appendChild(inNode);
  nodeOverlay.appendChild(outNode);
  nodeEls.set("input", inNode);
  nodeEls.set("output", outNode);

  for (const def of nodeDefs) {
    const el = makeNodeEl(def);
    nodeOverlay.appendChild(el);
    nodeEls.set(def.id, el);
  }

  layoutNodes();
  drawLinks();
  ensurePreviewRTs();
  updateNodeUIFromState();
}

function layoutNodes(): void {
  for (const [id, el] of nodeEls) {
    const p = nodePos[id] || { x: 40, y: 40 };
    el.style.left = p.x + "px";
    el.style.top = p.y + "px";
  }
}

function drawLinks(): void {
  const rect = nodeOverlay.getBoundingClientRect();
  nodeSvg.setAttribute("viewBox", `0 0 ${rect.width} ${rect.height}`);
  nodeSvg.setAttribute("width", String(rect.width));
  nodeSvg.setAttribute("height", String(rect.height));
  nodeSvg.innerHTML = "";

  function portPos(id: string, side: "in" | "out") {
    const el = nodeEls.get(id);
    if (!el) return { x: 0, y: 0 };
    const r = el.getBoundingClientRect();
    const x = (side === "out" ? r.right : r.left) - rect.left;
    const y = r.top + 24 - rect.top;
    return { x, y };
  }

  for (const [a, b] of linkDefs) {
    const p0 = portPos(a, "out");
    const p1 = portPos(b, "in");
    const dx = Math.max(60, (p1.x - p0.x) * 0.5);
    const d = `M ${p0.x} ${p0.y} C ${p0.x + dx} ${p0.y}, ${p1.x - dx} ${p1.y}, ${p1.x} ${p1.y}`;
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "rgba(255,255,255,.22)");
    path.setAttribute("stroke-width", "2");
    nodeSvg.appendChild(path);
  }
}

window.addEventListener("resize", () => {
  drawLinks();
});

btnToggleNodes.onclick = () => {
  const show = (nodeOverlay as HTMLElement).style.display !== "none";
  (nodeOverlay as HTMLElement).style.display = show ? "none" : "block";
  drawLinks();
};

// ---------- Sync uniforms ----------
function syncUniformsFromState(id: string): void {
  if (id === "bloom") {
    bloomExtractPass.uniforms.uThreshold.value = nodeState.bloom.threshold;
    bloomExtractPass.uniforms.uKnee.value = nodeState.bloom.knee;
    bloomExtractPass.uniforms.uIntensity.value = nodeState.bloom.intensity;
    bloomCompositePass.uniforms.uBloomGain.value = nodeState.bloom.gain;
    blurPass.uniforms.uSigma.value = nodeState.bloom.sigma;
  }
  if (id === "chrom") {
    chromPass.uniforms.uAmount.value = nodeState.chrom.amount;
    chromPass.uniforms.uEdgeBoost.value = nodeState.chrom.edgeBoost;
    chromPass.uniforms.uCenter.value.set(nodeState.chrom.centerX, nodeState.chrom.centerY);
  }
  if (id === "grain") {
    grainPass.uniforms.uAmount.value = nodeState.grain.amount;
  }
  if (id === "vignette") {
    vignettePass.uniforms.uAmount.value = nodeState.vignette.amount;
    vignettePass.uniforms.uSoft.value = nodeState.vignette.soft;
  }
}

function updateNodeUIFromState(): void {
  for (const def of nodeDefs) {
    const el = nodeEls.get(def.id);
    if (!el) continue;
    const selects = el.querySelectorAll("select");
    if (selects.length >= 2) {
      selects[0].value = def.scope;
      const id = def.id as NodeId;
      const m = (nodeState as any)[id]?.mode || "global";
      (selects[1] as HTMLSelectElement).value = m === "custom" ? "global" : m;
    }
  }
}

// ---------- Global Mode ----------
let mouseEnabled = false;
const mouse01 = new THREE.Vector2(0.5, 0.5);
canvas.addEventListener("pointermove", (e) => {
  const rect = canvas.getBoundingClientRect();
  mouse01.set((e.clientX - rect.left) / rect.width, 1.0 - (e.clientY - rect.top) / rect.height);
});

btnMouse.onclick = () => {
  setMouseEnabled(!mouseEnabled);
};

export function setMouseEnabled(v: boolean): void {
  mouseEnabled = v;
  btnMouse.textContent = mouseEnabled ? "ON" : "OFF";
  btnMouse.classList.toggle("active", mouseEnabled);
}

export function getMouseEnabled(): boolean {
  return mouseEnabled;
}

export function applyGlobalMode(): void {
  const m = globalModeEl.value as keyof typeof presetsByMode;
  const p = presetsByMode[m];
  if (nodeState.bloom.mode === "global") {
    Object.assign(nodeState.bloom, p.bloom);
    bloomExtractPass.uniforms.uThreshold.value = nodeState.bloom.threshold;
    bloomExtractPass.uniforms.uKnee.value = nodeState.bloom.knee;
    bloomExtractPass.uniforms.uIntensity.value = nodeState.bloom.intensity;
    bloomCompositePass.uniforms.uBloomGain.value = nodeState.bloom.gain;
    blurPass.uniforms.uSigma.value = nodeState.bloom.sigma;
  }
  if (nodeState.chrom.mode === "global") {
    Object.assign(nodeState.chrom, p.chrom);
    chromPass.uniforms.uAmount.value = nodeState.chrom.amount;
    chromPass.uniforms.uEdgeBoost.value = nodeState.chrom.edgeBoost;
  }
  if (nodeState.grain.mode === "global") {
    Object.assign(nodeState.grain, p.grain);
    grainPass.uniforms.uAmount.value = nodeState.grain.amount;
  }
  if (nodeState.vignette.mode === "global") {
    Object.assign(nodeState.vignette, p.vignette);
    vignettePass.uniforms.uAmount.value = nodeState.vignette.amount;
    vignettePass.uniforms.uSoft.value = nodeState.vignette.soft;
  }
  updateNodeUIFromState();
}

globalModeEl.onchange = applyGlobalMode;

// ---------- Preview RTs ----------
function ensurePreviewRTs(): void {
  for (const [id, cv] of nodePreviewCanvas) {
    if (!nodePreviewRT.has(id)) {
      nodePreviewRT.set(id, makeRT(cv.width, cv.height, rtOptsLDR));
    }
  }
}

function blitPreviewToCanvas(nodeId: string): void {
  const rt = nodePreviewRT.get(nodeId);
  const cv = nodePreviewCanvas.get(nodeId);
  if (!rt || !cv) return;

  const w = cv.width,
    h = cv.height;
  const buf = new Uint8Array(w * h * 4);
  renderer.readRenderTargetPixels(rt, 0, 0, w, h, buf);

  const ctx = cv.getContext("2d");
  if (!ctx) return;
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    const srcRow = (h - 1 - y) * w * 4;
    const dstRow = y * w * 4;
    img.data.set(buf.subarray(srcRow, srcRow + w * 4), dstRow);
  }
  ctx.putImageData(img, 0, 0);
}

// ---------- Resize ----------
export function resize(): void {
  W = canvas.clientWidth;
  H = canvas.clientHeight;
  if (W < 2 || H < 2) return;

  renderer.setPixelRatio(settings.renderQuality);
  renderer.setSize(W, H, false);

  camera.aspect = W / H;
  camera.updateProjectionMatrix();

  [rtBG0, rtBG1, rtOBJ0, rtOBJ1, rtSCN0, rtSCN1, rtBloomExtract].forEach(disposeRT);
  bloomMips.forEach((m) => {
    m.rtA.dispose();
    m.rtB.dispose();
  });

  rtBG0 = makeRT(W, H, rtOptsHDR);
  rtBG1 = makeRT(W, H, rtOptsHDR);

  rtOBJ0 = makeRT(W, H, { ...rtOptsHDR });
  rtOBJ1 = makeRT(W, H, { ...rtOptsHDR });

  rtSCN0 = makeRT(W, H, rtOptsHDR);
  rtSCN1 = makeRT(W, H, rtOptsHDR);

  rtBloomExtract = makeRT(
    Math.max(2, Math.floor(W / 2)),
    Math.max(2, Math.floor(H / 2)),
    rtOptsHDR,
  );
  allocBloomMips(W, H, 6);

  grainPass.uniforms.uResolution.value.set(
    W * renderer.getPixelRatio(),
    H * renderer.getPixelRatio(),
  );
  finalPass.uniforms.uResolution.value.set(
    W * renderer.getPixelRatio(),
    H * renderer.getPixelRatio(),
  );

  statusText.textContent = `WebGL: ${isWebGL2 ? "OK (2)" : "OK (1)"}`;
  statusSub.textContent = `| ${W}×${H} | PR ${(renderer.getPixelRatio()).toFixed(2)} | ${appState.paused ? "PAUSED" : "LIVE"}`;
  drawLinks();
}

// ---------- Post FX per scope ----------
function applyBloom(inputTex: THREE.Texture, outRT: THREE.WebGLRenderTarget) {
  bloomExtractPass.uniforms.tInput.value = inputTex;
  bloomExtractPass.uniforms.uThreshold.value = nodeState.bloom.threshold;
  bloomExtractPass.uniforms.uKnee.value = nodeState.bloom.knee;
  bloomExtractPass.uniforms.uIntensity.value = 1.0;
  renderPass(bloomExtractPass, rtBloomExtract);

  let prevTex = rtBloomExtract.texture;
  let prevW = rtBloomExtract.width;
  let prevH = rtBloomExtract.height;

  const mipCount = Math.max(3, Math.min(6, Math.round(nodeState.bloom.mips)));
  for (let i = 0; i < mipCount; i++) {
    const m = bloomMips[i];
    downsamplePass.uniforms.tInput.value = prevTex;
    downsamplePass.uniforms.uTexel.value.set(1 / prevW, 1 / prevH);
    renderPass(downsamplePass, m.rtA);
    prevTex = m.rtA.texture;
    prevW = m.w;
    prevH = m.h;
  }

  for (let i = 0; i < mipCount; i++) {
    const m = bloomMips[i];
    blurPass.uniforms.uSigma.value = nodeState.bloom.sigma * (1.0 + i * 0.25);
    blurPass.uniforms.tInput.value = m.rtA.texture;
    blurPass.uniforms.uTexel.value.set(1 / m.w, 1 / m.h);
    blurPass.uniforms.uDir.value.set(1, 0);
    renderPass(blurPass, m.rtB);
    blurPass.uniforms.tInput.value = m.rtB.texture;
    blurPass.uniforms.uDir.value.set(0, 1);
    renderPass(blurPass, m.rtA);
  }

  for (let i = mipCount - 1; i > 0; i--) {
    const low = bloomMips[i].rtA.texture;
    const highRT = bloomMips[i - 1].rtB;
    renderPass(
      makePass(
        `precision highp float; varying vec2 vUv; uniform sampler2D t; void main(){ gl_FragColor=vec4(texture2D(t,vUv).rgb,1.0);} `,
        { t: { value: bloomMips[i - 1].rtA.texture } },
      ),
      highRT,
    );

    upsampleAddPass.uniforms.tLow.value = low;
    upsampleAddPass.uniforms.tHigh.value = highRT.texture;
    upsampleAddPass.uniforms.uGain.value = 1.0;
    renderPass(upsampleAddPass, bloomMips[i - 1].rtA);
  }

  const bloomTex = bloomMips[0].rtA.texture;

  bloomCompositePass.uniforms.tBase.value = inputTex;
  bloomCompositePass.uniforms.tBloom.value = bloomTex;
  bloomCompositePass.uniforms.uBloomGain.value = nodeState.bloom.gain;
  renderPass(bloomCompositePass, outRT);
}

function applyChrom(inputTex: THREE.Texture, outRT: THREE.WebGLRenderTarget) {
  chromPass.uniforms.tInput.value = inputTex;
  chromPass.uniforms.uAmount.value = nodeState.chrom.amount;
  chromPass.uniforms.uEdgeBoost.value = nodeState.chrom.edgeBoost;
  chromPass.uniforms.uCenter.value.set(nodeState.chrom.centerX, nodeState.chrom.centerY);
  chromPass.uniforms.uMouse.value.copy(mouse01);
  chromPass.uniforms.uMouseOn.value = mouseEnabled ? 1.0 : 0.0;
  renderPass(chromPass, outRT);
}

function applyGrain(inputTex: THREE.Texture, outRT: THREE.WebGLRenderTarget, t: number) {
  grainPass.uniforms.tInput.value = inputTex;
  grainPass.uniforms.uTime.value = t;
  grainPass.uniforms.uAmount.value = nodeState.grain.amount;
  grainPass.uniforms.uScale.value = 1.0;
  renderPass(grainPass, outRT);
}

function applyVignette(inputTex: THREE.Texture, outRT: THREE.WebGLRenderTarget) {
  vignettePass.uniforms.tInput.value = inputTex;
  vignettePass.uniforms.uAmount.value = nodeState.vignette.amount;
  vignettePass.uniforms.uSoft.value = nodeState.vignette.soft;
  renderPass(vignettePass, outRT);
}

function applyNodeChain(
  scope: string,
  inputRT: THREE.WebGLRenderTarget,
  pingA: THREE.WebGLRenderTarget,
  pingB: THREE.WebGLRenderTarget,
  t: number,
) {
  let curRT = inputRT;
  let tmpRT = pingA;
  let tmpRT2 = pingB;

  for (const def of nodeDefs) {
    if (!def.enabled) continue;
    if (def.scope !== scope) continue;

    if (def.id === "bloom") {
      applyBloom(curRT.texture, tmpRT);
      curRT = tmpRT;
      [tmpRT, tmpRT2] = [tmpRT2, tmpRT];
    }
    if (def.id === "chrom") {
      applyChrom(curRT.texture, tmpRT);
      curRT = tmpRT;
      [tmpRT, tmpRT2] = [tmpRT2, tmpRT];
    }
    if (def.id === "grain") {
      applyGrain(curRT.texture, tmpRT, t);
      curRT = tmpRT;
      [tmpRT, tmpRT2] = [tmpRT2, tmpRT];
    }
    if (def.id === "vignette") {
      applyVignette(curRT.texture, tmpRT);
      curRT = tmpRT;
      [tmpRT, tmpRT2] = [tmpRT2, tmpRT];
    }

    const prevRT = nodePreviewRT.get(def.id);
    if (prevRT) {
      previewPass.uniforms.tInput.value = curRT.texture;
      previewPass.uniforms.uExposure.value = 1.0;
      renderPass(previewPass, prevRT);
      (def as any)._lastPreviewId = def.id;
    }
  }
  return curRT;
}

// ---------- Render Loop ----------
const clock = new THREE.Clock();
let lastPreviewTime = 0;

export function loop(): void {
  orbit.update();

  const t = appState.paused ? 0.0 : clock.getElapsedTime();

  bgPass.uniforms.uA.value.set(bgAEl.value);
  bgPass.uniforms.uB.value.set(bgBEl.value);
  bgPass.uniforms.uMix.value = settings.bg.mix;
  bgPass.uniforms.uVig.value = settings.bg.vignette;
  bgPass.uniforms.uNoise.value = settings.bg.noise;
  bgPass.uniforms.uNoiseScale.value = settings.bg.noiseScale;
  bgPass.uniforms.uFlow.value = settings.bg.flow;
  bgPass.uniforms.uTime.value = t;

  renderPass(bgPass, rtBG0);

  renderer.setRenderTarget(rtOBJ0);
  renderer.setClearColor(0x000000, 0.0);
  renderer.clear(true, true, true);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  renderer.setClearColor(0x000000, 1.0);

  compositePass.uniforms.tBG.value = rtBG0.texture;
  compositePass.uniforms.tOBJ.value = rtOBJ0.texture;
  renderPass(compositePass, rtSCN0);

  {
    const prevRT = nodePreviewRT.get("input");
    if (prevRT) {
      previewPass.uniforms.tInput.value = rtSCN0.texture;
      previewPass.uniforms.uExposure.value = 1.0;
      renderPass(previewPass, prevRT);
    }
  }

  const bgFinal = applyNodeChain(SCOPE.BG, rtBG0, rtBG1, rtBG0, t);
  const objFinal = applyNodeChain(SCOPE.OBJ, rtOBJ0, rtOBJ1, rtOBJ0, t);

  compositePass.uniforms.tBG.value = bgFinal.texture;
  compositePass.uniforms.tOBJ.value = objFinal.texture;
  renderPass(compositePass, rtSCN0);

  let scnCur = rtSCN0;
  let tmpA = rtSCN1;
  for (const def of nodeDefs) {
    if (!def.enabled) continue;
    if (def.scope !== SCOPE.POST) continue;

    if (def.id === "bloom") {
      applyBloom(scnCur.texture, tmpA);
      scnCur = tmpA;
      tmpA = tmpA === rtSCN1 ? rtSCN0 : rtSCN1;
    }
    if (def.id === "chrom") {
      applyChrom(scnCur.texture, tmpA);
      scnCur = tmpA;
      tmpA = tmpA === rtSCN1 ? rtSCN0 : rtSCN1;
    }
    if (def.id === "grain") {
      applyGrain(scnCur.texture, tmpA, t);
      scnCur = tmpA;
      tmpA = tmpA === rtSCN1 ? rtSCN0 : rtSCN1;
    }
    if (def.id === "vignette") {
      applyVignette(scnCur.texture, tmpA);
      scnCur = tmpA;
      tmpA = tmpA === rtSCN1 ? rtSCN0 : rtSCN1;
    }

    const prevRT = nodePreviewRT.get(def.id);
    if (prevRT) {
      previewPass.uniforms.tInput.value = scnCur.texture;
      previewPass.uniforms.uExposure.value = 1.0;
      renderPass(previewPass, prevRT);
    }
  }

  {
    const prevRT = nodePreviewRT.get("output");
    if (prevRT) {
      previewPass.uniforms.tInput.value = scnCur.texture;
      previewPass.uniforms.uExposure.value = 1.0;
      renderPass(previewPass, prevRT);
    }
  }

  finalPass.uniforms.tInput.value = scnCur.texture;
  finalPass.uniforms.uExposure.value = settings.post.exposure;
  finalPass.uniforms.uDither.value = settings.post.dither;
  finalPass.uniforms.uTime.value = t;
  renderPass(finalPass, null);

  statusSub.textContent = `| ${W}×${H} | PR ${(renderer.getPixelRatio()).toFixed(2)} | ${appState.paused ? "PAUSED" : "LIVE"}`;

  const now = performance.now();
  if (now - lastPreviewTime > 200) {
    lastPreviewTime = now;
    if ((nodeOverlay as HTMLElement).style.display !== "none") {
      for (const [id] of nodePreviewRT) {
        blitPreviewToCanvas(id);
      }
    }
  }

  requestAnimationFrame(loop);
}
