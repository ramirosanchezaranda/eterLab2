// @ts-nocheck
import * as THREE from "three";
    import { OrbitControls } from "three/addons/controls/OrbitControls.js";
    import { TransformControls } from "three/addons/controls/TransformControls.js";
    import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

    // ---------- DOM ----------
    const canvas = document.getElementById("gl");
    const statusText = document.getElementById("statusText");
    const statusSub = document.getElementById("statusSub");
    const layersEl = document.getElementById("layers");
    const selName = document.getElementById("selName");

    const bgAEl = document.getElementById("bgA");
    const bgBEl = document.getElementById("bgB");
    const matColorEl = document.getElementById("matColor");
    const emColorEl = document.getElementById("emColor");

    const slidersRender = document.getElementById("slidersRender");
    const slidersBG = document.getElementById("slidersBG");
    const slidersMat = document.getElementById("slidersMat");

    const globalModeEl = document.getElementById("globalMode");
    const btnMouse = document.getElementById("btnMouse");
    const btnToggleNodes = document.getElementById("btnToggleNodes");
    const btnSavePreset = document.getElementById("btnSavePreset");
    const btnLoadPreset = document.getElementById("btnLoadPreset");

    const nodeOverlay = document.getElementById("nodeOverlay");
    const nodeSvg = document.getElementById("nodeSvg");

    // ---------- Helpers UI ----------
    function addSlider(container, { label, tip, min, max, step, get, set, fmt = (v) => v.toFixed(3) }) {
      const wrap = document.createElement("div"); wrap.className = "slider";
      const meta = document.createElement("div"); meta.className = "meta";
      const k = document.createElement("div"); k.className = "k";
      k.textContent = label;
      k.title = tip || "";
      const v = document.createElement("div"); v.className = "v"; v.textContent = fmt(get());
      v.title = tip || "";
      meta.append(k, v);

      const r = document.createElement("input");
      r.type = "range"; r.min = min; r.max = max; r.step = step; r.value = get();
      r.title = tip || "";
      r.oninput = () => { set(parseFloat(r.value)); v.textContent = fmt(get()); };

      wrap.append(meta, r);
      container.appendChild(wrap);
    }

    // ---------- Renderer / Capabilities ----------
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping; // we tonemap in final pass
    renderer.setClearColor(0x000000, 1);

    const isWebGL2 = renderer.capabilities.isWebGL2;
    const hasHalfFloat = renderer.capabilities.isWebGL2 || renderer.extensions.has('OES_texture_half_float');
    const HDRType = hasHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType;

    // ---------- 3D Scene (objects only) ----------
    const scene = new THREE.Scene();
    // no scene.background here: background is a separate pass
    const camera = new THREE.PerspectiveCamera(50, 1, 0.01, 200);
    camera.position.set(0.0, 0.6, 4.0);

    const orbit = new OrbitControls(camera, canvas);
    orbit.enableDamping = true;
    orbit.dampingFactor = 0.06;

    const transform = new TransformControls(camera, canvas);
    transform.visible = true;
    scene.add(transform);
    transform.addEventListener("dragging-changed", (e) => orbit.enabled = !e.value);

    // Lighting tuned to avoid white wash
    const keyL = new THREE.DirectionalLight(0xffffff, 1.1); keyL.position.set(3, 4, 2);
    const fillL = new THREE.DirectionalLight(0xffffff, 0.35); fillL.position.set(-3, 2, -2);
    const ambL = new THREE.AmbientLight(0xffffff, 0.15);
    scene.add(keyL, fillL, ambL);

    // Environment for PBR reflections (subtle)
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

    // ---------- Objects management ----------
    let selected = null, soloTarget = null;
    const raycaster = new THREE.Raycaster();
    const mouseNDC = new THREE.Vector2();
    const objects = []; // root objects
    let paused = false;
    const clock = new THREE.Clock();

    function makePBRMaterial() {
      const m = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(matColorEl.value),
        emissive: new THREE.Color(emColorEl.value),
        metalness: 0.0,
        roughness: 0.14,
        transmission: 1.0,
        thickness: 0.25,
        ior: 1.45,
        envMapIntensity: 1.2,
        clearcoat: 1.0,
        clearcoatRoughness: 0.12
      });
      return m;
    }

    function addSphere() {
      const geo = new THREE.SphereGeometry(0.8, 64, 64);
      const mesh = new THREE.Mesh(geo, makePBRMaterial());
      mesh.position.set(0, 0, 0);
      mesh.name = `sphere_${objects.length + 1}`;
      mesh.userData._rootSelectable = true;
      mesh.userData.visible = true;
      mesh.userData.locked = false;
      scene.add(mesh);
      objects.push(mesh);
      setSelected(mesh);
      refreshLayers();
      frameSelected();
    }

    function addTorus() {
      const geo = new THREE.TorusKnotGeometry(0.55, 0.18, 160, 24);
      const mesh = new THREE.Mesh(geo, makePBRMaterial());
      mesh.position.set(0, 0, 0);
      mesh.name = `torus_${objects.length + 1}`;
      mesh.userData._rootSelectable = true;
      mesh.userData.visible = true;
      mesh.userData.locked = false;
      scene.add(mesh);
      objects.push(mesh);
      setSelected(mesh);
      refreshLayers();
      frameSelected();
    }

    function addParticles(kind = "particles") {
      const count = kind === "smoke" ? 5000 : 12000;
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const r = kind === "smoke" ? (Math.random() * 1.6) : (1.2 + Math.random() * 1.6);
        const a = Math.random() * Math.PI * 2;
        const h = (Math.random() - 0.5) * (kind === "smoke" ? 1.8 : 1.2);
        pos[i3 + 0] = Math.cos(a) * r * (0.6 + Math.random() * 0.6);
        pos[i3 + 1] = h;
        pos[i3 + 2] = Math.sin(a) * r * (0.6 + Math.random() * 0.6);
      }
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({
        size: kind === "smoke" ? 0.04 : 0.02,
        color: kind === "smoke" ? 0xcccccc : 0x9adfff,
        transparent: true,
        opacity: kind === "smoke" ? 0.20 : 0.55,
        depthWrite: false,
        blending: kind === "smoke" ? THREE.NormalBlending : THREE.AdditiveBlending
      });
      const pts = new THREE.Points(geo, mat);
      pts.name = `${kind}_${objects.length + 1}`;
      pts.userData._rootSelectable = true;
      pts.userData.visible = true;
      pts.userData.locked = false;
      scene.add(pts);
      objects.push(pts);
      setSelected(pts);
      refreshLayers();
      frameSelected();
    }

    function deleteSelected() {
      if (!selected) return;
      transform.detach();
      scene.remove(selected);
      const idx = objects.indexOf(selected);
      if (idx >= 0) objects.splice(idx, 1);
      selected = null;
      selName.textContent = "—";
      refreshLayers();
    }

    function clearAll() {
      transform.detach();
      for (const o of [...objects]) scene.remove(o);
      objects.length = 0;
      selected = null;
      soloTarget = null;
      selName.textContent = "—";
      refreshLayers();
    }

    function setSelected(obj) {
      selected = obj;
      transform.detach();
      if (obj && !obj.userData?.locked) transform.attach(obj);
      selName.textContent = obj ? (obj.name || obj.type) : "—";
      refreshMaterialUI();
    }

    function frameSelected() {
      if (!selected) return;
      const box = new THREE.Box3().setFromObject(selected);
      const size = box.getSize(new THREE.Vector3()).length();
      const center = box.getCenter(new THREE.Vector3());
      orbit.target.copy(center);
      camera.position.copy(center).add(new THREE.Vector3(1, 0.7, 1.2).normalize().multiplyScalar(Math.max(2.4, size * 1.3)));
      camera.near = Math.max(0.01, size / 200);
      camera.far = Math.max(50, size * 60);
      camera.updateProjectionMatrix();
    }

    function applyVisibility() {
      for (const o of objects) o.visible = (o.userData.visible !== false);
    }
    function applySolo() {
      if (!soloTarget) {
        for (const o of objects) o.visible = (o.userData.visible !== false);
        return;
      }
      for (const o of objects) {
        o.visible = (o === soloTarget) && (o.userData.visible !== false);
      }
    }
    function toggleLock(obj) {
      obj.userData.locked = !obj.userData.locked;
      if (selected === obj) {
        transform.detach();
        if (!obj.userData.locked) transform.attach(obj);
      }
      refreshLayers();
    }

    function refreshLayers() {
      layersEl.innerHTML = "";
      if (!objects.length) {
        layersEl.innerHTML = `<div class="hint">No objects.</div>`;
        return;
      }
      for (const o of objects) {
        const row = document.createElement("div");
        row.className = "layer" + (selected === o ? " selected" : "");
        const name = document.createElement("input");
        name.className = "name";
        name.value = o.name || o.type || "Object";
        name.title = "Renombrar layer";
        name.addEventListener("change", () => { o.name = name.value.trim() || o.name; if (selected === o) selName.textContent = o.name; });

        const eye = document.createElement("button");
        eye.className = "iconbtn" + ((o.userData.visible !== false) ? " active" : "");
        eye.textContent = "👁";
        eye.title = "Toggle visibility";
        eye.onclick = (ev) => { ev.stopPropagation(); o.userData.visible = !(o.userData.visible !== false); applyVisibility(); applySolo(); refreshLayers(); };

        const lock = document.createElement("button");
        lock.className = "iconbtn" + (o.userData.locked ? " active" : "");
        lock.textContent = "🔒";
        lock.title = "Toggle lock (disable transform)";
        lock.onclick = (ev) => { ev.stopPropagation(); toggleLock(o); };

        const pin = document.createElement("button");
        pin.className = "iconbtn" + ((soloTarget === o) ? " active" : "");
        pin.textContent = "🧷";
        pin.title = "Solo this object";
        pin.onclick = (ev) => { ev.stopPropagation(); soloTarget = (soloTarget === o) ? null : o; applySolo(); refreshLayers(); };

        row.onclick = () => setSelected(o);
        row.append(name, eye, lock, pin);
        layersEl.appendChild(row);
      }
    }

    // Selection by click
    function isInTransformGizmo(object) {
      let o = object;
      while (o) {
        if (o === transform) return true;
        o = o.parent;
      }
      return false;
    }
    canvas.addEventListener("pointerdown", (e) => {
      if (transform.dragging) return;
      const rect = canvas.getBoundingClientRect();
      mouseNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouseNDC.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      raycaster.setFromCamera(mouseNDC, camera);
      const hits = raycaster.intersectObjects(scene.children, true).filter(h =>
        h.object && (h.object.isMesh || h.object.isPoints) &&
        h.object.userData?._rootSelectable && !isInTransformGizmo(h.object)
      );
      if (hits.length) {
        let o = hits[0].object;
        while (o.parent && o.parent !== scene && !o.userData._rootSelectable) o = o.parent;
        setSelected(o);
      } else {
        soloTarget = null;
        applySolo();
        setSelected(null);
      }
    });

    // Keyboard
    window.addEventListener("keydown", (e) => {
      if (e.key === "w" || e.key === "W") transform.setMode("translate");
      if (e.key === "e" || e.key === "E") transform.setMode("rotate");
      if (e.key === "r" || e.key === "R") transform.setMode("scale");
      if (e.key === "Delete") deleteSelected();
      if (e.key === " ") { e.preventDefault(); togglePause(); }
    });

    function togglePause() {
      paused = !paused;
      document.getElementById("btnPause").textContent = paused ? "Play" : "Pause";
    }

    // ---------- Material UI ----------
    function firstEditableMaterial(obj) {
      if (!obj) return null;
      if (obj.material && obj.material.isMeshPhysicalMaterial) return obj.material;
      return null;
    }

    function refreshMaterialUI() {
      slidersMat.innerHTML = "";
      const m = firstEditableMaterial(selected);
      if (!m) {
        slidersMat.innerHTML = `<div class="hint">Seleccioná un Mesh con material PBR.</div>`;
        return;
      }
      matColorEl.value = "#" + m.color.getHexString();
      emColorEl.value = "#" + m.emissive.getHexString();

      addSlider(slidersMat, {
        label: "Env Intensity", tip: "Cuánta energía aporta el environment (reflejos).", min: 0, max: 3, step: 0.01,
        get: () => m.envMapIntensity ?? 1, set: v => { m.envMapIntensity = v; m.needsUpdate = true; }, fmt: v => v.toFixed(2)
      });
      addSlider(slidersMat, {
        label: "Metalness", tip: "Metalness del PBR (0 dieléctrico, 1 metal).", min: 0, max: 1, step: 0.01,
        get: () => m.metalness ?? 0, set: v => { m.metalness = v; m.needsUpdate = true; }, fmt: v => v.toFixed(2)
      });
      addSlider(slidersMat, {
        label: "Roughness", tip: "Rugosidad (más alto = más matte).", min: 0, max: 1, step: 0.01,
        get: () => m.roughness ?? 0.2, set: v => { m.roughness = v; m.needsUpdate = true; }, fmt: v => v.toFixed(2)
      });
      addSlider(slidersMat, {
        label: "Transmission", tip: "Transparencia física (vidrio).", min: 0, max: 1, step: 0.01,
        get: () => m.transmission ?? 0, set: v => { m.transmission = v; m.needsUpdate = true; }, fmt: v => v.toFixed(2)
      });
      addSlider(slidersMat, {
        label: "Thickness", tip: "Espesor del vidrio (afecta refracción/absorción).", min: 0, max: 2, step: 0.01,
        get: () => m.thickness ?? 0, set: v => { m.thickness = v; m.needsUpdate = true; }, fmt: v => v.toFixed(2)
      });
      addSlider(slidersMat, {
        label: "IOR", tip: "Índice de refracción del material (1.0–1.8 típicamente).", min: 1, max: 1.8, step: 0.001,
        get: () => m.ior ?? 1.45, set: v => { m.ior = v; m.needsUpdate = true; }, fmt: v => v.toFixed(3)
      });
      addSlider(slidersMat, {
        label: "Clearcoat", tip: "Capa transparente extra (tipo barniz).", min: 0, max: 1, step: 0.01,
        get: () => m.clearcoat ?? 0, set: v => { m.clearcoat = v; m.needsUpdate = true; }, fmt: v => v.toFixed(2)
      });
      addSlider(slidersMat, {
        label: "CC Roughness", tip: "Rugosidad del clearcoat (barniz).", min: 0, max: 1, step: 0.01,
        get: () => m.clearcoatRoughness ?? 0, set: v => { m.clearcoatRoughness = v; m.needsUpdate = true; }, fmt: v => v.toFixed(2)
      });
    }

    matColorEl.oninput = () => {
      const m = firstEditableMaterial(selected); if (!m) return;
      m.color.set(matColorEl.value); m.needsUpdate = true;
    };
    emColorEl.oninput = () => {
      const m = firstEditableMaterial(selected); if (!m) return;
      m.emissive.set(emColorEl.value); m.needsUpdate = true;
    };

    // ---------- Render / BG settings ----------
    const settings = {
      renderQuality: Math.min(2.0, window.devicePixelRatio || 1),
      bg: {
        mix: 0.55,
        vignette: 0.25,
        noise: 0.12,
        noiseScale: 2.2,
        flow: 0.12
      },
      post: {
        exposure: 1.0,
        dither: 1.0
      }
    };

    function refreshRenderUI() {
      slidersRender.innerHTML = "";
      addSlider(slidersRender, {
        label: "Render Quality", tip: "Sube el pixel ratio (más nítido, más GPU).", min: 0.75, max: 2.5, step: 0.01,
        get: () => settings.renderQuality, set: v => { settings.renderQuality = v; resize(); }, fmt: v => (v.toFixed(2) + "×")
      });
    }
    function refreshBGUI() {
      slidersBG.innerHTML = "";
      addSlider(slidersBG, {
        label: "Mix A/B", tip: "Mezcla entre Color A y Color B en el fondo.", min: 0, max: 1, step: 0.01,
        get: () => settings.bg.mix, set: v => settings.bg.mix = v, fmt: v => v.toFixed(2)
      });
      addSlider(slidersBG, {
        label: "BG Vignette", tip: "Oscurece bordes del background (solo fondo).", min: 0, max: 1, step: 0.01,
        get: () => settings.bg.vignette, set: v => settings.bg.vignette = v, fmt: v => v.toFixed(2)
      });
      addSlider(slidersBG, {
        label: "Noise", tip: "Cantidad de ruido fino (anti-banding).", min: 0, max: 0.5, step: 0.001,
        get: () => settings.bg.noise, set: v => settings.bg.noise = v, fmt: v => v.toFixed(3)
      });
      addSlider(slidersBG, {
        label: "Noise Scale", tip: "Escala del ruido (más alto = más fino).", min: 0.5, max: 8, step: 0.01,
        get: () => settings.bg.noiseScale, set: v => settings.bg.noiseScale = v, fmt: v => v.toFixed(2)
      });
      addSlider(slidersBG, {
        label: "Flow", tip: "Animación suave del background (si no está pausado).", min: 0, max: 1, step: 0.01,
        get: () => settings.bg.flow, set: v => settings.bg.flow = v, fmt: v => v.toFixed(2)
      });
    }

    bgAEl.oninput = () => { };
    bgBEl.oninput = () => { };
    refreshRenderUI();
    refreshBGUI();

    // ---------- Render Targets ----------
    let W = 1, H = 1;
    const rtOptsHDR = {
      type: HDRType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false
    };
    const rtOptsLDR = {
      type: THREE.UnsignedByteType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false
    };

    let rtBG0, rtBG1;
    let rtOBJ0, rtOBJ1;
    let rtSCN0, rtSCN1;

    // bloom chain (reused)
    let rtBloomExtract;
    const bloomMips = []; // array of {rtA, rtB, w, h}

    // node previews (RGBA8)
    const nodePreviewRT = new Map(); // nodeId -> WebGLRenderTarget
    const nodePreviewCanvas = new Map(); // nodeId -> <canvas>

    function makeRT(w, h, opts) {
      const rt = new THREE.WebGLRenderTarget(w, h, opts);
      rt.texture.colorSpace = THREE.NoColorSpace; // keep linear in buffers
      return rt;
    }

    function allocBloomMips(baseW, baseH, maxMips = 6) {
      bloomMips.length = 0;
      let w = Math.max(2, Math.floor(baseW / 2));
      let h = Math.max(2, Math.floor(baseH / 2));
      for (let i = 0; i < maxMips; i++) {
        bloomMips.push({
          w, h,
          rtA: makeRT(w, h, rtOptsHDR),
          rtB: makeRT(w, h, rtOptsHDR)
        });
        w = Math.max(2, Math.floor(w / 2));
        h = Math.max(2, Math.floor(h / 2));
      }
    }

    function disposeRT(rt) { if (rt) { rt.dispose(); } }

    // ---------- Fullscreen Pass System (no EffectComposer) ----------
    const fsScene = new THREE.Scene();
    const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const fsQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ color: 0x000000 }));
    fsScene.add(fsQuad);

    function makePass(fragmentShader, uniforms) {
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
        depthWrite: false
      });
      return mat;
    }

    function renderPass(material, target) {
      fsQuad.material = material;
      renderer.setRenderTarget(target);
      renderer.render(fsScene, fsCam);
      renderer.setRenderTarget(null);
    }

    // ---------- Shaders ----------
    // Background procedural (linear HDR)
    const bgPass = makePass(/*glsl*/`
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
      // subtle flow
      float t = uTime * uFlow;
      uv += vec2(sin(uv.y*2.1 + t)*0.01, cos(uv.x*1.7 - t)*0.01);

      vec3 c = mix(uA, uB, smoothstep(0.0, 1.0, uv.y*uMix + uv.x*(1.0-uMix)));
      // vignette
      vec2 d = vUv - 0.5;
      float vig = smoothstep(0.95, 0.25, dot(d,d));
      c *= mix(1.0, vig, uVig);

      // grain/noise to avoid banding
      float n = hash(floor(vUv*uNoiseScale*900.0) + fract(uTime)*100.0) - 0.5;
      c += n * uNoise;

      gl_FragColor = vec4(c, 1.0);
    }
  `, {
      uA: { value: new THREE.Color(bgAEl.value) },
      uB: { value: new THREE.Color(bgBEl.value) },
      uMix: { value: settings.bg.mix },
      uVig: { value: settings.bg.vignette },
      uNoise: { value: settings.bg.noise },
      uNoiseScale: { value: settings.bg.noiseScale },
      uTime: { value: 0 },
      uFlow: { value: settings.bg.flow }
    });

    // Composite BG + OBJ (OBJ contains alpha)
    const compositePass = makePass(/*glsl*/`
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
  `, {
      tBG: { value: null },
      tOBJ: { value: null }
    });

    // Bloom extract (threshold + knee)
    const bloomExtractPass = makePass(/*glsl*/`
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D tInput;
    uniform float uThreshold;
    uniform float uKnee;
    uniform float uIntensity;

    float luminance(vec3 c){ return dot(c, vec3(0.2126,0.7152,0.0722)); }

    void main(){
      vec3 c = texture2D(tInput, vUv).rgb;
      float l = luminance(c);

      float knee = max(uThreshold * uKnee, 1e-5);
      float x = max(l - uThreshold, 0.0);
      float soft = clamp(x / knee, 0.0, 1.0);
      float w = soft*soft*(3.0 - 2.0*soft);

      vec3 outC = c * w * uIntensity;
      gl_FragColor = vec4(outC, 1.0);
    }
  `, {
      tInput: { value: null },
      uThreshold: { value: 1.0 },
      uKnee: { value: 0.5 },
      uIntensity: { value: 1.0 }
    });

    // Downsample (box)
    const downsamplePass = makePass(/*glsl*/`
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D tInput;
    uniform vec2 uTexel; // 1/res of input
    void main(){
      vec2 o = uTexel;
      vec3 a = texture2D(tInput, vUv + vec2(-o.x,-o.y)).rgb;
      vec3 b = texture2D(tInput, vUv + vec2( o.x,-o.y)).rgb;
      vec3 c = texture2D(tInput, vUv + vec2(-o.x, o.y)).rgb;
      vec3 d = texture2D(tInput, vUv + vec2( o.x, o.y)).rgb;
      gl_FragColor = vec4((a+b+c+d)*0.25, 1.0);
    }
  `, {
      tInput: { value: null },
      uTexel: { value: new THREE.Vector2(1, 1) }
    });

    // Blur separable 9 taps
    const blurPass = makePass(/*glsl*/`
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
  `, {
      tInput: { value: null },
      uTexel: { value: new THREE.Vector2(1, 1) },
      uDir: { value: new THREE.Vector2(1, 0) },
      uSigma: { value: 3.0 }
    });

    // Upsample + add
    const upsampleAddPass = makePass(/*glsl*/`
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D tLow;   // smaller
    uniform sampler2D tHigh;  // current
    uniform float uGain;
    void main(){
      vec3 hi = texture2D(tHigh, vUv).rgb;
      vec3 lo = texture2D(tLow, vUv).rgb;
      gl_FragColor = vec4(hi + lo*uGain, 1.0);
    }
  `, {
      tLow: { value: null },
      tHigh: { value: null },
      uGain: { value: 1.0 }
    });

    // Add bloom to base
    const bloomCompositePass = makePass(/*glsl*/`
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
  `, {
      tBase: { value: null },
      tBloom: { value: null },
      uBloomGain: { value: 0.8 }
    });

    // Chromatic aberration
    const chromPass = makePass(/*glsl*/`
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D tInput;
    uniform float uAmount;
    uniform float uEdgeBoost;
    uniform vec2 uCenter;
    uniform vec2 uMouse;     // 0..1
    uniform float uMouseOn;  // 0/1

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
  `, {
      tInput: { value: null },
      uAmount: { value: 0.0008 },
      uEdgeBoost: { value: 0.6 },
      uCenter: { value: new THREE.Vector2(0.5, 0.5) },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uMouseOn: { value: 0.0 }
    });

    // Grain
    const grainPass = makePass(/*glsl*/`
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
  `, {
      tInput: { value: null },
      uTime: { value: 0 },
      uAmount: { value: 0.02 },
      uScale: { value: 1.0 },
      uResolution: { value: new THREE.Vector2(1, 1) }
    });

    // Vignette (post)
    const vignettePass = makePass(/*glsl*/`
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
  `, {
      tInput: { value: null },
      uAmount: { value: 0.25 },
      uSoft: { value: 0.22 }
    });

    // Final tonemap + dither + sRGB
    const finalPass = makePass(/*glsl*/`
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

      // tonemap
      c = tonemapACES(c);

      // dither (very subtle)
      vec2 px = vUv * uResolution;
      float n = hash12(px + uTime*60.0) - 0.5;
      c += (n * uDither) / 255.0;

      // to sRGB (approx)
      c = pow(c, vec3(1.0/2.2));
      gl_FragColor = vec4(c, 1.0);
    }
  `, {
      tInput: { value: null },
      uExposure: { value: settings.post.exposure },
      uDither: { value: settings.post.dither },
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(1, 1) }
    });

    // Preview (tonemap to LDR for node mini swatch)
    const previewPass = makePass(/*glsl*/`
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
  `, {
      tInput: { value: null },
      uExposure: { value: 1.0 }
    });

    // ---------- Node System (fixed linear graph but UI looks like node graph) ----------
    const SCOPE = { BG: "bg", OBJ: "obj", POST: "post" };
    const MODE = { subtle: "subtle", editorial: "editorial", intense: "intense" };

    const presetsByMode = {
      subtle: {
        bloom: { threshold: 1.2, knee: 0.35, intensity: 1.0, gain: 0.55, mips: 5, sigma: 2.6 },
        chrom: { amount: 0.0004, edgeBoost: 0.45 },
        grain: { amount: 0.012 },
        vignette: { amount: 0.18, soft: 0.24 }
      },
      editorial: {
        bloom: { threshold: 1.0, knee: 0.55, intensity: 1.0, gain: 0.85, mips: 6, sigma: 3.0 },
        chrom: { amount: 0.0008, edgeBoost: 0.60 },
        grain: { amount: 0.020 },
        vignette: { amount: 0.25, soft: 0.22 }
      },
      intense: {
        bloom: { threshold: 0.8, knee: 0.70, intensity: 1.1, gain: 1.20, mips: 6, sigma: 3.4 },
        chrom: { amount: 0.0012, edgeBoost: 0.85 },
        grain: { amount: 0.030 },
        vignette: { amount: 0.35, soft: 0.20 }
      }
    };

    const nodeDefs = [
      { id: "bloom", title: "BLOOM", badge: "HDR", scope: SCOPE.POST, enabled: true },
      { id: "chrom", title: "CHROM AB", badge: "LENS", scope: SCOPE.POST, enabled: true },
      { id: "grain", title: "GRAIN", badge: "FILM", scope: SCOPE.POST, enabled: true },
      { id: "vignette", title: "VIGNETTE", badge: "FRAME", scope: SCOPE.POST, enabled: true }
    ];

    const nodeState = {
      bloom: { threshold: 1.0, knee: 0.55, intensity: 1.0, gain: 0.85, mips: 6, sigma: 3.0, mode: "global" },
      chrom: { amount: 0.0008, edgeBoost: 0.60, centerX: 0.5, centerY: 0.5, mode: "global" },
      grain: { amount: 0.020, mode: "global" },
      vignette: { amount: 0.25, soft: 0.22, mode: "global" }
    };

    let mouseEnabled = false;
    let mouse01 = new THREE.Vector2(0.5, 0.5);
    canvas.addEventListener("pointermove", (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse01.set((e.clientX - rect.left) / rect.width, 1.0 - (e.clientY - rect.top) / rect.height);
    });

    btnMouse.onclick = () => {
      mouseEnabled = !mouseEnabled;
      btnMouse.textContent = mouseEnabled ? "ON" : "OFF";
      btnMouse.classList.toggle("active", mouseEnabled);
    };

    function applyGlobalMode() {
      const m = globalModeEl.value;
      const p = presetsByMode[m];
      // apply only to nodes set to global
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

    // ---------- Node UI (overlay + connections + previews) ----------
    const nodePos = {
      input: { x: 40, y: 40 },
      bloom: { x: 320, y: 40 },
      chrom: { x: 600, y: 40 },
      grain: { x: 880, y: 40 },
      vignette: { x: 1160, y: 40 },
      output: { x: 1440, y: 40 }
    };

    const nodeEls = new Map(); // id -> el
    const linkDefs = [
      ["input", "bloom"],
      ["bloom", "chrom"],
      ["chrom", "grain"],
      ["grain", "vignette"],
      ["vignette", "output"]
    ];

    function makeNodeEl(def) {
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

      // scope + mode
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
      scopeSel.onchange = () => { def.scope = scopeSel.value; };
      row2.appendChild(scopeSel);

      const modeSel = document.createElement("select");
      modeSel.title = "Mode: usa preset global o fija un modo por nodo";
      modeSel.innerHTML = `
      <option value="global" selected>GLOBAL</option>
      <option value="subtle">SUTIL</option>
      <option value="editorial">EDITORIAL</option>
      <option value="intense">INTENSO</option>
    `;
      modeSel.value = nodeState[def.id]?.mode || "global";
      modeSel.onchange = () => {
        nodeState[def.id].mode = modeSel.value;
        if (modeSel.value !== "global") {
          const p = presetsByMode[modeSel.value][def.id];
          Object.assign(nodeState[def.id], p);
          syncUniformsFromState(def.id);
        } else {
          applyGlobalMode();
        }
        updateNodeUIFromState();
      };
      row2.appendChild(modeSel);

      body.appendChild(row2);

      // params
      const paramsWrap = document.createElement("div");
      paramsWrap.style.display = "flex";
      paramsWrap.style.flexDirection = "column";
      paramsWrap.style.gap = "10px";

      function addNodeRange(id, key, label, tip, min, max, step, fmt = (v) => v.toFixed(3)) {
        const wrap = document.createElement("div");
        const lab = document.createElement("label");
        const val = document.createElement("span");
        lab.title = tip || "";
        val.textContent = fmt(nodeState[id][key]);
        lab.innerHTML = `<span>${label}</span>`;
        lab.appendChild(val);

        const r = document.createElement("input");
        r.type = "range"; r.min = min; r.max = max; r.step = step; r.value = nodeState[id][key];
        r.title = tip || "";
        r.oninput = () => {
          nodeState[id][key] = parseFloat(r.value);
          val.textContent = fmt(nodeState[id][key]);
          nodeState[id].mode = "custom"; // indicates user tweak, but we keep select value (ok)
          syncUniformsFromState(id);
        };

        wrap.appendChild(lab);
        wrap.appendChild(r);
        paramsWrap.appendChild(wrap);
      }

      if (def.id === "bloom") {
        addNodeRange("bloom", "threshold", "Threshold", "Bloom: desde qué luminancia se extrae (HDR linear).", 0.5, 2.5, 0.01, (v) => v.toFixed(2));
        addNodeRange("bloom", "knee", "Knee", "Bloom: suaviza el umbral (menos flicker).", 0.05, 1.0, 0.01, (v) => v.toFixed(2));
        addNodeRange("bloom", "gain", "Gain", "Bloom: cuánto se suma al color base.", 0.0, 2.0, 0.01, (v) => v.toFixed(2));
        addNodeRange("bloom", "mips", "Mips", "Bloom: cantidad de niveles (escala del glow).", 3, 6, 1, (v) => Math.round(v) + "");
        addNodeRange("bloom", "sigma", "Blur Sigma", "Bloom: radio relativo del blur (por mip).", 1.5, 5.0, 0.05, (v) => v.toFixed(2));
      }
      if (def.id === "chrom") {
        addNodeRange("chrom", "amount", "Amount", "ChromAb: desplazamiento subpixel (micro).", 0.0, 0.003, 0.00005, (v) => v.toFixed(5));
        addNodeRange("chrom", "edgeBoost", "Edge Boost", "ChromAb: más fuerte en highlights/bordes.", 0.0, 2.0, 0.05, (v) => v.toFixed(2));
        addNodeRange("chrom", "centerX", "Center X", "Centro radial del efecto (si mouse OFF).", 0.0, 1.0, 0.01, (v) => v.toFixed(2));
        addNodeRange("chrom", "centerY", "Center Y", "Centro radial del efecto (si mouse OFF).", 0.0, 1.0, 0.01, (v) => v.toFixed(2));
      }
      if (def.id === "grain") {
        addNodeRange("grain", "amount", "Amount", "Grain fino (anti-banding).", 0.0, 0.08, 0.001, (v) => v.toFixed(3));
      }
      if (def.id === "vignette") {
        addNodeRange("vignette", "amount", "Amount", "Oscurece bordes (composición).", 0.0, 1.0, 0.01, (v) => v.toFixed(2));
        addNodeRange("vignette", "soft", "Softness", "Radio/curva de la viñeta.", 0.10, 0.40, 0.005, (v) => v.toFixed(3));
      }

      body.appendChild(paramsWrap);
      el.append(hdr, body);

      // drag behavior
      let dragging = false, ox = 0, oy = 0;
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
        try { hdr.releasePointerCapture(e.pointerId); } catch { }
      });

      return el;
    }

    function makeSimpleNode(id, title, badge) {
      const el = document.createElement("div");
      el.className = "node";
      el.dataset.id = id;

      const hdr = document.createElement("div"); hdr.className = "hdr";
      hdr.innerHTML = `<div class="title">${title} <span class="badge">${badge}</span></div><div class="toggles"></div>`;
      const body = document.createElement("div"); body.className = "body";
      const prev = document.createElement("canvas");
      prev.className = "preview"; prev.width = 160; prev.height = 64;
      body.appendChild(prev);
      nodePreviewCanvas.set(id, prev);

      const note = document.createElement("div");
      note.style.fontSize = "11px";
      note.style.opacity = ".85";
      note.textContent = id === "input" ? "Entrada (BG + Objects)" : "Salida final (post)";
      body.appendChild(note);

      el.append(hdr, body);

      // drag
      let dragging = false, ox = 0, oy = 0;
      hdr.addEventListener("pointerdown", (e) => {
        dragging = true; ox = e.clientX - nodePos[id].x; oy = e.clientY - nodePos[id].y;
        hdr.setPointerCapture(e.pointerId);
      });
      hdr.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        nodePos[id].x = e.clientX - ox; nodePos[id].y = e.clientY - oy;
        layoutNodes(); drawLinks();
      });
      hdr.addEventListener("pointerup", (e) => {
        dragging = false;
        try { hdr.releasePointerCapture(e.pointerId); } catch { }
      });

      return el;
    }

    function initNodes() {
      // clear
      nodeOverlay.querySelectorAll(".node").forEach(n => n.remove());
      nodeEls.clear();

      // input / output nodes
      const inNode = makeSimpleNode("input", "INPUT", "SCENE");
      const outNode = makeSimpleNode("output", "OUTPUT", "FINAL");

      nodeOverlay.appendChild(inNode);
      nodeOverlay.appendChild(outNode);
      nodeEls.set("input", inNode);
      nodeEls.set("output", outNode);

      // fx nodes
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

    function layoutNodes() {
      for (const [id, el] of nodeEls) {
        const p = nodePos[id] || { x: 40, y: 40 };
        el.style.left = p.x + "px";
        el.style.top = p.y + "px";
      }
    }

    function drawLinks() {
      const rect = nodeOverlay.getBoundingClientRect();
      nodeSvg.setAttribute("viewBox", `0 0 ${rect.width} ${rect.height}`);
      nodeSvg.setAttribute("width", rect.width);
      nodeSvg.setAttribute("height", rect.height);
      nodeSvg.innerHTML = "";

      function portPos(id, side) {
        const el = nodeEls.get(id);
        if (!el) return { x: 0, y: 0 };
        const r = el.getBoundingClientRect();
        const x = (side === "out" ? r.right : r.left) - rect.left;
        const y = (r.top + 24) - rect.top;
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

    window.addEventListener("resize", () => { drawLinks(); });

    btnToggleNodes.onclick = () => {
      const show = nodeOverlay.style.display !== "none";
      nodeOverlay.style.display = show ? "none" : "block";
      drawLinks();
    };

    // ---------- Sync uniforms from node state ----------
    function syncUniformsFromState(id) {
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

    function updateNodeUIFromState() {
      // Update select values in UI (mode)
      for (const def of nodeDefs) {
        const el = nodeEls.get(def.id);
        if (!el) continue;
        const selects = el.querySelectorAll("select");
        if (selects.length >= 2) {
          // [0]=scope, [1]=mode
          selects[0].value = def.scope;
          const m = nodeState[def.id]?.mode || "global";
          selects[1].value = (m === "custom") ? "global" : m; // keep simple
        }
        // update slider values
        el.querySelectorAll("input[type=range]").forEach(r => {
          const id = def.id;
          const label = r.previousSibling?.textContent || "";
          // no-op; we keep as-is (the range is already bound in oninput)
        });
      }
    }

    // ---------- Save/Load Presets (scene + nodes) ----------
    function serialize() {
      return {
        version: 1,
        meta: { name: "ETER_BG_PRESET", ts: Date.now() },
        camera: {
          pos: camera.position.toArray(),
          target: orbit.target.toArray(),
          fov: camera.fov
        },
        render: { quality: settings.renderQuality },
        bg: {
          A: bgAEl.value, B: bgBEl.value,
          ...settings.bg
        },
        nodes: {
          globalMode: globalModeEl.value,
          mouseEnabled,
          defs: nodeDefs.map(d => ({ id: d.id, scope: d.scope, enabled: d.enabled })),
          state: JSON.parse(JSON.stringify(nodeState)),
          pos: JSON.parse(JSON.stringify(nodePos))
        },
        objects: objects.map(o => ({
          type: o.isPoints ? (o.name.startsWith("smoke") ? "smoke" : "particles") : (o.name.startsWith("torus") ? "torus" : "sphere"),
          name: o.name,
          transform: { pos: o.position.toArray(), rot: [o.rotation.x, o.rotation.y, o.rotation.z], scale: o.scale.toArray() },
          material: o.material?.isMeshPhysicalMaterial ? {
            color: "#" + o.material.color.getHexString(),
            emissive: "#" + o.material.emissive.getHexString(),
            metalness: o.material.metalness,
            roughness: o.material.roughness,
            transmission: o.material.transmission ?? 0,
            thickness: o.material.thickness ?? 0,
            ior: o.material.ior ?? 1.45,
            envMapIntensity: o.material.envMapIntensity ?? 1.2,
            clearcoat: o.material.clearcoat ?? 0,
            clearcoatRoughness: o.material.clearcoatRoughness ?? 0.1
          } : null
        }))
      };
    }

    function deserialize(p) {
      if (!p) return;

      // camera
      if (p.camera) {
        camera.position.fromArray(p.camera.pos || [0, 0.6, 4]);
        orbit.target.fromArray(p.camera.target || [0, 0, 0]);
        camera.fov = p.camera.fov || 50;
        camera.updateProjectionMatrix();
      }

      // render
      if (p.render?.quality) settings.renderQuality = p.render.quality;

      // bg
      if (p.bg) {
        bgAEl.value = p.bg.A || bgAEl.value;
        bgBEl.value = p.bg.B || bgBEl.value;
        settings.bg.mix = p.bg.mix ?? settings.bg.mix;
        settings.bg.vignette = p.bg.vignette ?? settings.bg.vignette;
        settings.bg.noise = p.bg.noise ?? settings.bg.noise;
        settings.bg.noiseScale = p.bg.noiseScale ?? settings.bg.noiseScale;
        settings.bg.flow = p.bg.flow ?? settings.bg.flow;
      }

      // nodes
      if (p.nodes) {
        globalModeEl.value = p.nodes.globalMode || globalModeEl.value;
        mouseEnabled = !!p.nodes.mouseEnabled;
        btnMouse.textContent = mouseEnabled ? "ON" : "OFF";
        btnMouse.classList.toggle("active", mouseEnabled);

        if (Array.isArray(p.nodes.defs)) {
          for (const d of p.nodes.defs) {
            const def = nodeDefs.find(x => x.id === d.id);
            if (def) {
              def.scope = d.scope || def.scope;
              def.enabled = (d.enabled !== undefined) ? d.enabled : def.enabled;
            }
          }
        }
        if (p.nodes.state) {
          for (const k of Object.keys(nodeState)) {
            if (p.nodes.state[k]) Object.assign(nodeState[k], p.nodes.state[k]);
          }
        }
        if (p.nodes.pos) {
          for (const k of Object.keys(nodePos)) {
            if (p.nodes.pos[k]) nodePos[k] = p.nodes.pos[k];
          }
        }
        updateNodeUIFromState();
        syncUniformsFromState("bloom");
        syncUniformsFromState("chrom");
        syncUniformsFromState("grain");
        syncUniformsFromState("vignette");
      }

      // objects
      clearAll();
      if (Array.isArray(p.objects)) {
        for (const o of p.objects) {
          if (o.type === "sphere") addSphere();
          else if (o.type === "torus") addTorus();
          else if (o.type === "particles") addParticles("particles");
          else if (o.type === "smoke") addParticles("smoke");

          const last = objects[objects.length - 1];
          if (!last) continue;
          last.name = o.name || last.name;
          if (o.transform) {
            last.position.fromArray(o.transform.pos || [0, 0, 0]);
            const r = o.transform.rot || [0, 0, 0];
            last.rotation.set(r[0], r[1], r[2]);
            last.scale.fromArray(o.transform.scale || [1, 1, 1]);
          }
          if (o.material && last.material?.isMeshPhysicalMaterial) {
            last.material.color.set(o.material.color || "#ffffff");
            last.material.emissive.set(o.material.emissive || "#000000");
            last.material.metalness = o.material.metalness ?? last.material.metalness;
            last.material.roughness = o.material.roughness ?? last.material.roughness;
            last.material.transmission = o.material.transmission ?? last.material.transmission;
            last.material.thickness = o.material.thickness ?? last.material.thickness;
            last.material.ior = o.material.ior ?? last.material.ior;
            last.material.envMapIntensity = o.material.envMapIntensity ?? last.material.envMapIntensity;
            last.material.clearcoat = o.material.clearcoat ?? last.material.clearcoat;
            last.material.clearcoatRoughness = o.material.clearcoatRoughness ?? last.material.clearcoatRoughness;
            last.material.needsUpdate = true;
          }
        }
      }

      refreshRenderUI();
      refreshBGUI();
      refreshLayers();
      refreshMaterialUI();
      resize();
      applyGlobalMode();
    }

    btnSavePreset.onclick = () => {
      const p = serialize();
      const key = "eter_bg_preset";
      localStorage.setItem(key, JSON.stringify(p));
      alert("Preset guardado en localStorage (eter_bg_preset).");
    };
    btnLoadPreset.onclick = () => {
      const key = "eter_bg_preset";
      const raw = localStorage.getItem(key);
      if (!raw) { alert("No hay preset guardado."); return; }
      try {
        const p = JSON.parse(raw);
        deserialize(p);
        alert("Preset cargado.");
      } catch (e) {
        console.error(e);
        alert("No se pudo cargar preset (JSON inválido).");
      }
    };

    // ---------- Preview RTs ----------
    function ensurePreviewRTs() {
      // create small RGBA8 RT per node canvas
      for (const [id, cv] of nodePreviewCanvas) {
        if (!nodePreviewRT.has(id)) {
          nodePreviewRT.set(id, makeRT(cv.width, cv.height, rtOptsLDR));
        }
      }
    }

    // Read pixels (throttled) into preview canvas
    function blitPreviewToCanvas(nodeId) {
      const rt = nodePreviewRT.get(nodeId);
      const cv = nodePreviewCanvas.get(nodeId);
      if (!rt || !cv) return;

      const w = cv.width, h = cv.height;
      const buf = new Uint8Array(w * h * 4);
      renderer.readRenderTargetPixels(rt, 0, 0, w, h, buf);

      // flip Y for canvas
      const ctx = cv.getContext("2d");
      const img = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        const srcRow = (h - 1 - y) * w * 4;
        const dstRow = y * w * 4;
        img.data.set(buf.subarray(srcRow, srcRow + w * 4), dstRow);
      }
      ctx.putImageData(img, 0, 0);
    }

    // ---------- Resize / RT Allocation ----------
    function resize() {
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      if (W < 2 || H < 2) return;

      renderer.setPixelRatio(settings.renderQuality);
      renderer.setSize(W, H, false);

      camera.aspect = W / H;
      camera.updateProjectionMatrix();

      // dispose old
      [rtBG0, rtBG1, rtOBJ0, rtOBJ1, rtSCN0, rtSCN1, rtBloomExtract].forEach(disposeRT);
      bloomMips.forEach(m => { m.rtA.dispose(); m.rtB.dispose(); });

      // allocate
      rtBG0 = makeRT(W, H, rtOptsHDR);
      rtBG1 = makeRT(W, H, rtOptsHDR);

      rtOBJ0 = makeRT(W, H, { ...rtOptsHDR });
      rtOBJ1 = makeRT(W, H, { ...rtOptsHDR });

      rtSCN0 = makeRT(W, H, rtOptsHDR);
      rtSCN1 = makeRT(W, H, rtOptsHDR);

      rtBloomExtract = makeRT(Math.max(2, Math.floor(W / 2)), Math.max(2, Math.floor(H / 2)), rtOptsHDR);
      allocBloomMips(W, H, 6);

      // update uniforms needing resolution
      grainPass.uniforms.uResolution.value.set(W * renderer.getPixelRatio(), H * renderer.getPixelRatio());
      finalPass.uniforms.uResolution.value.set(W * renderer.getPixelRatio(), H * renderer.getPixelRatio());

      statusText.textContent = `WebGL: ${isWebGL2 ? "OK (2)" : "OK (1)"}`;
      statusSub.textContent = `| ${W}×${H} | PR ${(renderer.getPixelRatio()).toFixed(2)} | ${paused ? "PAUSED" : "LIVE"}`;
      drawLinks();
    }
    window.addEventListener("resize", resize);

    // ---------- Post FX Apply per scope ----------
    function applyBloom(inputTex, outRT) {
      // Extract to half
      bloomExtractPass.uniforms.tInput.value = inputTex;
      bloomExtractPass.uniforms.uThreshold.value = nodeState.bloom.threshold;
      bloomExtractPass.uniforms.uKnee.value = nodeState.bloom.knee;
      bloomExtractPass.uniforms.uIntensity.value = 1.0;
      renderPass(bloomExtractPass, rtBloomExtract);

      // Downsample chain from extract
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

      // Blur each mip
      for (let i = 0; i < mipCount; i++) {
        const m = bloomMips[i];
        blurPass.uniforms.uSigma.value = nodeState.bloom.sigma * (1.0 + i * 0.25);
        // H
        blurPass.uniforms.tInput.value = m.rtA.texture;
        blurPass.uniforms.uTexel.value.set(1 / m.w, 1 / m.h);
        blurPass.uniforms.uDir.value.set(1, 0);
        renderPass(blurPass, m.rtB);
        // V
        blurPass.uniforms.tInput.value = m.rtB.texture;
        blurPass.uniforms.uDir.value.set(0, 1);
        renderPass(blurPass, m.rtA);
      }

      // Upsample add from last to first into a working mip (reuse rtB)
      for (let i = mipCount - 1; i > 0; i--) {
        const low = bloomMips[i].rtA.texture;
        const highRT = bloomMips[i - 1].rtB; // use rtB as accumulator
        // start high as its own blurred version
        renderPass(makePass(`precision highp float; varying vec2 vUv; uniform sampler2D t; void main(){ gl_FragColor=vec4(texture2D(t,vUv).rgb,1.0);} `, { t: { value: bloomMips[i - 1].rtA.texture } }), highRT);

        upsampleAddPass.uniforms.tLow.value = low;
        upsampleAddPass.uniforms.tHigh.value = highRT.texture;
        upsampleAddPass.uniforms.uGain.value = 1.0;
        renderPass(upsampleAddPass, bloomMips[i - 1].rtA); // store back in rtA
      }

      const bloomTex = bloomMips[0].rtA.texture;

      // Composite with base
      bloomCompositePass.uniforms.tBase.value = inputTex;
      bloomCompositePass.uniforms.tBloom.value = bloomTex;
      bloomCompositePass.uniforms.uBloomGain.value = nodeState.bloom.gain;
      renderPass(bloomCompositePass, outRT);
    }

    function applyChrom(inputTex, outRT) {
      chromPass.uniforms.tInput.value = inputTex;
      chromPass.uniforms.uAmount.value = nodeState.chrom.amount;
      chromPass.uniforms.uEdgeBoost.value = nodeState.chrom.edgeBoost;
      chromPass.uniforms.uCenter.value.set(nodeState.chrom.centerX, nodeState.chrom.centerY);
      chromPass.uniforms.uMouse.value.copy(mouse01);
      chromPass.uniforms.uMouseOn.value = mouseEnabled ? 1.0 : 0.0;
      renderPass(chromPass, outRT);
    }

    function applyGrain(inputTex, outRT, t) {
      grainPass.uniforms.tInput.value = inputTex;
      grainPass.uniforms.uTime.value = t;
      grainPass.uniforms.uAmount.value = nodeState.grain.amount;
      grainPass.uniforms.uScale.value = 1.0; // keep stable
      renderPass(grainPass, outRT);
    }

    function applyVignette(inputTex, outRT) {
      vignettePass.uniforms.tInput.value = inputTex;
      vignettePass.uniforms.uAmount.value = nodeState.vignette.amount;
      vignettePass.uniforms.uSoft.value = nodeState.vignette.soft;
      renderPass(vignettePass, outRT);
    }

    function applyNodeChain(scope, inputRT, pingA, pingB, t) {
      // returns final RT after scope-applied nodes in fixed order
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

        // preview for this node: tonemap to node preview RT + read pixels throttled outside
        const prevRT = nodePreviewRT.get(def.id);
        if (prevRT) {
          previewPass.uniforms.tInput.value = curRT.texture;
          previewPass.uniforms.uExposure.value = 1.0;
          renderPass(previewPass, prevRT);
          def._lastPreviewId = def.id;
        }
      }
      return curRT;
    }

    // ---------- Render Loop ----------
    let lastPreviewTime = 0;
    function loop() {
      orbit.update();

      const t = paused ? 0.0 : clock.getElapsedTime();

      // update bg uniforms
      bgPass.uniforms.uA.value.set(bgAEl.value);
      bgPass.uniforms.uB.value.set(bgBEl.value);
      bgPass.uniforms.uMix.value = settings.bg.mix;
      bgPass.uniforms.uVig.value = settings.bg.vignette;
      bgPass.uniforms.uNoise.value = settings.bg.noise;
      bgPass.uniforms.uNoiseScale.value = settings.bg.noiseScale;
      bgPass.uniforms.uFlow.value = settings.bg.flow;
      bgPass.uniforms.uTime.value = t;

      // 1) render BG into rtBG0
      renderPass(bgPass, rtBG0);

      // 2) render OBJ into rtOBJ0 (alpha)
      renderer.setRenderTarget(rtOBJ0);
      renderer.setClearColor(0x000000, 0.0);
      renderer.clear(true, true, true);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.setClearColor(0x000000, 1.0);

      // previews for INPUT node = composite before post
      compositePass.uniforms.tBG.value = rtBG0.texture;
      compositePass.uniforms.tOBJ.value = rtOBJ0.texture;
      renderPass(compositePass, rtSCN0);

      // INPUT preview
      {
        const prevRT = nodePreviewRT.get("input");
        if (prevRT) {
          previewPass.uniforms.tInput.value = rtSCN0.texture;
          previewPass.uniforms.uExposure.value = 1.0;
          renderPass(previewPass, prevRT);
        }
      }

      // 3) process BG scope nodes
      const bgFinal = applyNodeChain(SCOPE.BG, rtBG0, rtBG1, rtBG0, t); // reuse ping safely

      // 4) process OBJ scope nodes
      const objFinal = applyNodeChain(SCOPE.OBJ, rtOBJ0, rtOBJ1, rtOBJ0, t);

      // 5) composite (BG + OBJ) => rtSCN0
      compositePass.uniforms.tBG.value = bgFinal.texture;
      compositePass.uniforms.tOBJ.value = objFinal.texture;
      renderPass(compositePass, rtSCN0);

      // 6) process POST scope nodes on scene
      let scnCur = rtSCN0;
      // manual chain so we can also preview OUTPUT later
      // (reusing the same apply functions but only for scope post)
      let tmpA = rtSCN1;
      let tmpB = rtSCN0; // not used as output while scnCur is rtSCN0, but ok as ping
      for (const def of nodeDefs) {
        if (!def.enabled) continue;
        if (def.scope !== SCOPE.POST) continue;

        if (def.id === "bloom") {
          applyBloom(scnCur.texture, tmpA);
          scnCur = tmpA; tmpA = (tmpA === rtSCN1 ? rtSCN0 : rtSCN1);
        }
        if (def.id === "chrom") {
          applyChrom(scnCur.texture, tmpA);
          scnCur = tmpA; tmpA = (tmpA === rtSCN1 ? rtSCN0 : rtSCN1);
        }
        if (def.id === "grain") {
          applyGrain(scnCur.texture, tmpA, t);
          scnCur = tmpA; tmpA = (tmpA === rtSCN1 ? rtSCN0 : rtSCN1);
        }
        if (def.id === "vignette") {
          applyVignette(scnCur.texture, tmpA);
          scnCur = tmpA; tmpA = (tmpA === rtSCN1 ? rtSCN0 : rtSCN1);
        }

        // preview for post nodes already handled inside applyNodeChain (bg/obj),
        // so here we also update preview for post nodes:
        const prevRT = nodePreviewRT.get(def.id);
        if (prevRT) {
          previewPass.uniforms.tInput.value = scnCur.texture;
          previewPass.uniforms.uExposure.value = 1.0;
          renderPass(previewPass, prevRT);
        }
      }

      // OUTPUT preview
      {
        const prevRT = nodePreviewRT.get("output");
        if (prevRT) {
          previewPass.uniforms.tInput.value = scnCur.texture;
          previewPass.uniforms.uExposure.value = 1.0;
          renderPass(previewPass, prevRT);
        }
      }

      // 7) final tonemap to screen
      finalPass.uniforms.tInput.value = scnCur.texture;
      finalPass.uniforms.uExposure.value = settings.post.exposure;
      finalPass.uniforms.uDither.value = settings.post.dither;
      finalPass.uniforms.uTime.value = t;
      renderPass(finalPass, null);

      // status
      statusSub.textContent = `| ${W}×${H} | PR ${(renderer.getPixelRatio()).toFixed(2)} | ${paused ? "PAUSED" : "LIVE"}`;

      // previews to canvases throttled
      const now = performance.now();
      if (now - lastPreviewTime > 200) {
        lastPreviewTime = now;
        if (nodeOverlay.style.display !== "none") {
          for (const [id] of nodePreviewRT) {
            blitPreviewToCanvas(id);
          }
        }
      }

      requestAnimationFrame(loop);
    }

    // ---------- Buttons ----------
    document.getElementById("btnAddSphere").onclick = addSphere;
    document.getElementById("btnAddTorus").onclick = addTorus;
    document.getElementById("btnAddParticles").onclick = () => addParticles("particles");
    document.getElementById("btnAddSmoke").onclick = () => addParticles("smoke");
    document.getElementById("btnDelete").onclick = deleteSelected;
    document.getElementById("btnClear").onclick = clearAll;
    document.getElementById("btnFrame").onclick = frameSelected;
    document.getElementById("btnPause").onclick = togglePause;

    // ---------- Init ----------
    initNodes();
    refreshLayers();
    refreshMaterialUI();
    applyGlobalMode();

    // default object for visibility
    addSphere();

    resize();
    loop();

    // ---------- Notes about extension console errors ----------
    // Si ves "message channel closed" o "content.js Empty store", casi siempre es una extensión del navegador.
    // No afecta este HTML (es externo al runtime de la página).
