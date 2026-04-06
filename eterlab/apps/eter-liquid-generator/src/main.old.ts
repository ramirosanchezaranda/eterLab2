// @ts-nocheck
import * as THREE from "three";

        // ----------------------------
        // State / Params
        // ----------------------------
        const params = {
            seed: Math.random() * 1000,
            paused: false,

            // render
            renderQuality: Math.min(2.0, (window.devicePixelRatio || 1) * 1.25), // pixelRatio
            exposure: 1.05,
            qualitySteps: 1.0, // internal raymarch steps scaler (higher = more iterations)

            // motion + glass
            speed: 0.35,
            warp: 0.65,
            thickness: 0.65,
            ior: 1.35,
            dispersion: 0.85,
            film: 0.85,

            // post
            contrast: 1.05,
            saturation: 1.15,
            vignette: 0.25,

            // shape
            shapeType: 0,
            shapeSize: 0.70,
            shapeRound: 0.18,
            torusR1: 0.55,
            torusR2: 0.18,
            capsuleLen: 0.95,
            capsuleRad: 0.22,
            smoothUnion: 0.35, // metaball smoothness

            // pins
            pinGlobal: 0.55,  // global deformation intensity (non-metaballs)
            pinFalloff: 2.25, // deformation falloff
            defaultPinRadius: 0.45,
            defaultPinWeight: 1.00,

            // light controls
            lightYaw: 0.65,
            lightElev: 0.95,
            lightPower: 1.20,
        };

        const MAX_PINS = 64;

        /** Pins in object space (same space as SDF in shader).
         *  pos (x,y,z), radius (r), weight (w) */
        const pins = [];
        let selectedPin = -1;

        // ----------------------------
        // DOM
        // ----------------------------
        const canvas = document.getElementById("c");
        const overlay = document.getElementById("overlay");
        const statusText = document.getElementById("statusText");

        const pinsListEl = document.getElementById("pinsList");
        const pinSelLabel = document.getElementById("pinSelLabel");

        const shapeTypeEl = document.getElementById("shapeType");

        const bgTopEl = document.getElementById("bgTop");
        const bgBottomEl = document.getElementById("bgBottom");
        const glassTintEl = document.getElementById("glassTint");
        const lightColorEl = document.getElementById("lightColor");

        const slidersShape = document.getElementById("slidersShape");
        const slidersPin = document.getElementById("slidersPin");
        const slidersRender = document.getElementById("slidersRender");

        const btnPlayPause = document.getElementById("btnPlayPause");
        const btnDeletePin = document.getElementById("btnDeletePin");

        // ----------------------------
        // Helpers (UI)
        // ----------------------------
        function addSlider(container, cfg) {
            const { key, label, min, max, step, fmt, onInput, tip } = cfg;
            const wrap = document.createElement("div");
            wrap.className = "slider";
            if (tip) wrap.title = tip;

            const meta = document.createElement("div");
            meta.className = "meta";
            const k = document.createElement("div");
            k.className = "k";
            k.textContent = label;
            const v = document.createElement("div");
            v.className = "v";

            const format = fmt || ((x) => (Math.abs(x) >= 10 ? x.toFixed(1) : x.toFixed(3)));
            v.textContent = format(params[key]);

            meta.appendChild(k); meta.appendChild(v);

            const r = document.createElement("input");
            r.type = "range";
            r.min = min; r.max = max; r.step = step;
            r.value = params[key];

            r.addEventListener("input", () => {
                params[key] = parseFloat(r.value);
                v.textContent = format(params[key]);
                if (onInput) onInput(params[key]);
                requestResize();
            });

            wrap.appendChild(meta);
            wrap.appendChild(r);
            container.appendChild(wrap);
        }

        function clearEl(el) { el.innerHTML = ""; }

        function hexToRgb01(hex) {
            const c = new THREE.Color(hex);
            return [c.r, c.g, c.b];
        }

        // ----------------------------
        // Three.js minimal pipeline
        // ----------------------------
        const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
        renderer.setClearColor(0x000000, 1);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;

        const scene = new THREE.Scene();
        const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

        // Uniform buffers for pins
        const uPins = new Array(MAX_PINS).fill(0).map(() => new THREE.Vector4(0, 0, 0, 0));
        const uPinW = new Float32Array(MAX_PINS);

        const uniforms = {
            uRes: { value: new THREE.Vector2(1, 1) },
            uTime: { value: 0 },
            uSeed: { value: params.seed },

            // glass
            uSpeed: { value: params.speed },
            uWarp: { value: params.warp },
            uThickness: { value: params.thickness },
            uIor: { value: params.ior },
            uDispersion: { value: params.dispersion },
            uFilm: { value: params.film },

            // post
            uContrast: { value: params.contrast },
            uSaturation: { value: params.saturation },
            uVignette: { value: params.vignette },

            // render
            uExposure: { value: params.exposure },
            uQualitySteps: { value: params.qualitySteps },

            // shape
            uShapeType: { value: params.shapeType },
            uShapeSize: { value: params.shapeSize },
            uShapeRound: { value: params.shapeRound },
            uTorus: { value: new THREE.Vector2(params.torusR1, params.torusR2) },
            uCapsule: { value: new THREE.Vector2(params.capsuleLen, params.capsuleRad) },
            uSmoothUnion: { value: params.smoothUnion },

            // pins
            uPinCount: { value: 0 },
            uPins: { value: uPins },
            uPinW: { value: uPinW }, // per-pin weight [-?,?]
            uPinGlobal: { value: params.pinGlobal },
            uPinFalloff: { value: params.pinFalloff },

            // colors
            uBgTop: { value: new THREE.Vector3(...hexToRgb01(bgTopEl.value)) },
            uBgBottom: { value: new THREE.Vector3(...hexToRgb01(bgBottomEl.value)) },
            uTint: { value: new THREE.Vector3(...hexToRgb01(glassTintEl.value)) },
            uLightColor: { value: new THREE.Vector3(...hexToRgb01(lightColorEl.value)) },

            // light
            uLightYaw: { value: params.lightYaw },
            uLightElev: { value: params.lightElev },
            uLightPower: { value: params.lightPower },
        };

        const mat = new THREE.ShaderMaterial({
            uniforms,
            vertexShader: /* glsl */`
      varying vec2 vUv;
      void main(){
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
            fragmentShader: /* glsl */`
      precision highp float;
      varying vec2 vUv;

      uniform vec2 uRes;
      uniform float uTime;
      uniform float uSeed;

      uniform float uExposure;
      uniform float uQualitySteps;

      uniform float uSpeed;
      uniform float uWarp;
      uniform float uThickness;
      uniform float uIor;
      uniform float uDispersion;
      uniform float uFilm;

      uniform float uContrast;
      uniform float uSaturation;
      uniform float uVignette;

      uniform float uShapeType;
      uniform float uShapeSize;
      uniform float uShapeRound;
      uniform vec2  uTorus;
      uniform vec2  uCapsule;
      uniform float uSmoothUnion;

      uniform float uPinGlobal;
      uniform float uPinFalloff;
      uniform int   uPinCount;
      uniform vec4  uPins[64];
      uniform float uPinW[64];

      uniform vec3 uBgTop;
      uniform vec3 uBgBottom;
      uniform vec3 uTint;
      uniform vec3 uLightColor;
      uniform float uLightYaw;
      uniform float uLightElev;
      uniform float uLightPower;

      // --------- utils ----------
      float hash11(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }

      float noise(vec3 p){
        vec3 i=floor(p), f=fract(p);
        f=f*f*(3.0-2.0*f);
        float n=dot(i, vec3(1.0,57.0,113.0));
        float a=hash11(n+0.0);
        float b=hash11(n+1.0);
        float c=hash11(n+57.0);
        float d=hash11(n+58.0);
        float e=hash11(n+113.0);
        float f1=hash11(n+114.0);
        float g=hash11(n+170.0);
        float h=hash11(n+171.0);

        float x1=mix(a,b,f.x);
        float x2=mix(c,d,f.x);
        float x3=mix(e,f1,f.x);
        float x4=mix(g,h,f.x);

        float y1=mix(x1,x2,f.y);
        float y2=mix(x3,x4,f.y);
        return mix(y1,y2,f.z);
      }

      float fbm(vec3 p){
        float s=0.0;
        float a=0.5;
        for(int i=0;i<5;i++){
          s += a*noise(p);
          p *= 2.02;
          a *= 0.55;
        }
        return s;
      }

      // SDF
      float sdSphere(vec3 p, float r){ return length(p)-r; }
      float sdBox(vec3 p, vec3 b){
        vec3 q = abs(p) - b;
        return length(max(q,0.0)) + min(max(q.x,max(q.y,q.z)), 0.0);
      }
      float sdRoundBox(vec3 p, vec3 b, float r){
        return sdBox(p,b) - r;
      }
      float sdTorus(vec3 p, vec2 t){
        vec2 q = vec2(length(p.xz)-t.x, p.y);
        return length(q)-t.y;
      }
      float sdCapsule(vec3 p, vec3 a, vec3 b, float r){
        vec3 pa = p - a, ba = b - a;
        float h = clamp(dot(pa,ba)/dot(ba,ba), 0.0, 1.0);
        return length(pa - ba*h) - r;
      }

      float smin(float a, float b, float k){
        // k=0 -> min
        float h = clamp(0.5 + 0.5*(b-a)/max(k, 1e-5), 0.0, 1.0);
        return mix(b,a,h) - k*h*(1.0-h);
      }

      vec3 env(vec3 rd){
        // simple gradient background (user colors)
        float k = clamp(rd.y*0.5 + 0.5, 0.0, 1.0);
        vec3 bg = mix(uBgBottom, uBgTop, pow(k, 1.35));

        // sun-ish highlight from light dir
        vec3 ldir = normalize(vec3(cos(uLightYaw), uLightElev, sin(uLightYaw)));
        float sun = pow(max(0.0, dot(rd, ldir)), 64.0) * 0.35;
        bg += sun * uLightColor * uLightPower;
        return bg;
      }

      vec3 iridescence(float ndv, float strength){
        float x = (1.0-ndv);
        vec3 a = vec3(0.85, 0.1, 0.95);
        vec3 b = vec3(0.1, 0.95, 0.85);
        vec3 c = vec3(0.95, 0.75, 0.1);
        vec3 col = a*sin(6.283*(x*1.1 + 0.0)) +
                   b*sin(6.283*(x*1.7 + 0.33)) +
                   c*sin(6.283*(x*2.2 + 0.66));
        col = col*0.5 + 0.5;
        return mix(vec3(1.0), col, clamp(strength,0.0,2.0));
      }

      // Pins utilities (no dynamic breaks for compatibility)
      float pinActive(int i){
        // 1 if i < uPinCount else 0
        return step(float(i), float(uPinCount) - 1.0);
      }

      // Base shape SDF (not metaballs)
      float baseShape(vec3 p){
        // sphere / box / torus / capsule
        float d = 1e6;
        if(uShapeType < 1.5){
          d = sdSphere(p, uShapeSize);
        } else if(uShapeType < 2.5){
          d = sdRoundBox(p, vec3(uShapeSize), uShapeRound);
        } else if(uShapeType < 3.5){
          d = sdTorus(p, uTorus);
        } else {
          // capsule along X axis
          vec3 a = vec3(-uCapsule.x*0.5, 0.0, 0.0);
          vec3 b = vec3( uCapsule.x*0.5, 0.0, 0.0);
          d = sdCapsule(p, a, b, uCapsule.y);
        }
        return d;
      }

      // Scene SDF
      float map(vec3 p, out float matId){
        float t = uTime*uSpeed;
        vec3 q = p;

        // warp (liquid wobble)
        float w = fbm(q*1.1 + vec3(0.0, 0.0, t*0.8 + uSeed));
        q += (w - 0.5) * uWarp * vec3(0.35, 0.25, 0.30);

        float d = 1e6;

        if(uShapeType < 0.5){
          // Metaballs: if pins exist, use them; else fallback to procedural 4-sphere scene
          if(uPinCount > 0){
            // first active pin initializes
            d = 1e6;
            for(int i=0;i<64;i++){
              float a = pinActive(i);
              vec4 pin = uPins[i];
              float wgt = uPinW[i];
              float r = max(0.02, pin.w * (1.0 + 0.35*wgt));
              float ds = sdSphere(q - pin.xyz, r);
              float sm = smin(d, ds, uSmoothUnion);
              d = mix(d, sm, a);
            }
          } else {
            // fallback "auto" metaballs
            vec3 c1 = vec3( 0.55*sin(t*0.9), 0.35*cos(t*0.8), 0.50*cos(t*0.6));
            vec3 c2 = vec3(-0.50*cos(t*0.7), 0.45*sin(t*0.9+1.2), 0.55*sin(t*0.7));
            vec3 c3 = vec3( 0.35*sin(t*1.1+2.0), -0.25*cos(t*0.7+0.4), 0.35*sin(t*0.9+1.2));
            vec3 c4 = vec3( 0.55*cos(t*0.8+0.4), 0.35*sin(t*0.6+2.7), 0.45*cos(t*0.7));
            d = sdSphere(q-c1, 0.55);
            d = smin(d, sdSphere(q-c2, 0.50), 0.35);
            d = smin(d, sdSphere(q-c3, 0.48), 0.35);
            d = smin(d, sdSphere(q-c4, 0.52), 0.35);
          }
        } else {
          // Base shape
          d = baseShape(q);

          // Pins as deformers (editable): push/pull the surface
          if(uPinCount > 0){
            float deform = 0.0;
            for(int i=0;i<64;i++){
              float a = pinActive(i);
              vec4 pin = uPins[i];
              float wgt = clamp(uPinW[i], -3.0, 3.0);
              float r = max(0.02, pin.w);
              float dist = length(q - pin.xyz);
              // influence (0 far -> 1 near)
              float influence = smoothstep(r, 0.0, dist);
              // extra falloff control
              influence = pow(influence, max(0.1, uPinFalloff));
              deform += a * influence * wgt;
            }
            d -= deform * uPinGlobal;
          }
        }

        matId = 1.0;
        return d;
      }

      vec3 calcNormal(vec3 p){
        float e = 0.0016;
        float m;
        float dx = map(p+vec3(e,0,0), m) - map(p-vec3(e,0,0), m);
        float dy = map(p+vec3(0,e,0), m) - map(p-vec3(0,e,0), m);
        float dz = map(p+vec3(0,0,e), m) - map(p-vec3(0,0,e), m);
        return normalize(vec3(dx,dy,dz));
      }

      bool march(vec3 ro, vec3 rd, out vec3 hit, out vec3 nrm){
        float t = 0.0;
        float matId;
        float maxT = 7.0;
        for(int i=0;i<220;i++){
          vec3 p = ro + rd*t;
          float d = map(p, matId);
          if(d < 0.0015){ hit=p; nrm=calcNormal(p); return true; }
          // qualitySteps: scale step slightly (higher quality = smaller steps)
          t += d * 0.85 / clamp(uQualitySteps, 0.6, 1.8);
          if(t > maxT) break;
        }
        return false;
      }

      vec3 saturateColor(vec3 c, float s){
        float l = dot(c, vec3(0.299,0.587,0.114));
        return mix(vec3(l), c, s);
      }

      void main(){
        // screen coords (same mapping we use for pins)
        vec2 uv = (gl_FragCoord.xy*2.0 - uRes.xy) / min(uRes.x,uRes.y);

        // camera (subtle drift)
        float t = uTime*uSpeed;
        vec3 ro = vec3(0.0, 0.0, 3.2);
        ro.x += 0.15*sin(t*0.6);
        ro.y += 0.10*cos(t*0.5);

        vec3 ta = vec3(0.0, 0.0, 0.0);
        vec3 ww = normalize(ta-ro);
        vec3 uu = normalize(cross(ww, vec3(0.0,1.0,0.0)));
        vec3 vv = cross(uu, ww);
        vec3 rd = normalize(uu*uv.x + vv*uv.y + ww*1.6);

        vec3 col = env(rd);

        // hit
        vec3 hp, n;
        if(march(ro, rd, hp, n)){
          vec3 v = normalize(ro - hp);
          float ndv = clamp(dot(n, v), 0.0, 1.0);

          // Fresnel
          float fres = pow(1.0-ndv, 5.0);

          // reflection
          vec3 rdir = reflect(-v, n);
          vec3 refl = env(rdir);

          // refraction (cheap dispersion)
          float iorR = uIor + uDispersion*0.02;
          float iorG = uIor;
          float iorB = uIor - uDispersion*0.02;

          vec3 tdirR = refract(-v, n, 1.0/iorR);
          vec3 tdirG = refract(-v, n, 1.0/iorG);
          vec3 tdirB = refract(-v, n, 1.0/iorB);

          vec3 refr;
          refr.r = env(tdirR).r;
          refr.g = env(tdirG).g;
          refr.b = env(tdirB).b;

          // thickness = more absorption / deepening
          float thick = clamp(uThickness, 0.0, 2.0);
          float depth = clamp(length(hp)*0.28 + 0.25, 0.0, 1.0);
          refr *= mix(1.0, 0.85, thick*depth);

          // thin-film
          vec3 film = iridescence(ndv, uFilm);

          // spec highlight
          vec3 ldir = normalize(vec3(cos(uLightYaw), uLightElev, sin(uLightYaw)));
          float spec = pow(max(0.0, dot(reflect(-ldir, n), v)), 120.0) * 1.2;

          // mix reflection/refraction
          vec3 glass = mix(refr, refl, fres);

          // tint + film
          glass *= uTint;
          glass *= film;

          // highlight
          glass += spec * uLightColor * uLightPower;

          col = glass;
        }

        // post: exposure + contrast + saturation + vignette
        col *= uExposure;
        col = pow(col, vec3(1.0/max(0.01,uContrast)));

        col = saturateColor(col, uSaturation);

        float vig = smoothstep(1.2, 0.25, length(uv));
        col *= mix(1.0 - uVignette, 1.0, vig);

        gl_FragColor = vec4(col, 1.0);
      }
    `
        });

        const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
        scene.add(quad);

        // ----------------------------
        // Resize / time
        // ----------------------------
        let needsResize = true;
        function requestResize() { needsResize = true; }

        function resize() {
            const w = canvas.clientWidth;
            const h = canvas.clientHeight;
            renderer.setPixelRatio(Math.min(3.0, Math.max(0.5, params.renderQuality)));
            renderer.setSize(w, h, false);

            // keep overlay in sync
            overlay.width = Math.floor(w * renderer.getPixelRatio());
            overlay.height = Math.floor(h * renderer.getPixelRatio());
            overlay.style.width = w + "px";
            overlay.style.height = h + "px";

            uniforms.uRes.value.set(w, h);
            statusText.textContent = `WebGL: OK | ${w}×${h} | DPR ${renderer.getPixelRatio().toFixed(2)}`;

            needsResize = false;
        }
        window.addEventListener("resize", requestResize);
        requestResize();

        const clock = new THREE.Clock();
        let tAcc = 0;

        // ----------------------------
        // Pins: mapping + render subset
        // ----------------------------
        function screenToUv(clientX, clientY) {
            const rect = canvas.getBoundingClientRect();
            const x = clientX - rect.left;
            const y = clientY - rect.top;
            const w = rect.width;
            const h = rect.height;
            const m = Math.min(w, h);
            // shader uses gl_FragCoord (origin bottom-left). Convert:
            const glX = x;
            const glY = (h - y);
            const uvx = (glX * 2 - w) / m;
            const uvy = (glY * 2 - h) / m;
            return { uvx, uvy, w, h, m, rect, x, y };
        }

        function uvToScreen(uvx, uvy) {
            const rect = canvas.getBoundingClientRect();
            const w = rect.width, h = rect.height;
            const m = Math.min(w, h);
            const glX = (uvx * m + w) * 0.5;
            const glY = (uvy * m + h) * 0.5;
            // back to client (origin top-left)
            const x = glX;
            const y = h - glY;
            return { x, y, rect, w, h, m };
        }

        function pinLabel(i) {
            const p = pins[i];
            return `#${i + 1}  r:${p.r.toFixed(2)}  w:${p.w.toFixed(2)}`;
        }

        function refreshPinsList() {
            pinsListEl.innerHTML = "";
            if (!pins.length) {
                pinsListEl.innerHTML = `<div class="hint">No pins. (Ctrl+drag para crear)</div>`;
                pinSelLabel.textContent = "—";
                btnDeletePin.disabled = true;
                return;
            }
            btnDeletePin.disabled = (selectedPin < 0);

            for (let i = 0; i < pins.length; i++) {
                const row = document.createElement("div");
                row.className = "pin" + (i === selectedPin ? " selected" : "");
                row.title = "Click para seleccionar. Ctrl+drag para mover.";
                const label = document.createElement("div");
                label.className = "label";
                label.textContent = pinLabel(i);

                const del = document.createElement("button");
                del.className = "iconbtn";
                del.textContent = "×";
                del.title = "Borrar este pin";
                del.onclick = (ev) => { ev.stopPropagation(); deletePin(i); };

                row.onclick = () => setSelectedPin(i);
                row.appendChild(label);
                row.appendChild(del);
                pinsListEl.appendChild(row);
            }
            pinSelLabel.textContent = (selectedPin >= 0) ? pinLabel(selectedPin) : "—";
        }

        function setSelectedPin(i) {
            selectedPin = (i >= 0 && i < pins.length) ? i : -1;
            pinSelLabel.textContent = (selectedPin >= 0) ? pinLabel(selectedPin) : "—";
            btnDeletePin.disabled = (selectedPin < 0);
            refreshPinsList();
            renderPinSliders();
        }

        function addPinAt(uvx, uvy) {
            // pins live on z=0 plane by default
            pins.push({ x: uvx, y: uvy, z: 0.0, r: params.defaultPinRadius, w: params.defaultPinWeight });
            setSelectedPin(pins.length - 1);
        }

        function deletePin(i) {
            if (i < 0 || i >= pins.length) return;
            pins.splice(i, 1);
            if (selectedPin === i) selectedPin = -1;
            if (selectedPin > i) selectedPin--;
            refreshPinsList();
            renderPinSliders();
        }

        function clearPins() {
            pins.length = 0;
            selectedPin = -1;
            refreshPinsList();
            renderPinSliders();
        }

        function getNearestPinByScreen(clientX, clientY, maxPx = 14) {
            if (!pins.length) return -1;
            const rect = canvas.getBoundingClientRect();
            const px = clientX - rect.left;
            const py = clientY - rect.top;

            let best = -1;
            let bestD2 = (maxPx * maxPx);
            for (let i = 0; i < pins.length; i++) {
                const sc = uvToScreen(pins[i].x, pins[i].y);
                const dx = (sc.x - px);
                const dy = (sc.y - py);
                const d2 = dx * dx + dy * dy;
                if (d2 < bestD2) {
                    bestD2 = d2;
                    best = i;
                }
            }
            return best;
        }

        function buildActivePins() {
            // allow "infinite" pins: we keep all, but send top MAX_PINS by |weight|*radius (selected always included)
            const scored = pins.map((p, i) => ({
                i,
                score: Math.abs(p.w) * (p.r + 0.05)
            }));
            scored.sort((a, b) => b.score - a.score);
            const active = scored.slice(0, MAX_PINS).map(s => s.i);

            if (selectedPin >= 0 && !active.includes(selectedPin)) {
                active[active.length - 1] = selectedPin;
            }
            return active;
        }

        function pushPinsToUniforms() {
            const active = buildActivePins();
            const count = Math.min(active.length, MAX_PINS);

            // reset
            for (let i = 0; i < MAX_PINS; i++) {
                uPins[i].set(0, 0, 0, 0);
                uPinW[i] = 0;
            }

            for (let ui = 0; ui < count; ui++) {
                const p = pins[active[ui]];
                uPins[ui].set(p.x, p.y, p.z, p.r);
                uPinW[ui] = p.w;
            }
            uniforms.uPinCount.value = count;
        }

        // ----------------------------
        // Overlay drawing
        // ----------------------------
        function drawOverlay() {
            const ctx = overlay.getContext("2d");
            if (!ctx) return;
            const rect = canvas.getBoundingClientRect();
            const w = overlay.width, h = overlay.height;
            ctx.clearRect(0, 0, w, h);

            const dpr = renderer.getPixelRatio();
            const scaleX = w / rect.width;
            const scaleY = h / rect.height;

            // pins (all pins, not just active)
            for (let i = 0; i < pins.length; i++) {
                const p = pins[i];
                const sc = uvToScreen(p.x, p.y);
                const x = sc.x * scaleX;
                const y = sc.y * scaleY;

                const rad = Math.max(6, p.r * 10.0) * dpr;
                ctx.beginPath();
                ctx.arc(x, y, rad, 0, Math.PI * 2);

                // style
                const isSel = (i === selectedPin);
                ctx.strokeStyle = isSel ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.55)";
                ctx.lineWidth = isSel ? 2.5 * dpr : 1.5 * dpr;
                ctx.stroke();

                // center dot
                ctx.beginPath();
                ctx.arc(x, y, 2.5 * dpr, 0, Math.PI * 2);
                ctx.fillStyle = isSel ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.65)";
                ctx.fill();

                // label index
                ctx.font = `${12 * dpr}px ${getComputedStyle(document.body).fontFamily}`;
                ctx.fillStyle = "rgba(255,255,255,0.80)";
                ctx.fillText(String(i + 1), x + (rad + 6 * dpr), y + 4 * dpr);
            }
        }

        // ----------------------------
        // UI: shape + pins + render sliders
        // ----------------------------
        function renderShapeSliders() {
            clearEl(slidersShape);

            addSlider(slidersShape, {
                key: "smoothUnion", label: "Smooth Union", min: 0.0, max: 0.9, step: 0.01,
                tip: "Solo en Metaballs: suaviza la unión entre esferas (smin). 0 = hard union.",
                onInput: (v) => uniforms.uSmoothUnion.value = v
            });

            addSlider(slidersShape, {
                key: "shapeSize", label: "Size", min: 0.25, max: 1.25, step: 0.01,
                tip: "Tamaño de la forma base (sphere/box) o escala general del objeto.",
                onInput: (v) => uniforms.uShapeSize.value = v
            });

            addSlider(slidersShape, {
                key: "shapeRound", label: "Roundness", min: 0.0, max: 0.5, step: 0.01,
                tip: "Solo en Round Box: redondeo de bordes.",
                onInput: (v) => uniforms.uShapeRound.value = v
            });

            addSlider(slidersShape, {
                key: "torusR1", label: "Torus R1", min: 0.15, max: 1.1, step: 0.01,
                tip: "Solo en Torus: radio principal.",
                onInput: (v) => uniforms.uTorus.value.set(params.torusR1, params.torusR2)
            });

            addSlider(slidersShape, {
                key: "torusR2", label: "Torus R2", min: 0.04, max: 0.5, step: 0.01,
                tip: "Solo en Torus: radio del tubo.",
                onInput: (v) => uniforms.uTorus.value.set(params.torusR1, params.torusR2)
            });

            addSlider(slidersShape, {
                key: "capsuleLen", label: "Capsule Len", min: 0.25, max: 1.8, step: 0.01,
                tip: "Solo en Capsule: largo.",
                onInput: (v) => uniforms.uCapsule.value.set(params.capsuleLen, params.capsuleRad)
            });

            addSlider(slidersShape, {
                key: "capsuleRad", label: "Capsule Rad", min: 0.05, max: 0.5, step: 0.01,
                tip: "Solo en Capsule: radio.",
                onInput: (v) => uniforms.uCapsule.value.set(params.capsuleLen, params.capsuleRad)
            });

            // pins global deform controls
            addSlider(slidersShape, {
                key: "pinGlobal", label: "Pin Strength", min: 0.0, max: 2.0, step: 0.01,
                tip: "En modos NO metaballs: cuánto empujan/meten los pins (deformación).",
                onInput: (v) => uniforms.uPinGlobal.value = v
            });

            addSlider(slidersShape, {
                key: "pinFalloff", label: "Pin Falloff", min: 0.3, max: 5.0, step: 0.01,
                tip: "En modos NO metaballs: cómo cae la influencia del pin con la distancia. Más alto = más localizado.",
                onInput: (v) => uniforms.uPinFalloff.value = v
            });
        }

        function renderPinSliders() {
            clearEl(slidersPin);
            if (selectedPin < 0 || !pins[selectedPin]) {
                slidersPin.innerHTML = `<div class="hint">Seleccioná un pin para editar Radius/Weight.</div>`;
                return;
            }
            const p = pins[selectedPin];

            // custom sliders operating on the selected pin
            const make = (label, min, max, step, get, set, tip, fmt) => {
                const wrap = document.createElement("div");
                wrap.className = "slider";
                if (tip) wrap.title = tip;

                const meta = document.createElement("div");
                meta.className = "meta";
                const k = document.createElement("div"); k.className = "k"; k.textContent = label;
                const v = document.createElement("div"); v.className = "v";
                const format = fmt || ((x) => (Math.abs(x) >= 10 ? x.toFixed(1) : x.toFixed(3)));
                v.textContent = format(get());
                meta.append(k, v);

                const r = document.createElement("input");
                r.type = "range"; r.min = min; r.max = max; r.step = step; r.value = get();
                r.addEventListener("input", () => {
                    set(parseFloat(r.value));
                    v.textContent = format(get());
                    refreshPinsList();
                });

                wrap.append(meta, r);
                slidersPin.appendChild(wrap);
            };

            make("Radius", 0.05, 1.20, 0.01, () => p.r, (v) => { p.r = v; }, "En Metaballs: radio de la esfera. En Deform: radio de influencia.");
            make("Weight", -2.0, 2.0, 0.01, () => p.w, (v) => { p.w = v; }, "Metaballs: escala radio (+/-). Deform: + empuja afuera, - mete hacia adentro.");
            make("Depth (Z)", -0.8, 0.8, 0.01, () => p.z, (v) => { p.z = v; }, "Mueve el pin en Z (profundidad). Puede cambiar la lectura del volumen.");
        }

        function renderRenderSliders() {
            clearEl(slidersRender);

            addSlider(slidersRender, {
                key: "renderQuality", label: "Render Quality", min: 0.75, max: 2.75, step: 0.01,
                tip: "Sube/baja la nitidez cambiando el pixel ratio (DPR). Más alto = más nítido y más pesado.",
                fmt: (v) => v.toFixed(2),
                onInput: () => requestResize()
            });

            addSlider(slidersRender, {
                key: "qualitySteps", label: "Ray Steps", min: 0.6, max: 1.8, step: 0.01,
                tip: "Cantidad de iteraciones de raymarch. Más = menos banding/fugas, más lento.",
                onInput: (v) => uniforms.uQualitySteps.value = v
            });

            addSlider(slidersRender, {
                key: "exposure", label: "Exposure", min: 0.6, max: 1.8, step: 0.01,
                tip: "Brillo general (se aplica al final).",
                onInput: (v) => uniforms.uExposure.value = v
            });

            addSlider(slidersRender, {
                key: "speed", label: "Speed", min: 0.0, max: 2.0, step: 0.01,
                tip: "Velocidad de animación de la escena (drift + fallback metaballs).",
                onInput: (v) => uniforms.uSpeed.value = v
            });

            addSlider(slidersRender, {
                key: "warp", label: "Warp", min: 0.0, max: 2.0, step: 0.01,
                tip: "Ondulación/ruido aplicado al volumen: look “líquido”.",
                onInput: (v) => uniforms.uWarp.value = v
            });

            addSlider(slidersRender, {
                key: "thickness", label: "Thickness", min: 0.0, max: 2.0, step: 0.01,
                tip: "Aumenta sensación de espesor (absorción) en refracción.",
                onInput: (v) => uniforms.uThickness.value = v
            });

            addSlider(slidersRender, {
                key: "ior", label: "IOR", min: 1.0, max: 1.8, step: 0.001,
                tip: "Index of Refraction. Más alto = más distorsión tipo vidrio.",
                fmt: (v) => v.toFixed(3),
                onInput: (v) => uniforms.uIor.value = v
            });

            addSlider(slidersRender, {
                key: "dispersion", label: "Dispersion", min: 0.0, max: 2.0, step: 0.01,
                tip: "Separación RGB (chromatic dispersion) en la refracción.",
                onInput: (v) => uniforms.uDispersion.value = v
            });

            addSlider(slidersRender, {
                key: "film", label: "Iridescence", min: 0.0, max: 2.0, step: 0.01,
                tip: "Thin-film iridescence (colores por ángulo).",
                onInput: (v) => uniforms.uFilm.value = v
            });

            addSlider(slidersRender, {
                key: "contrast", label: "Contrast", min: 0.7, max: 1.6, step: 0.01,
                tip: "Contraste post (curva simple).",
                onInput: (v) => uniforms.uContrast.value = v
            });

            addSlider(slidersRender, {
                key: "saturation", label: "Saturation", min: 0.0, max: 2.0, step: 0.01,
                tip: "Saturación post.",
                onInput: (v) => uniforms.uSaturation.value = v
            });

            addSlider(slidersRender, {
                key: "vignette", label: "Vignette", min: 0.0, max: 1.0, step: 0.01,
                tip: "Oscurece bordes.",
                onInput: (v) => uniforms.uVignette.value = v
            });

            addSlider(slidersRender, {
                key: "lightYaw", label: "Light Yaw", min: 0.0, max: 6.283, step: 0.001,
                tip: "Dirección de luz: giro horizontal.",
                fmt: (v) => v.toFixed(3),
                onInput: (v) => uniforms.uLightYaw.value = v
            });

            addSlider(slidersRender, {
                key: "lightElev", label: "Light Elev", min: 0.05, max: 1.35, step: 0.001,
                tip: "Dirección de luz: elevación (Y).",
                fmt: (v) => v.toFixed(3),
                onInput: (v) => uniforms.uLightElev.value = v
            });

            addSlider(slidersRender, {
                key: "lightPower", label: "Light Power", min: 0.0, max: 2.5, step: 0.01,
                tip: "Intensidad de highlights / sol.",
                onInput: (v) => uniforms.uLightPower.value = v
            });
        }

        // ----------------------------
        // Input: pins editing
        // ----------------------------
        let dragPin = -1;

        canvas.addEventListener("pointerdown", (e) => {
            // ctrl-drag: create/move pin
            if (e.button !== 0) return;

            const near = getNearestPinByScreen(e.clientX, e.clientY, 16);

            if (e.ctrlKey) {
                e.preventDefault();
                canvas.setPointerCapture(e.pointerId);

                if (near >= 0) {
                    dragPin = near;
                    setSelectedPin(near);
                } else {
                    const { uvx, uvy } = screenToUv(e.clientX, e.clientY);
                    addPinAt(uvx, uvy);
                    dragPin = selectedPin;
                }
            } else {
                // normal click: select nearest pin if any
                if (near >= 0) {
                    setSelectedPin(near);
                } else {
                    setSelectedPin(-1);
                }
            }
        });

        canvas.addEventListener("pointermove", (e) => {
            if (dragPin < 0) return;
            const { uvx, uvy } = screenToUv(e.clientX, e.clientY);
            const p = pins[dragPin];
            if (!p) return;
            p.x = uvx; p.y = uvy;
            refreshPinsList();
        });

        canvas.addEventListener("pointerup", (e) => {
            if (dragPin < 0) return;
            try { canvas.releasePointerCapture(e.pointerId); } catch { }
            dragPin = -1; // position stays where you released (requested)
        });

        // Delete key
        window.addEventListener("keydown", (e) => {
            if (e.key === " ") {
                e.preventDefault();
                togglePause();
            }
            if (e.key === "Delete") {
                if (selectedPin >= 0) deletePin(selectedPin);
            }
        });

        // ----------------------------
        // UI hooks
        // ----------------------------
        function togglePause() {
            params.paused = !params.paused;
            btnPlayPause.textContent = params.paused ? "Play" : "Pause";
        }

        document.getElementById("btnNewSeed").onclick = () => {
            params.seed = Math.random() * 1000;
            uniforms.uSeed.value = params.seed;
        };

        btnPlayPause.onclick = togglePause;

        document.getElementById("btnReset").onclick = resetParams;

        document.getElementById("btnAddPin").onclick = () => {
            addPinAt(0, 0);
        };

        btnDeletePin.onclick = () => { if (selectedPin >= 0) deletePin(selectedPin); };

        document.getElementById("btnClearPins").onclick = clearPins;

        shapeTypeEl.onchange = () => {
            params.shapeType = parseInt(shapeTypeEl.value, 10);
            uniforms.uShapeType.value = params.shapeType;
        };

        bgTopEl.oninput = () => uniforms.uBgTop.value.set(...hexToRgb01(bgTopEl.value));
        bgBottomEl.oninput = () => uniforms.uBgBottom.value.set(...hexToRgb01(bgBottomEl.value));
        glassTintEl.oninput = () => uniforms.uTint.value.set(...hexToRgb01(glassTintEl.value));
        lightColorEl.oninput = () => uniforms.uLightColor.value.set(...hexToRgb01(lightColorEl.value));

        // Export PNG
        document.getElementById("btnPng").onclick = () => {
            const a = document.createElement("a");
            a.download = "eter-liquid.png";
            a.href = canvas.toDataURL("image/png");
            a.click();
        };

        // Record video
        let mediaRecorder = null;
        let chunks = [];
        const btnRec = document.getElementById("btnRec");
        const btnStop = document.getElementById("btnStop");

        function startRecording() {
            const stream = canvas.captureStream(60);
            let mime = "video/webm;codecs=vp9";
            if (!MediaRecorder.isTypeSupported(mime)) mime = "video/webm;codecs=vp8";
            mediaRecorder = new MediaRecorder(stream, { mimeType: mime });
            chunks = [];

            mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
            mediaRecorder.onstop = () => {
                const blob = new Blob(chunks, { type: "video/webm" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "eter-liquid.webm";
                a.click();
                setTimeout(() => URL.revokeObjectURL(url), 5000);
            };
            mediaRecorder.start();
        }

        btnRec.onclick = () => {
            startRecording();
            btnRec.disabled = true;
            btnStop.disabled = false;
        };
        btnStop.onclick = () => {
            if (mediaRecorder && mediaRecorder.state !== "inactive") mediaRecorder.stop();
            btnRec.disabled = false;
            btnStop.disabled = true;
        };

        // ----------------------------
        // Init + loop
        // ----------------------------
        function init() {
            // default: a couple pins so you see it immediately
            addPinAt(-0.35, 0.15);
            pins[pins.length - 1].r = 0.55;
            pins[pins.length - 1].w = 1.0;

            addPinAt(0.25, -0.10);
            pins[pins.length - 1].r = 0.48;
            pins[pins.length - 1].w = 0.9;

            setSelectedPin(0);
            refreshPinsList();
            renderShapeSliders();
            renderPinSliders();
            renderRenderSliders();
            refreshUniformsFromParams();
        }

        function refreshUniformsFromParams() {
            uniforms.uSeed.value = params.seed;

            uniforms.uSpeed.value = params.speed;
            uniforms.uWarp.value = params.warp;
            uniforms.uThickness.value = params.thickness;
            uniforms.uIor.value = params.ior;
            uniforms.uDispersion.value = params.dispersion;
            uniforms.uFilm.value = params.film;

            uniforms.uContrast.value = params.contrast;
            uniforms.uSaturation.value = params.saturation;
            uniforms.uVignette.value = params.vignette;

            uniforms.uExposure.value = params.exposure;
            uniforms.uQualitySteps.value = params.qualitySteps;

            uniforms.uShapeType.value = params.shapeType;
            uniforms.uShapeSize.value = params.shapeSize;
            uniforms.uShapeRound.value = params.shapeRound;
            uniforms.uTorus.value.set(params.torusR1, params.torusR2);
            uniforms.uCapsule.value.set(params.capsuleLen, params.capsuleRad);
            uniforms.uSmoothUnion.value = params.smoothUnion;

            uniforms.uPinGlobal.value = params.pinGlobal;
            uniforms.uPinFalloff.value = params.pinFalloff;

            uniforms.uLightYaw.value = params.lightYaw;
            uniforms.uLightElev.value = params.lightElev;
            uniforms.uLightPower.value = params.lightPower;

            renderer.toneMappingExposure = params.exposure;
        }

        function resetParams() {
            const keepSeed = params.seed;
            Object.assign(params, {
                seed: keepSeed,
                paused: false,
                renderQuality: Math.min(2.0, (window.devicePixelRatio || 1) * 1.25),
                exposure: 1.05,
                qualitySteps: 1.0,

                speed: 0.35,
                warp: 0.65,
                thickness: 0.65,
                ior: 1.35,
                dispersion: 0.85,
                film: 0.85,

                contrast: 1.05,
                saturation: 1.15,
                vignette: 0.25,

                shapeType: 0,
                shapeSize: 0.70,
                shapeRound: 0.18,
                torusR1: 0.55,
                torusR2: 0.18,
                capsuleLen: 0.95,
                capsuleRad: 0.22,
                smoothUnion: 0.35,

                pinGlobal: 0.55,
                pinFalloff: 2.25,
                defaultPinRadius: 0.45,
                defaultPinWeight: 1.00,

                lightYaw: 0.65,
                lightElev: 0.95,
                lightPower: 1.20,
            });

            shapeTypeEl.value = String(params.shapeType);
            refreshUniformsFromParams();
            renderShapeSliders();
            renderRenderSliders();
            renderPinSliders();
            refreshPinsList();
            requestResize();
        }

        init();

        function loop() {
            if (needsResize) resize();

            const dt = clock.getDelta();
            if (!params.paused) tAcc += dt;
            uniforms.uTime.value = tAcc;

            pushPinsToUniforms();
            renderer.render(scene, cam);
            drawOverlay();

            requestAnimationFrame(loop);
        }
        loop();
