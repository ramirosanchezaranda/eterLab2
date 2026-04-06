// @ts-nocheck
// ------------------------------------------------------------
    // WebGL FX viewer (base + advanced ping-pong feedback)
    // - Pass 1 (FX): renders to ping texture (uPrev -> feedback)
    // - Pass 2 (BLIT): draws ping texture to screen
    // ------------------------------------------------------------
    const canvas = document.getElementById("c");
    const statusEl = document.getElementById("status");
    function setStatus(msg) { try { statusEl.textContent = String(msg); } catch (_e) { } }
    const slidersEl = document.getElementById("sliders");
    const fileEl = document.getElementById("file");
    const btnUpload = document.getElementById("btnUpload");
    const fpsEl = document.getElementById("fps");
    const themeToggle = document.getElementById("themeToggle");
    const btnRecord = document.getElementById("btnRecord");

    const btnPlay = document.getElementById("btnPlay");

    const STORAGE_KEY = "eter-2design-v2";
    const THEME_KEY = "eter-2design-theme";

    function applyTheme(mode) {
      const dark = (mode === "dark");
      document.body.classList.toggle("theme-dark", dark);
      if (themeToggle) {
        themeToggle.textContent = dark ? "☾" : "☀";
        themeToggle.setAttribute("aria-pressed", dark ? "true" : "false");
      }
      try { localStorage.setItem(THEME_KEY, mode); } catch (_e) { }
    }
    (function initTheme() {
      let mode = "light";
      try { mode = localStorage.getItem(THEME_KEY) || "light"; } catch (_e) { }
      // respect OS preference only if user never chose
      if (!mode) {
        mode = (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light";
      }
      applyTheme(mode);
      themeToggle?.addEventListener("click", () => {
        const next = document.body.classList.contains("theme-dark") ? "light" : "dark";
        applyTheme(next);
      });
    })();


    // Resize cache (must be declared before any resize() calls)
    let lastW = 0, lastH = 0;

    // Resize cache (must be declared before any resize() calls)
    const gl = canvas.getContext("webgl", { premultipliedAlpha: false, antialias: true });
    if (!gl) {
      alert("WebGL no disponible en este navegador.");
      throw new Error("WebGL unavailable");
    }
    // --- GPU caps (for local-file safe + maximum-quality uploads) ---
    const CAPS = {
      maxTex: gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096,
      maxRB: gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) || 4096,
    };
    const MAX_RT = Math.max(512, Math.min(CAPS.maxTex, CAPS.maxRB));

    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    // --- Vertex (full-screen quad) ---
    const VS = `
      attribute vec2 aPos;
      varying vec2 vUv;
      void main(){
        vUv = aPos * 0.5 + 0.5;
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;

    // --- Fragment: base + advanced effects ---
    const FS_FX = `
      precision highp float;
      varying vec2 vUv;

      uniform sampler2D uTex;   // source image
      uniform sampler2D uPrev;  // previous frame (feedback buffer)
      uniform vec2 uRes;
      uniform float uTime;
      uniform vec2 uMouse;

      // Image fitting (avoid stretch)
      uniform float uImgAspect;   // imgW/imgH
      uniform float uViewAspect;  // viewW/viewH

      // ----------------------
      // Toggles (0/1)
      // base
      uniform float fx_stippling;
      uniform float fx_dots;
      uniform float fx_patterns;
      uniform float fx_edge;
      uniform float fx_distort;
      uniform float fx_displace;
      uniform float fx_dither;
      uniform float fx_recolor;
      uniform float fx_crt;
      uniform float fx_ascii;

      // advanced (10)
      uniform float fx_feedback;
      uniform float fx_curl;
      uniform float fx_advect;
      uniform float fx_halftone;
      uniform float fx_film;
      uniform float fx_ca;
      uniform float fx_bloom;
      uniform float fx_fog;
      uniform float fx_lut;
      uniform float fx_dof;
      uniform float fx_disp;
      uniform float fx_analog;
      uniform float fx_portal;
      uniform float fx_refract;
      uniform float fx_glitch;

      // ----------------------
      // Params
      // global
      uniform float p_quality;        // just for UI (not used in shader)
      uniform float p_intensity;      // master intensity
      uniform float p_scale;          // master scale

      // base params
      uniform float p_threshold;      // shared threshold (edge/dither/stipple)
      uniform float p_noise;          // shared noise
      uniform float p_warp;           // distort/displace strength
      uniform float p_dotSize;        // dots/stipple size
      uniform float p_palette;        // recolor palette selector (0..1)
      uniform float p_scan;           // crt scanlines
      uniform float p_pixel;          // ascii cell size

      // advanced params
      uniform float fb_decay;         // feedback persistence
      uniform float fb_mix;           // new frame mix
      uniform float fb_smear;         // smear amount

      uniform float curl_strength;
      uniform float curl_scale;
      uniform float curl_speed;

      uniform float adv_strength;
      uniform float adv_detail;

      uniform float ht_size;
      uniform float ht_amount;
      uniform float ht_temporal;

      uniform float film_grain;
      uniform float film_vignette;
      uniform float film_gate;

      uniform float double_amount;
      uniform float motion_x;
      uniform float motion_y;

      uniform float ca_amount;
      uniform float soft_amount;

      uniform float bloom_thr;
      uniform float bloom_int;
      uniform float bloom_rad;

  uniform float fog_amount;
  uniform float fog_depth;
  uniform float fog_tint;

  uniform float lut_amount;
  uniform float lut_style;

  uniform float dof_amount;
  uniform float dof_radius;

  uniform float disp_amount;

      uniform float portal_int;
      uniform float portal_scale;

      uniform float refr_strength;
      uniform float refr_blur;

      uniform float glitch_amt;
      uniform float glitch_rate;

      // ----------------------
      // hash / noise
      float hash(vec2 p){
        p = fract(p*vec2(123.34, 345.45));
        p += dot(p, p+34.345);
        return fract(p.x*p.y);
      }
      float noise(vec2 p){
        vec2 i = floor(p);
        vec2 f = fract(p);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        vec2 u = f*f*(3.0-2.0*f);
        return mix(a, b, u.x) + (c-a)*u.y*(1.0-u.x) + (d-b)*u.x*u.y;
      }
      vec2 gradNoise(vec2 p){
        float e = 0.0025;
        float n1 = noise(p + vec2(e,0.0));
        float n2 = noise(p - vec2(e,0.0));
        float n3 = noise(p + vec2(0.0,e));
        float n4 = noise(p - vec2(0.0,e));
        return vec2(n1-n2, n3-n4)/(2.0*e);
      }
      vec2 curl(vec2 p){
        vec2 g = gradNoise(p);
        return vec2(g.y, -g.x);
      }

      float luma(vec3 c){ return dot(c, vec3(0.2126,0.7152,0.0722)); }

      // Viewport UV -> image UV ("contain" fit). Out-of-bounds returns black.
      vec2 mapSrcUV(vec2 uv){
        // If aspects are invalid (still loading), fall back.
        float ia = max(1e-6, uImgAspect);
        float va = max(1e-6, uViewAspect);
        vec2 s = (ia > va) ? vec2(1.0, va/ia) : vec2(ia/va, 1.0);
        return (uv - 0.5) / s + 0.5;
      }
      vec4 sampleSrc(vec2 uv){
        vec2 tuv = mapSrcUV(uv);
        // mask outside image area
        float m = step(0.0, tuv.x) * step(0.0, tuv.y) * step(tuv.x, 1.0) * step(tuv.y, 1.0);
        vec4 c = texture2D(uTex, clamp(tuv, 0.0, 1.0));
        return c * m;
      }

      // tiny Sobel edge on source (cheap)
      float edgeSobel(vec2 uv){
        vec2 px = 1.0 / uRes;
        float tl = luma(sampleSrc(uv + px*vec2(-1.0,-1.0)).rgb);
        float  l = luma(sampleSrc(uv + px*vec2(-1.0, 0.0)).rgb);
        float bl = luma(sampleSrc(uv + px*vec2(-1.0, 1.0)).rgb);
        float  t = luma(sampleSrc(uv + px*vec2( 0.0,-1.0)).rgb);
        float  b = luma(sampleSrc(uv + px*vec2( 0.0, 1.0)).rgb);
        float tr = luma(sampleSrc(uv + px*vec2( 1.0,-1.0)).rgb);
        float  r = luma(sampleSrc(uv + px*vec2( 1.0, 0.0)).rgb);
        float br = luma(sampleSrc(uv + px*vec2( 1.0, 1.0)).rgb);

        float gx = -tl - 2.0*l - bl + tr + 2.0*r + br;
        float gy = -tl - 2.0*t - tr + bl + 2.0*b + br;
        return length(vec2(gx,gy));
      }

      // simple palette recolor (3 palettes)
      vec3 palette(float t, int id){
        if(id==0){
          return mix(vec3(0.06,0.06,0.08), vec3(0.96,0.96,0.99), t);
        }else if(id==1){
          vec3 a=vec3(0.08,0.07,0.06);
          vec3 b=vec3(0.96,0.94,0.88);
          return mix(a,b,t);
        }else{
          vec3 a=vec3(0.04,0.04,0.05);
          vec3 b=vec3(0.90,0.90,0.94);
          return mix(a,b,t);
        }
      }

      vec3 blur9(sampler2D tex, vec2 uv, float r){
        vec2 px = 1.0/uRes;
        vec3 c = texture2D(tex, uv).rgb * 0.28;
        c += texture2D(tex, uv + px*vec2( r, 0.0)).rgb * 0.12;
        c += texture2D(tex, uv + px*vec2(-r, 0.0)).rgb * 0.12;
        c += texture2D(tex, uv + px*vec2(0.0, r)).rgb * 0.12;
        c += texture2D(tex, uv + px*vec2(0.0,-r)).rgb * 0.12;
        c += texture2D(tex, uv + px*vec2( r, r)).rgb * 0.06;
        c += texture2D(tex, uv + px*vec2(-r, r)).rgb * 0.06;
        c += texture2D(tex, uv + px*vec2( r,-r)).rgb * 0.06;
        c += texture2D(tex, uv + px*vec2(-r,-r)).rgb * 0.06;
        return c;
      }

      // Same blur but sampling the fitted source (avoids stretch / keeps correct image UV)
      vec3 blur9Src(vec2 uv, float r){
        vec2 px = 1.0/uRes;
        vec3 c = sampleSrc(uv).rgb * 0.28;
        c += sampleSrc(uv + px*vec2( r, 0.0)).rgb * 0.12;
        c += sampleSrc(uv + px*vec2(-r, 0.0)).rgb * 0.12;
        c += sampleSrc(uv + px*vec2(0.0, r)).rgb * 0.12;
        c += sampleSrc(uv + px*vec2(0.0,-r)).rgb * 0.12;
        c += sampleSrc(uv + px*vec2( r, r)).rgb * 0.06;
        c += sampleSrc(uv + px*vec2(-r, r)).rgb * 0.06;
        c += sampleSrc(uv + px*vec2( r,-r)).rgb * 0.06;
        c += sampleSrc(uv + px*vec2(-r,-r)).rgb * 0.06;
        return c;
      }

      // Minimal “portal” (cheap ray-ish glow, not full raymarch)
      // keeps it lightweight for WebGL1.
      vec3 portalGlow(vec2 uv, vec2 center, float time, float scale){
        vec2 p = (uv - center);
        p.x *= uRes.x/uRes.y;
        p *= scale;

        float r = length(p);
        float ring = exp(-10.0*abs(r-0.28)) + 0.6*exp(-14.0*abs(r-0.44));
        float swirl = sin(atan(p.y,p.x)*6.0 + time*1.1) * 0.5 + 0.5;
        float core = exp(-10.0*r*r);

        vec3 c1 = vec3(0.10,0.16,0.35);
        vec3 c2 = vec3(0.45,0.55,0.95);
        vec3 col = mix(c1,c2, swirl) * (ring*0.8 + core*0.35);
        return col;
      }

      void main(){
        vec2 uv = vUv;

        // Gate weave (micro) shifts UV a bit (used by film pack)
        if(fx_film > 0.5){
          float jx = (noise(vec2(uTime*1.2, 0.0)) - 0.5) * film_gate * 0.006;
          float jy = (noise(vec2(0.0, uTime*0.9)) - 0.5) * film_gate * 0.006;
          uv += vec2(jx, jy);
        }

        // Elegant glitch (pre-sample): horizontal slices offset
        if(fx_glitch > 0.5){
          float slice = floor(uv.y * (18.0 + glitch_rate*80.0));
          float rnd = hash(vec2(slice, floor(uTime*6.0)));
          float on = step(0.78, rnd);
          float off = (rnd - 0.5) * glitch_amt * 0.06;
          uv.x += off * on;
        }

        // Build flow field (curl + advect)
        vec2 flow = vec2(0.0);
        if(fx_curl > 0.5 || fx_advect > 0.5){
          vec2 p = uv*2.0 - 1.0;
          p.x *= uRes.x/uRes.y;

          float t = uTime;
          vec2 c = curl(p*curl_scale + t*curl_speed);

          if(fx_curl > 0.5){
            flow += c * curl_strength;
          }

          if(fx_advect > 0.5){
            vec2 c2 = curl(p*(curl_scale*adv_detail) + t*(curl_speed*1.25));
            // stronger near mouse
            float md = distance(uv, uMouse);
            float k = smoothstep(0.65, 0.05, md);
            flow += c2 * (adv_strength*(0.55 + 0.85*k));
          }
        }

        // Base warp/distort/displace (kept from original, but cleaner mapping)
        if (fx_distort > 0.5) {
          float n = noise(uv*(1.0 + p_scale*8.0) + uTime*0.12);
          float n2 = noise(uv*(1.0 + p_scale*12.0) - uTime*0.10);
          vec2 warp = (vec2(n, n2) - 0.5) * p_warp * 0.03;
          uv += warp;
        }
        if (fx_displace > 0.5) {
          float band = sin((uv.y + uTime*0.05) * (40.0 + p_scale*140.0));
          float off = (noise(vec2(uv.y*50.0, uTime*2.0)) - 0.5);
          uv.x += (band*0.5 + off) * p_warp * 0.02;
        }

        // Apply flow as UV warp if curl/advect enabled (subtle)
        if(fx_curl > 0.5 || fx_advect > 0.5){
          uv += flow * 0.020 * clamp(p_intensity,0.0,1.0);
        }

        // Source sample
        vec4 tex = sampleSrc(uv);
        vec3 col = tex.rgb;

        // EDGE overlay
        if (fx_edge > 0.5) {
          float e = edgeSobel(uv);
          e = smoothstep(p_threshold*0.35, p_threshold*1.6, e);
          col = mix(col, vec3(0.0), e * (0.30 + p_intensity*0.95));
        }

        // PATTERNS overlay
        if (fx_patterns > 0.5) {
          vec2 p = uv * (10.0 + p_scale*80.0);
          float g = step(0.985, fract(p.x)) + step(0.985, fract(p.y));
          col = mix(col, vec3(0.0), clamp(g,0.0,1.0) * 0.22 * p_intensity);
        }

        // DOTS (halftone-ish)
        if (fx_dots > 0.5) {
          float l = luma(col);
          float dens = 20.0 + p_scale*160.0;
          dens *= mix(0.7, 1.6, p_dotSize);
          vec2 p = uv * dens;
          vec2 f = fract(p) - 0.5;
          float d = length(f);
          float r = mix(0.40, 0.06, l); // brighter => smaller
          float m = smoothstep(r, r-0.03, d);
          col = mix(col, vec3(0.0), m * (0.28 + p_intensity*0.95));
        }

        // STIPPLING
        if (fx_stippling > 0.5) {
          float l = luma(col);
          float dens = (60.0 + p_scale*520.0) * mix(0.7, 1.6, p_dotSize);
          float n = hash(floor(uv * dens));
          float t = l + (n-0.5)*p_noise*0.35;
          float ink = step(p_threshold, t);
          col = mix(col, vec3(0.06,0.06,0.08), 1.0 - ink);
        }

        // DITHERING (cheap ordered-ish)
        if (fx_dither > 0.5) {
          float l = luma(col);
          vec2 p = floor(uv * (140.0 + p_scale*900.0));
          float b = hash(mod(p, 4.0));
          float t = l + (b - 0.5) * (0.18 + p_noise*0.25);
          float q = step(p_threshold, t);
          col = vec3(q);
        }

        // RECOLOR (palette)
        if (fx_recolor > 0.5) {
          float l = luma(col);
          int pid = (p_palette < 0.33) ? 0 : ((p_palette < 0.66) ? 1 : 2);
          vec3 pal = palette(l, pid);
          col = mix(col, pal, clamp(0.25 + p_intensity*0.9, 0.0, 1.0));
        }

        // CRT (scanlines + vignette + micro rgb split)
        if (fx_crt > 0.5) {
          float scan = sin(uv.y * (220.0 + p_scale*1200.0)) * 0.5 + 0.5;
          float s = mix(1.0, scan, clamp(p_scan,0.0,1.0));
          col *= (0.78 + 0.22*s);

          float vig = smoothstep(0.92, 0.20, distance(uv, vec2(0.5)));
          col *= mix(0.85, 1.0, vig);

          float a = 1.0 / uRes.x;
          float amt = 0.5 * p_intensity * 0.002;
          float rr = sampleSrc(uv + vec2(a,0.0)*amt).r;
          float gg = sampleSrc(uv).g;
          float bb = sampleSrc(uv - vec2(a,0.0)*amt).b;
          col = mix(col, vec3(rr,gg,bb), 0.35);
        }

        // ASCII (pixelate + blocks)
        if (fx_ascii > 0.5) {
          float px = max(2.0, floor(2.0 + p_pixel * 56.0));
          vec2 cell = floor(vUv * uRes / px) * px;
          vec2 uv2 = (cell + px*0.5) / uRes;
          vec3 c2 = sampleSrc(uv2).rgb;
          float l = luma(c2);
          float lv = floor(l*4.0)/3.0;
          col = mix(col, vec3(lv), clamp(0.25 + p_intensity*0.9,0.0,1.0));
          float bar = step(0.86, fract((vUv.x*uRes.x)/px));
          col = mix(col, vec3(0.0), bar*0.22*p_intensity);
        }

        // ----------------------
        // ADVANCED stack
        // 1) Feedback Trails / Echo (ping-pong)
        // NOTE: this is applied on the output itself via uPrev (previous frame output)
        vec3 outCol = col;

        if(fx_feedback > 0.5){
          // smear using flow field + noise
          vec2 smear = vec2(0.0);
          if(fx_curl > 0.5 || fx_advect > 0.5){
            smear += flow * fb_smear * 0.08;
          }
          // extra micro-smear
          float nn = noise(uv*(3.0 + p_scale*6.0) + uTime*0.2);
          smear += (vec2(nn, 1.0-nn) - 0.5) * fb_smear * 0.010;

          vec3 prev = texture2D(uPrev, uv - smear).rgb;
          outCol = prev * fb_decay;
          outCol = mix(outCol, col, fb_mix);
        }

        // Analog double exposure + motion smear (uses previous frame)
        if(fx_analog > 0.5){
          vec2 mo = vec2(motion_x, motion_y) * 0.012;
          vec3 p0 = texture2D(uPrev, uv + mo).rgb;
          vec3 p1 = texture2D(uPrev, uv - mo).rgb;
          vec3 smear = mix(p0, p1, 0.5);
          float amt = clamp(double_amount, 0.0, 1.0);
          outCol = mix(outCol, smear, amt);
        }

        // 4) Halftone editorial + temporal dither
        if(fx_halftone > 0.5){
          vec2 g = vUv * (uRes / max(1.0, ht_size));
          vec2 cell = floor(g);
          vec2 f = fract(g) - 0.5;
          float l = luma(outCol);
          float r = mix(0.50, 0.10, l);
          float d = length(f);
          float dotMask = smoothstep(r, r-0.06, d);
          float dn = noise(cell + uTime*0.85);
          float dith = (dn-0.5) * ht_temporal * 0.10;
          vec3 ht = mix(outCol, outCol*0.60 + vec3(dotMask + dith)*0.35, ht_amount);
          outCol = ht;
        }

        // 5) (moved to FINAL pass) Film / CA / Bloom are applied after sim.

        // 8) Portal overlay (cheap glow portal)
        if(fx_portal > 0.5){
          vec3 pcol = portalGlow(vUv, uMouse, uTime, portal_scale);
          outCol = mix(outCol, outCol + pcol, portal_int);
        }

        // 9) Refraction fake (liquid glass) + blur
        if(fx_refract > 0.5){
          vec2 p = (vUv*2.0-1.0);
          p.x *= uRes.x/uRes.y;
          float n1 = noise(p*2.4 + uTime*0.25);
          float n2 = noise(p*2.4 + vec2(12.3, 4.7) - uTime*0.22);
          vec2 nrm = vec2(n1-n2, n2-n1);
          vec2 off = nrm * (refr_strength*0.02);
          vec3 refr = sampleSrc(uv + off).rgb;
          if(refr_blur > 0.001){
            vec3 blur = blur9Src(uv + off, mix(0.8, 3.0, refr_blur));
            refr = mix(refr, blur, clamp(refr_blur,0.0,1.0));
          }
          outCol = mix(outCol, refr, 0.75);
        }

        // 10) Glitch temporal elegante (post tweak)
        if(fx_glitch > 0.5){
          float t = floor(uTime * (2.0 + glitch_rate*12.0));
          float g = hash(vec2(t, floor(vUv.y*40.0)));
          float on = step(0.88, g);
          vec2 shift = vec2((g-0.5)*glitch_amt*0.03, 0.0) * on;
          vec3 gcol = sampleSrc(uv + shift).rgb;
          outCol = mix(outCol, gcol, 0.25*on);
        }

  // Output in (mostly) linear space; final grading/tonemap/dither happens later.
  outCol = max(outCol, vec3(0.0));
  gl_FragColor = vec4(outCol, 1.0);
}
    `;

    // --- BLIT fragment (draw ping texture to screen) ---
    const FS_BLIT = `
      precision highp float;
      varying vec2 vUv;
      uniform sampler2D uTex;
      void main(){
        gl_FragColor = texture2D(uTex, vUv);
      }
    `;



    // --- Bloom extract (threshold + knee) ---
    const FS_BLOOM_EXTRACT = `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uTex;
  uniform vec2 uRes;
  uniform float uThr;
  uniform float uKnee;

  float luma(vec3 c){ return dot(c, vec3(0.2126,0.7152,0.0722)); }

  void main(){
    vec3 c = texture2D(uTex, vUv).rgb;
    float lum = luma(c);
    // soft threshold (knee)
    float t0 = uThr - uKnee;
    float t1 = uThr + uKnee;
    float w = smoothstep(t0, t1, lum);
    // keep some energy but avoid pure clipping
    vec3 outC = c * w;
    gl_FragColor = vec4(outC, 1.0);
  }
`;

    // --- Downsample 2x (box) ---
    const FS_DOWNSAMPLE_2X = `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uTex;
  uniform vec2 uResSrc;
  void main(){
    vec2 px = 1.0 / uResSrc;
    // 2x2 box around current uv in source space
    vec3 c = vec3(0.0);
    c += texture2D(uTex, vUv + px*vec2(-0.5,-0.5)).rgb;
    c += texture2D(uTex, vUv + px*vec2( 0.5,-0.5)).rgb;
    c += texture2D(uTex, vUv + px*vec2(-0.5, 0.5)).rgb;
    c += texture2D(uTex, vUv + px*vec2( 0.5, 0.5)).rgb;
    c *= 0.25;
    gl_FragColor = vec4(c, 1.0);
  }
`;

    // --- Kawase blur (2 iterations per mip; smoother, fewer halos) ---
    const FS_KAWASE = `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uTex;
  uniform vec2 uRes;
  uniform float uOffset;

  vec3 kawase(vec2 uv, float off){
    vec2 px = 1.0 / uRes;
    vec2 o = px * off;
    // 4 corner taps + center. Good quality / cost.
    vec3 c = texture2D(uTex, uv).rgb * 0.36;
    c += texture2D(uTex, uv + vec2( o.x,  o.y)).rgb * 0.16;
    c += texture2D(uTex, uv + vec2(-o.x,  o.y)).rgb * 0.16;
    c += texture2D(uTex, uv + vec2( o.x, -o.y)).rgb * 0.16;
    c += texture2D(uTex, uv + vec2(-o.x, -o.y)).rgb * 0.16;
    return c;
  }

  void main(){
    gl_FragColor = vec4(kawase(vUv, uOffset), 1.0);
  }
`;

    // --- FINAL (grade + filmic tonemap + dither/grain + lens) ---
    const FS_FINAL = `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uSim;
  uniform sampler2D uBloom0;
  uniform sampler2D uBloom1;
  uniform sampler2D uBloom2;
  uniform sampler2D uBloom3;
  uniform sampler2D uBloom4;

  uniform vec2 uRes;
  uniform float uTime;
  uniform float uFrame;
  uniform vec2 uMouse;

  // toggles (0/1)
  uniform float fx_ca;
  uniform float fx_film;
  uniform float fx_bloom;
  uniform float fx_fog;
  uniform float fx_lut;
  uniform float fx_dof;
  uniform float fx_disp;
  uniform float fx_analog;
  // view
  uniform float view_editorial;
  // advanced glass toggles
  uniform float fx_gw;
  uniform float fx_gf;
  uniform float fx_gp;
  uniform float fx_gl;
  uniform float fx_gm;
  // pins
  uniform int uPinCount;
  uniform vec2 uPins[32];

  // glass params
  uniform float gw_amount; uniform float gw_size; uniform float gw_density; uniform float gw_refract; uniform float gw_blur;
  uniform float gf_amount; uniform float gf_scale; uniform float gf_blur; uniform float gf_edge;
  uniform float gp_amount; uniform float gp_scale; uniform float gp_depth; uniform float gp_rot;
  uniform float lens_amount; uniform float lens_power; uniform float lens_thick; uniform float lens_disp;
  uniform float gm_amount; uniform float gm_flow; uniform float gm_chaos; uniform float gm_blur;

  // params
  uniform float p_intensity;
  uniform float grade_lift;
  uniform float grade_gamma;
  uniform float grade_gain;

  uniform float film_grain;
  uniform float film_vignette;

  uniform float ca_amount;
  uniform float soft_amount;

  uniform float bloom_int;
  uniform float bloom_rad;

  uniform float fog_amount;
  uniform float fog_depth;
  uniform float fog_tint;

  uniform float lut_amount;
  uniform float lut_style;

  uniform float solar_amount;
  uniform float solar_threshold;
  uniform float solar_soft;
  uniform float analog_amount;
  uniform float dust_amount;

  uniform float dof_amount;
  uniform float dof_radius;

  uniform float disp_amount;

  float luma(vec3 c){ return dot(c, vec3(0.2126,0.7152,0.0722)); }

  // Interleaved Gradient Noise (good enough dither; temporalized by uFrame)
  float ign(vec2 p){
    // https://www.shadertoy.com/view/WsfBDf (concept)
    return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)) + uFrame*0.00013));
  }

  // ACES-like tonemap (fitted)
  vec3 tonemapACES(vec3 x){
    x = max(x, vec3(0.0));
    const float a = 2.51;
    const float b = 0.03;
    const float c = 2.43;
    const float d = 0.59;
    const float e = 0.14;
    return clamp((x*(a*x+b))/(x*(c*x+d)+e), 0.0, 1.0);
  }

  vec3 sampleSim(vec2 uv){ return texture2D(uSim, uv).rgb; }

  
  // ---- color helpers (approx) ----
  vec3 srgb2lin(vec3 c){ return pow(max(c,0.0), vec3(2.2)); }
  vec3 lin2srgb(vec3 c){ return pow(max(c,0.0), vec3(1.0/2.2)); }

  // ---- pin influence field (mouse + pins) ----
  float pinField(vec2 uv){
    float w = 0.0;
    // mouse as soft pin
    float dm = length(uv - uMouse);
    w += exp(-dm*dm*32.0);
    for(int i=0;i<32;i++){
      if(i>=uPinCount) break;
      vec2 p = uPins[i];
      float d = length(uv - p);
      w += exp(-d*d*64.0);
    }
    return clamp(w, 0.0, 3.0);
  }

  // small 2D hash
  float hash21(vec2 p){
    p = fract(p*vec2(123.34, 456.21));
    p += dot(p, p+45.32);
    return fract(p.x*p.y);
  }

  // voronoi cell distance + id
  vec2 voronoi(vec2 x){
    vec2 n = floor(x);
    vec2 f = fract(x);
    float md = 8.0;
    float id = 0.0;
    for(int j=-1;j<=1;j++){
      for(int i=-1;i<=1;i++){
        vec2 g = vec2(float(i), float(j));
        vec2 o = vec2(hash21(n+g), hash21(n+g+17.13));
        vec2 r = g + o - f;
        float d = dot(r,r);
        if(d<md){ md=d; id = hash21(n+g+91.7); }
      }
    }
    return vec2(sqrt(md), id);
  }

  vec3 blurSim(vec2 uv, vec2 dir, float radPx){
    // 9-tap gaussian-ish along dir, radPx in pixels
    vec2 px = 1.0 / uRes;
    vec2 d = dir * radPx * px;
    vec3 c = vec3(0.0);
    c += sampleSim(uv - 4.0*d) * 0.06;
    c += sampleSim(uv - 2.0*d) * 0.09;
    c += sampleSim(uv - 1.0*d) * 0.12;
    c += sampleSim(uv)         * 0.46;
    c += sampleSim(uv + 1.0*d) * 0.12;
    c += sampleSim(uv + 2.0*d) * 0.09;
    c += sampleSim(uv + 4.0*d) * 0.06;
    return c;
  }

  vec3 blurSimRadial(vec2 uv, float radPx){
    vec2 px = 1.0 / uRes;
    float a = 6.2831853 * hash21(uv + uTime);
    vec2 d0 = vec2(cos(a), sin(a));
    vec3 c = vec3(0.0);
    c += blurSim(uv, d0, radPx);
    c += blurSim(uv, vec2(-d0.y, d0.x), radPx);
    c *= 0.5;
    return c;
  }
void main(){
    vec2 px = 1.0 / uRes;
    
    vec2 uv = vUv;
    vec3 col = sampleSim(uv);

    // ---- ADVANCED GLASS (strong ranges; designed to go from subtle -> destructive) ----
    float pin = pinField(uv);

    // Wet droplets / condensation
    if (fx_gw > 0.5) {
      float scale = mix(6.0, 42.0, gw_density);
      vec2 v = voronoi(uv * scale);
      float d = v.x;
      float r = mix(0.02, 0.22, gw_size);
      float drop = smoothstep(r, 0.0, d);
      // edge ring for droplets
      float ring = smoothstep(r*0.55, r*0.25, abs(d - r*0.55));
      float h = drop * (0.65 + 0.35 * ring);
      // normal from height
      vec2 px = 1.0 / uRes;
      float hx = smoothstep(r, 0.0, voronoi((uv+vec2(px.x,0.0))*scale).x);
      float hy = smoothstep(r, 0.0, voronoi((uv+vec2(0.0,px.y))*scale).x);
      vec2 grad = vec2(hx - drop, hy - drop);
      vec2 n = normalize(grad * 3.0 + 1e-5);
      float amp = gw_amount * (0.55 + 0.45*pin);
      vec2 refr = n * (0.010 + 0.035*gw_refract) * amp;
      vec2 u2 = uv + refr;
      vec3 behind = blurSimRadial(u2, mix(2.0, 40.0, gw_blur) * amp);
      // spec-ish highlight
      float spec = pow(clamp(1.0 - d/(r+1e-4), 0.0, 1.0), 6.0) * (0.35 + 0.65*ring);
      col = mix(col, behind, clamp(0.35 + 0.75*drop, 0.0, 1.0));
      col += spec * 0.35 * amp;
      uv = u2;
    }

    // Frosted diffusion
    if (fx_gf > 0.5) {
      float amp = gf_amount * (0.55 + 0.45*pin);
      float rad = mix(1.0, 55.0, gf_blur) * amp;
      // edge preserve by mixing original
      vec3 b = blurSimRadial(uv, rad);
      float l0 = dot(col, vec3(0.299,0.587,0.114));
      // finite-diff edge estimate (avoids dFdx/dFdy requirement in WebGL1)
      float lx = dot(sampleSim(uv + vec2(px.x, 0.0)), vec3(0.299,0.587,0.114));
      float ly = dot(sampleSim(uv + vec2(0.0, px.y)), vec3(0.299,0.587,0.114));
      float le = smoothstep(0.05, 0.20, abs(lx - l0) + abs(ly - l0));
      float keep = mix(0.10, 0.75, gf_edge) * le;
      col = mix(b, col, keep);
    }

    // Patterned / pressed glass
    if (fx_gp > 0.5) {
      float amp = gp_amount * (0.55 + 0.45*pin);
      float s = mix(4.0, 48.0, gp_scale);
      float rot = gp_rot;
      mat2 R = mat2(cos(rot), -sin(rot), sin(rot), cos(rot));
      vec2 tuv = R*(uv-0.5)+0.5;
      vec2 g = fract(tuv*s)-0.5;
      float tile = (cos(g.x*6.283)+cos(g.y*6.283))*0.5;
      float h = tile * gp_depth;
      // finite-diff gradient (avoids dFdx/dFdy requirement)
      vec2 uvx = uv + vec2(px.x, 0.0);
      vec2 uvy = uv + vec2(0.0, px.y);
      vec2 tuvx = R*(uvx-0.5)+0.5;
      vec2 tuvy = R*(uvy-0.5)+0.5;
      vec2 gx = fract(tuvx*s)-0.5;
      vec2 gy = fract(tuvy*s)-0.5;
      float tilex = (cos(gx.x*6.283)+cos(gx.y*6.283))*0.5;
      float tiley = (cos(gy.x*6.283)+cos(gy.y*6.283))*0.5;
      float hx = tilex * gp_depth;
      float hy = tiley * gp_depth;
      vec2 grad = vec2(hx - h, hy - h);
      vec2 n = normalize(grad*8.0 + 1e-5);
      vec2 u2 = uv + n * (0.005 + 0.030*gp_depth) * amp;
      col = mix(col, blurSimRadial(u2, mix(0.0, 28.0, gp_depth)*amp), 0.55*amp);
      uv = u2;
    }

    // Thick lens (strong refraction + dispersion)
    if (fx_gl > 0.5) {
      float amp = lens_amount;
      // lens center = mouse + pins
      vec2 c = uMouse;
      if(uPinCount>0){ c = uPins[0]; }
      float r = length(uv - c);
      float thick = exp(-r*r*mix(6.0, 48.0, lens_thick));
      float power = mix(0.0, 2.8, lens_power) * amp;
      vec2 dir = normalize(uv - c + 1e-5);
      vec2 u2 = uv + dir * power * thick * 0.015;
      // dispersion: different offsets per channel
      float da = mix(0.0, 2.4, lens_disp) * thick * amp;
      vec2 dpx = dir * da * 0.004;
      vec3 cc;
      cc.r = sampleSim(u2 + dpx).r;
      cc.g = sampleSim(u2).g;
      cc.b = sampleSim(u2 - dpx).b;
      // blur behind lens
      vec3 b = blurSimRadial(u2, mix(0.0, 42.0, lens_thick) * thick * amp);
      col = mix(cc, b, 0.55);
      uv = u2;
    }

    // Organic melt / ether
    if (fx_gm > 0.5) {
      float amp = gm_amount * (0.55 + 0.45*pin);
      float flow = mix(0.0, 3.2, gm_flow);
      float ch = mix(0.0, 3.0, gm_chaos);
      vec2 p = (uv-0.5);
      float t = uTime * (0.15 + 0.85*flow);
      // curl-ish field
      vec2 f = vec2(
        sin(p.y*8.0*ch + t) + sin(p.y*3.0 + t*1.7),
        cos(p.x*7.0*ch - t) + cos(p.x*2.0 - t*1.3)
      );
      f *= 0.0045 * (0.5 + amp*2.5);
      vec2 u2 = uv + f;
      vec3 b = blurSimRadial(u2, mix(0.0, 55.0, gm_blur) * amp);
      col = mix(col, b, 0.65*amp);
      uv = u2;
    }


    // ---- Lens: edge/highlight aware CA + subtle softness
    if(fx_ca > 0.5){
      // edge proxy (cheap gradient)
      float l0 = luma(sampleSim(vUv));
      float lx = luma(sampleSim(vUv + vec2(px.x, 0.0)));
      float ly = luma(sampleSim(vUv + vec2(0.0, px.y)));
      float edge = clamp(abs(lx-l0) + abs(ly-l0), 0.0, 1.0);

      // highlight proxy
      float hi = smoothstep(0.55, 0.95, l0);

      float m = clamp(edge*1.25 + hi*0.75, 0.0, 1.0);

      vec2 d = (vUv - 0.5);
      float r = length(d);
      vec2 off = normalize(d + 1e-5) * (ca_amount * 0.0025) * (0.35 + r) * m;

      float rr = sampleSim(vUv + off).r;
      float gg = sampleSim(vUv).g;
      float bb = sampleSim(vUv - off).b;
      vec3 caCol = vec3(rr, gg, bb);

      // mix amount is controlled by mask; avoids global RGB split
      col = mix(col, caCol, 0.55*m);

      // softness = highlight scatter, not global blur
      if(soft_amount > 0.001){
        float sr = mix(0.6, 2.4, soft_amount) * (0.35 + 0.65*hi);
        vec3 soft = vec3(0.0);
        soft += sampleSim(vUv) * 0.36;
        soft += sampleSim(vUv + px*vec2( sr, 0.0)) * 0.16;
        soft += sampleSim(vUv + px*vec2(-sr, 0.0)) * 0.16;
        soft += sampleSim(vUv + px*vec2(0.0, sr)) * 0.16;
        soft += sampleSim(vUv + px*vec2(0.0,-sr)) * 0.16;
        col = mix(col, soft, clamp(soft_amount,0.0,1.0) * 0.30 * (0.25 + 0.75*hi));
      }
    }

    // ---- Bloom pro (multi-mip composite + clamp)
    if(fx_bloom > 0.5){
      // weights tuned for editorial rolloff
      vec3 b = vec3(0.0);
      b += texture2D(uBloom0, vUv).rgb * 0.55;
      b += texture2D(uBloom1, vUv).rgb * 0.35;
      b += texture2D(uBloom2, vUv).rgb * 0.22;
      b += texture2D(uBloom3, vUv).rgb * 0.14;
      b += texture2D(uBloom4, vUv).rgb * 0.10;

      // clamp to avoid overglow
      b = min(b, vec3(1.35));
      col += b * bloom_int;
    }


    // ---- Atmosphere: stylized fog + depth grading (screen-space, fake but effective)
// ---- Atmosphere: stylized fog + depth grading (screen-space, fake but effective)
// Goal: add "air" + depth separation without real depth buffer.
// Method: pseudo-depth from (distance-to-focus + low-contrast luminance) -> fog mask.
if(fx_fog > 0.5 && fog_amount > 0.0005){
  // focus distance (mouse) drives "near" vs "far"
  vec2 d = vUv - uMouse;
  d.x *= uRes.x/uRes.y;
  float distF = clamp(length(d), 0.0, 1.5);

  // pseudo-depth proxy: low luminance + far from focus = far
  float lum0 = luma(col);
  float farFromFocus = smoothstep(0.10, 1.10, distF);
  float lowContrast = smoothstep(0.10, 0.55, 1.0 - abs(lum0 - 0.45)); // mids -> feel farther
  float z = clamp((1.0 - lum0) * 0.65 + farFromFocus * 0.60 + lowContrast * 0.18, 0.0, 1.0);

  // depth control: fog_depth defines where fog starts (0 near .. 1 far)
  float fogMask = smoothstep(clamp(fog_depth,0.0,1.0), 1.0, z);

  // tint: cool ↔ warm, but keep it subtle (premium)
  vec3 fogCool = vec3(0.04, 0.07, 0.12);
  vec3 fogWarm = vec3(0.14, 0.09, 0.06);
  vec3 fogCol  = mix(fogCool, fogWarm, clamp(fog_tint,0.0,1.0));

  // fog blend
  float amt = clamp(fog_amount,0.0,1.0);
  col = mix(col, fogCol, amt * fogMask);

  // depth grading: slight desat + lift in far regions (editorial air)
  float dg = (amt * 0.65) * fogMask;
  float lumC = luma(col);
  col = mix(vec3(lumC), col, 1.0 - dg*0.22); // desat far
  col += dg * 0.03; // tiny lift to avoid crushed far blacks
}

    // ---- Dispersion: prism-like RGB split for highlights / glass (distinct from CA)
// ---- Dispersion: prism-like RGB split for highlights / glass (distinct from CA)
// Goal: "liquid glass" spectral feel (NOT global RGB split).
// Method: stable gradient-derived direction + highlight mask + wavelength spread.
if(fx_disp > 0.5 && disp_amount > 0.001){
  float lumS = luma(col);

  // highlight mask + edge mask so it only appears where it feels optical
  float hi = smoothstep(0.40, 0.92, lumS);
  float edge = 0.0;
  {
    float l0 = lumS;
    float lx = luma(sampleSim(vUv + vec2(px.x, 0.0)));
    float ly = luma(sampleSim(vUv + vec2(0.0, px.y)));
    edge = clamp(abs(lx-l0) + abs(ly-l0), 0.0, 1.0);
  }
  float m = clamp(hi*0.85 + edge*0.65, 0.0, 1.0);

  // stable "normal" proxy from sim gradient
  vec3 s0 = sampleSim(vUv);
  vec3 sx = sampleSim(vUv + vec2(px.x, 0.0));
  vec3 sy = sampleSim(vUv + vec2(0.0, px.y));
  vec2 g = vec2(luma(sx) - luma(s0), luma(sy) - luma(s0));
  vec2 n = normalize(g + 1e-6);

  // amplitude: perceptual + distance to center to feel lens-like
  float center = length(vUv - 0.5);
  float amp = disp_amount * 0.0032 * (0.25 + 0.75*m) * (0.55 + center);

  // wavelength spread (R strongest, B opposite)
  vec2 oR =  n * amp * 1.55;
  vec2 oG =  n * amp * 0.85;
  vec2 oB = -n * amp * 1.10;

  float rr = sampleSim(vUv + oR).r;
  float gg = sampleSim(vUv + oG).g;
  float bb = sampleSim(vUv + oB).b;
  vec3 prism = vec3(rr, gg, bb);

  // preserve overall luminance to avoid "recoloring" the whole image
  float lumP = luma(prism) + 1e-5;
  prism *= (lumS + 1e-5) / lumP;

  // mix strength: mostly in highlights/edges
  col = mix(col, prism, 0.70 * m);
}

    // ---- DOF subtle: focus around mouse (cheap bokeh-ish blur)
// ---- DOF subtle: focus around mouse (ring blur, stable taps)
// Goal: lens focus separation without killing readability.
// Method: ring blur taps rotated by frame; blur grows outside focus radius.
if(fx_dof > 0.5 && dof_amount > 0.001){
  vec2 d = vUv - uMouse;
  d.x *= uRes.x/uRes.y;
  float r = length(d);

  float blur = smoothstep(dof_radius, dof_radius + 0.55, r) * dof_amount;
  if(blur > 0.0005){
    float baseRad = mix(0.85, 4.25, blur); // in pixels
    vec2 p = px * baseRad;

    // rotate sampling pattern to avoid banding / fixed-direction artifacts
    float a0 = uTime*0.35 + uFrame*0.013;
    float ca = cos(a0), sa = sin(a0);

    // 8-tap ring + center (balanced cost/quality)
    vec3 acc = sampleSim(vUv) * 0.22;
    float w = 0.22;

    for(int i=0;i<8;i++){
      float ang = (float(i) / 8.0) * 6.2831853;
      vec2 dir = vec2(cos(ang), sin(ang));
      // rotate dir
      dir = vec2(dir.x*ca - dir.y*sa, dir.x*sa + dir.y*ca);
      float wi = 0.0975;
      acc += sampleSim(vUv + p*dir) * wi;
      w += wi;
    }

    vec3 b = acc / w;
    col = mix(col, b, clamp(blur,0.0,1.0));
  }
}

    // ---- Gradient map / LUT-like grade (post-bloom, pre-tonemap)
// ---- Gradient map / LUT-like grade (3-stop curve, luma-preserving)
// Goal: editorial grading identity (not a recolor filter).
// Method: map luminance through 3-stop palette, preserve luminance, then blend.
if(fx_lut > 0.5 && lut_amount > 0.001){
  float t = clamp(luma(col), 0.0, 1.0);

  // contrast curve inside the lut for stronger identity (still controlled by amount)
  float tc = smoothstep(0.0, 1.0, pow(t, 1.10));

  // palettes (shadows/mids/highs)
  vec3 sh0 = vec3(0.05,0.06,0.08), mid0 = vec3(0.42,0.44,0.50), hi0 = vec3(0.95,0.96,0.98); // clean cool
  vec3 sh1 = vec3(0.07,0.05,0.05), mid1 = vec3(0.52,0.45,0.38), hi1 = vec3(0.98,0.90,0.78); // warm paper
  vec3 sh2 = vec3(0.04,0.06,0.10), mid2 = vec3(0.32,0.50,0.70), hi2 = vec3(0.72,0.86,0.99); // ether

  float s = clamp(lut_style,0.0,1.0);
  // blend palettes 0->1 then to 2
  vec3 sh = mix(sh0, sh1, smoothstep(0.0, 0.55, s));
  vec3 mi = mix(mid0, mid1, smoothstep(0.0, 0.55, s));
  vec3 hi = mix(hi0, hi1, smoothstep(0.0, 0.55, s));
  sh = mix(sh, sh2, smoothstep(0.60, 1.0, s));
  mi = mix(mi, mid2, smoothstep(0.60, 1.0, s));
  hi = mix(hi, hi2, smoothstep(0.60, 1.0, s));

  // 3-stop interpolation
  vec3 mapped = mix(sh, mi, smoothstep(0.0, 0.55, tc));
  mapped = mix(mapped, hi, smoothstep(0.45, 1.0, tc));

  // preserve luminance to keep image "real"
  float lumO = luma(col);
  float lumM = luma(mapped) + 1e-5;
  mapped *= (lumO + 1e-5) / lumM;

  // apply mostly to chroma: avoid flattening
  vec3 outCol = mix(col, mapped, clamp(lut_amount,0.0,1.0));
  col = outCol;
}

    // ---- Analog solarized pack (fixed palette, partial negative)
    if(fx_analog > 0.5){
      float lumA = clamp(luma(col), 0.0, 1.0);
      float s = smoothstep(solar_threshold - solar_soft, solar_threshold + solar_soft, lumA);
      vec3 inv = vec3(1.0) - col;
      vec3 sol = mix(col, inv, s);
      col = mix(col, sol, clamp(solar_amount, 0.0, 1.0));

      float t = clamp(luma(col), 0.0, 1.0);
      vec3 sh = vec3(0.03, 0.08, 0.10);
      vec3 mid = vec3(0.18, 0.40, 0.36);
      vec3 hi = vec3(0.95, 0.42, 0.14);
      vec3 mapped = mix(sh, mid, smoothstep(0.0, 0.55, t));
      mapped = mix(mapped, hi, smoothstep(0.45, 1.0, t));
      float lumO = luma(col);
      float lumM = luma(mapped) + 1e-5;
      mapped *= (lumO + 1e-5) / lumM;
      col = mix(col, mapped, clamp(analog_amount, 0.0, 1.0));
    }

    // ---- Grade + filmic
    // Exposure linked to master intensity (keeps UI minimal)
    float exposure = mix(0.92, 1.22, clamp(p_intensity,0.0,1.0));
    col *= exposure;

    // soft saturation rolloff (editorial)
    float lum = luma(col);
    vec3 satCol = mix(vec3(lum), col, mix(0.92, 1.03, clamp(p_intensity,0.0,1.0)));
    col = satCol;

    // curves (lift/gamma/gain) — editorial control in linear before tonemap
    // lift: shifts shadows, gain: pushes highlights, gamma: midtone contrast
    float lift = grade_lift;
    float gam = max(0.35, grade_gamma);
    float gain = max(0.0, grade_gain);
    col = max(col + vec3(lift), vec3(0.0));
    col = pow(col, vec3(1.0 / gam));
    col *= gain;

    // tonemap
    col = tonemapACES(col);

    // ---- Film pack: vignette + grain + temporal dither (anti banding)
    if(fx_film > 0.5){
      // vignette
      vec2 d = vUv - 0.5;
      float v = smoothstep(0.88, 0.18, dot(d,d));
      col *= mix(1.0 - film_vignette, 1.0, v);

      // grain (luma weighted: more in mids)
      float g = ign(vUv * uRes + vec2(uTime*17.0, uTime*11.0));
      g = g - 0.5;
      float mid = smoothstep(0.05, 0.45, lum) * (1.0 - smoothstep(0.55, 0.98, lum));
      col += g * film_grain * (0.18 + 0.82*mid);

      // temporal dither for banding (very subtle; post-tonemap)
      float dth = ign(vUv*uRes*0.75 + uFrame*0.37) - 0.5;
      col += dth * (0.75/255.0);
    } else {
      // still apply ultra-low dither to fight banding even without film
      float dth = ign(vUv*uRes*0.75 + uFrame*0.37) - 0.5;
      col += dth * (0.45/255.0);
    }

    if(fx_analog > 0.5 && dust_amount > 0.001){
      float d1 = step(1.0 - dust_amount * 0.030, ign(vUv * uRes * 0.8 + vec2(uTime * 2.1, uFrame * 0.9)));
      float d2 = step(1.0 - dust_amount * 0.022, ign(vUv * uRes * 1.3 + vec2(uTime * 1.3, uFrame * 1.7)));
      col = mix(col, col + vec3(0.12, 0.10, 0.08), d1);
      col = mix(col, col * 0.60, d2);
    }

    // gamma-ish to sRGB (approx; browser canvas is sRGB)
    col = pow(clamp(col,0.0,1.0), vec3(1.0/2.2));
    gl_FragColor = vec4(col, 1.0);
  }
`;

    // --- TAA (accumulation + clamp) ---
    const FS_TAA = `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uCur;
  uniform sampler2D uPrev;
  uniform vec2 uRes;
  uniform float taa_amount;

  float luma(vec3 c){ return dot(c, vec3(0.2126,0.7152,0.0722)); }

  // Accumulate in (approx) linear space to prevent darkening.
  vec3 srgbToLin(vec3 c){ return pow(max(c, vec3(0.0)), vec3(2.2)); }
  vec3 linToSrgb(vec3 c){ return pow(clamp(c, 0.0, 1.0), vec3(1.0/2.2)); }

  void main(){
    vec3 curS = texture2D(uCur, vUv).rgb;
    vec3 prevS = texture2D(uPrev, vUv).rgb;

    vec3 cur = srgbToLin(curS);
    vec3 prev = srgbToLin(prevS);

    // Clamp neighborhood to avoid ghosting (cheap)
    vec2 px = 1.0/uRes;
    vec3 n1 = srgbToLin(texture2D(uCur, vUv + vec2(px.x,0.0)).rgb);
    vec3 n2 = srgbToLin(texture2D(uCur, vUv + vec2(-px.x,0.0)).rgb);
    vec3 n3 = srgbToLin(texture2D(uCur, vUv + vec2(0.0,px.y)).rgb);
    vec3 n4 = srgbToLin(texture2D(uCur, vUv + vec2(0.0,-px.y)).rgb);
    vec3 mn = min(cur, min(min(n1,n2), min(n3,n4)));
    vec3 mx = max(cur, max(max(n1,n2), max(n3,n4)));
    prev = clamp(prev, mn, mx);

    float a = clamp(taa_amount, 0.0, 0.95);
    vec3 outc = mix(cur, prev, a);
    // Output as sRGB after blending in linear space.
    gl_FragColor = vec4(linToSrgb(outc), 1.0);
  }
`;

    // --- PRESENT (just blit) ---
    const FS_PRESENT = `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uTex;
  void main(){
    gl_FragColor = vec4(texture2D(uTex, vUv).rgb, 1.0);
  }
`;
    // --- compile helpers ---
    function compile(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(sh));
        throw new Error("Shader compile error");
      }
      return sh;
    }
    function link(vs, fs) {
      const pr = gl.createProgram();
      gl.attachShader(pr, vs);
      gl.attachShader(pr, fs);
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) {
        console.error(gl.getProgramInfoLog(pr));
        throw new Error("Program link error");
      }
      return pr;
    }

    const vs = compile(gl.VERTEX_SHADER, VS);
    const progFX = link(vs, compile(gl.FRAGMENT_SHADER, FS_FX));
    const progBlit = link(vs, compile(gl.FRAGMENT_SHADER, FS_BLIT));

    // post/bloom pipeline programs (multi-pass, pro look)
    const progBloomExtract = link(vs, compile(gl.FRAGMENT_SHADER, FS_BLOOM_EXTRACT));
    const progDown2x = link(vs, compile(gl.FRAGMENT_SHADER, FS_DOWNSAMPLE_2X));
    const progKawase = link(vs, compile(gl.FRAGMENT_SHADER, FS_KAWASE));
    const progFinal = link(vs, compile(gl.FRAGMENT_SHADER, FS_FINAL));
    const progTAA = link(vs, compile(gl.FRAGMENT_SHADER, FS_TAA));
    const progPresent = link(vs, compile(gl.FRAGMENT_SHADER, FS_PRESENT));

    // --- quad ---
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -1, -1, 1, -1, -1, 1,
      -1, 1, 1, -1, 1, 1,
    ]), gl.STATIC_DRAW);

    function bindQuad(prog) {
      gl.useProgram(prog);
      const aPos = gl.getAttribLocation(prog, "aPos");
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    }

    // --- uniforms locations ---
    const U = (prog, name) => gl.getUniformLocation(prog, name);

    // FX uniforms
    const uTexFX = U(progFX, "uTex");
    const uPrevFX = U(progFX, "uPrev");
    const uResFX = U(progFX, "uRes");
    const uTimeFX = U(progFX, "uTime");
    const uMouseFX = U(progFX, "uMouse");
    const uImgAspectFX = U(progFX, "uImgAspect");
    const uViewAspectFX = U(progFX, "uViewAspect");

    const uTexBlit = U(progBlit, "uTex");


    // Bloom uniforms
    const uBloomSrc = U(progBloomExtract, "uTex");
    const uBloomRes = U(progBloomExtract, "uRes");
    const uBloomThr = U(progBloomExtract, "uThr");
    const uBloomKnee = U(progBloomExtract, "uKnee");

    const uDownSrc = U(progDown2x, "uTex");
    const uDownResSrc = U(progDown2x, "uResSrc");

    const uBlurSrc = U(progKawase, "uTex");
    const uBlurRes = U(progKawase, "uRes");
    const uBlurOffset = U(progKawase, "uOffset");

    // Final uniforms
    const uFinalSim = U(progFinal, "uSim");
    const uFinalB0 = U(progFinal, "uBloom0");
    const uFinalB1 = U(progFinal, "uBloom1");
    const uFinalB2 = U(progFinal, "uBloom2");
    const uFinalB3 = U(progFinal, "uBloom3");
    const uFinalB4 = U(progFinal, "uBloom4");
    const uFinalRes = U(progFinal, "uRes");
    const uFinalTime = U(progFinal, "uTime");
    const uFinalFrame = U(progFinal, "uFrame");


    // helpers
    function set1f(prog, name, v) { gl.uniform1f(U(prog, name), v); }

    // --- state ---
    const defaults = {
      toggles: {
        // base
        stippling: 0, dots: 0, patterns: 0, edge: 0, distort: 0, displace: 0, dither: 0, recolor: 0, crt: 0, ascii: 0,
        // advanced
        feedback: 0, curl: 0, advect: 0, halftone: 0, film: 0, analog: 0, ca: 0, bloom: 0, portal: 0, refract: 0, glitch: 0, fog: 0, lut: 0, dof: 0, taa: 0, disp: 0, glassWet: 0, glassFrost: 0, glassPattern: 0, glassLens: 0, glassMelt: 0
      },
      params: {
        // global
        quality: 1.0,
        intensity: 0.0,
        scale: 0.0,

        // grade (lift/gamma/gain) — neutral = no color change
        grade_lift: 0.0,
        grade_gamma: 1.0,
        grade_gain: 1.0,

        // feedback tuning hygiene
        history_reset: 0.0,

        // base shared
        threshold: 0.0,
        noise: 0.0,
        warp: 0.0,
        dotSize: 0.0,
        palette: 0.0,
        scan: 0.0,
        pixel: 0.0,

        // advanced
        fb_decay: 0.0,
        fb_mix: 0.0,
        fb_smear: 0.0,

        curl_strength: 0.0,
        curl_scale: 0.0,
        curl_speed: 0.0,

        adv_strength: 0.0,
        adv_detail: 0.0,

        ht_size: 0.0,
        ht_amount: 0.0,
        ht_temporal: 0.0,

        film_grain: 0.0,
        film_vignette: 0.0,
        film_gate: 0.0,

        solar_amount: 0.0,
        solar_threshold: 0.0,
        solar_soft: 0.0,
        analog_amount: 0.0,
        double_amount: 0.0,
        motion_x: 0.0,
        motion_y: 0.0,
        dust_amount: 0.0,

        ca_amount: 0.0,
        soft_amount: 0.0,

        bloom_thr: 0.0,
        bloom_int: 0.0,
        bloom_rad: 0.0,

        portal_int: 0.0,
        portal_scale: 0.0,

        refr_strength: 0.0,
        refr_blur: 0.0,

        glitch_amt: 0.0,
        glitch_rate: 0.0,


        // next-level
        fog_amount: 0.0,
        fog_depth: 0.0,
        fog_tint: 0.0,

        lut_amount: 0.0,
        lut_style: 0.0,

        dof_amount: 0.0,
        dof_radius: 0.0,

        taa_amount: 0.0,

        disp_amount: 0.0,

        // ---- glass ----
        gw_amount: 0.0, gw_size: 0.0, gw_density: 0.0, gw_refract: 0.0, gw_blur: 0.0,
        gf_amount: 0.0, gf_scale: 0.0, gf_blur: 0.0, gf_edge: 0.0,
        gp_amount: 0.0, gp_scale: 0.0, gp_depth: 0.0, gp_rot: 0.0,
        lens_amount: 0.0, lens_power: 0.0, lens_thick: 0.0, lens_disp: 0.0,
        gm_amount: 0.0, gm_flow: 0.0, gm_chaos: 0.0, gm_blur: 0.0

      }
    };

    const state = {
      paused: false,
      viewMode: "editorial", // raw|editorial (B)
      autoQuality: true,
      pins: [],
      pinDrag: -1,
      pinPlacing: false,
      pinNew: [0, 0],
      mouse: [0.5, 0.5],
      toggles: JSON.parse(JSON.stringify(defaults.toggles)),
      params: JSON.parse(JSON.stringify(defaults.params))
    };

    // track whether user already has a saved session (so we don't override their defaults)
    let hasSavedState = false;

    function loadState() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        hasSavedState = true;
        const obj = JSON.parse(raw);
        if (obj && obj.toggles && obj.params) {
          state.toggles = { ...state.toggles, ...obj.toggles };
          state.params = { ...state.params, ...obj.params };
        }
      } catch (e) { }
    }
    function saveState() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ toggles: state.toggles, params: state.params }));
      } catch (e) { }
    }

    loadState();

    // --- PRESETS (Subtle / Editorial / Liquid / Vanguard) ---
    const PRESETS = {
      subtle: {
        toggles: { film: 1, analog: 0, ca: 0, bloom: 0, lut: 0, fog: 0, dof: 0, taa: 0, disp: 0, feedback: 0, curl: 0, advect: 0, halftone: 0, portal: 0, refract: 0, glitch: 0 },
        params: {
          intensity: 0.72, grade_lift: -0.012, grade_gamma: 1.02, grade_gain: 1.02, film_grain: 0.10, film_vignette: 0.14, ca_amount: 0.08, soft_amount: 0.12,
          bloom_thr: 0.78, bloom_int: 0.12, bloom_rad: 1.35, taa_amount: 0.30, lut_amount: 0.20, lut_style: 0.12, fog_amount: 0.10, fog_depth: 0.62, fog_tint: 0.20,
          dof_amount: 0.10, dof_radius: 0.72, disp_amount: 0.32
        }
      },
      analog: {
        toggles: { film: 1, analog: 1, ca: 1, bloom: 1, lut: 0, fog: 1, dof: 1, taa: 1, disp: 0, feedback: 1, curl: 0, advect: 0, halftone: 0, portal: 0, refract: 0, glitch: 0 },
        params: {
          intensity: 0.84, grade_lift: -0.020, grade_gamma: 0.96, grade_gain: 1.08,
          film_grain: 0.20, film_vignette: 0.22, film_gate: 0.16,
          ca_amount: 0.14, soft_amount: 0.26,
          bloom_thr: 0.62, bloom_int: 0.34, bloom_rad: 2.20,
          fog_amount: 0.12, fog_depth: 0.55, fog_tint: 0.10,
          dof_amount: 0.22, dof_radius: 0.62, taa_amount: 0.36,
          fb_decay: 0.92, fb_mix: 0.26, fb_smear: 0.34,
          solar_amount: 0.78, solar_threshold: 0.50, solar_soft: 0.22,
          analog_amount: 0.86, double_amount: 0.46, motion_x: 0.18, motion_y: -0.12, dust_amount: 0.28
        }
      },
      editorial: {
        toggles: { film: 1, analog: 0, ca: 1, bloom: 1, lut: 1, fog: 1, dof: 0, taa: 1, disp: 0, feedback: 0, curl: 0, advect: 0, halftone: 1, portal: 0, refract: 0, glitch: 0 },
        params: {
          intensity: 0.78, grade_lift: -0.018, grade_gamma: 0.98, grade_gain: 1.06, film_grain: 0.12, film_vignette: 0.18, ca_amount: 0.12, soft_amount: 0.18,
          bloom_thr: 0.70, bloom_int: 0.22, bloom_rad: 1.60, taa_amount: 0.38, lut_amount: 0.34, lut_style: 0.35, fog_amount: 0.20, fog_depth: 0.55, fog_tint: 0.22,
          ht_size: 2.4, ht_amount: 0.16, ht_temporal: 0.35
        }
      },
      liquid: {
        toggles: { film: 1, analog: 0, ca: 1, bloom: 1, lut: 1, fog: 1, dof: 1, taa: 1, disp: 1, feedback: 1, curl: 1, advect: 1, halftone: 0, portal: 1, refract: 1, glitch: 0 },
        params: {
          intensity: 0.82, grade_lift: -0.010, grade_gamma: 1.05, grade_gain: 1.08, film_grain: 0.10, film_vignette: 0.16, ca_amount: 0.14, soft_amount: 0.24,
          bloom_thr: 0.66, bloom_int: 0.28, bloom_rad: 2.10, taa_amount: 0.44, lut_amount: 0.18, lut_style: 0.90, fog_amount: 0.14, fog_depth: 0.50, fog_tint: 0.10,
          dof_amount: 0.26, dof_radius: 0.65, disp_amount: 0.26,
          fb_decay: 0.92, fb_mix: 0.34, fb_smear: 0.28, curl_strength: 0.22, curl_scale: 2.1, curl_speed: 0.70, adv_strength: 0.26, adv_detail: 1.85,
          portal_int: 0.38, portal_scale: 1.12, refr_strength: 0.24, refr_blur: 0.70
        }
      },
      vanguard: {
        toggles: { film: 1, analog: 0, ca: 1, bloom: 1, lut: 0, fog: 0, dof: 0, taa: 1, disp: 1, feedback: 1, curl: 1, advect: 1, halftone: 0, portal: 0, refract: 1, glitch: 1 },
        params: {
          intensity: 0.86, grade_lift: -0.006, grade_gamma: 1.08, grade_gain: 1.10, film_grain: 0.14, film_vignette: 0.14, ca_amount: 0.18, soft_amount: 0.16,
          bloom_thr: 0.62, bloom_int: 0.30, bloom_rad: 2.35, taa_amount: 0.42, disp_amount: 0.32,
          // --- advanced glass variants (big ranges by design) ---
          gw_amount: 0.85, gw_size: 0.55, gw_density: 0.65, gw_refract: 1.35, gw_blur: 0.55,
          gf_amount: 0.85, gf_scale: 0.75, gf_blur: 0.85, gf_edge: 0.55,
          gp_amount: 0.85, gp_scale: 0.65, gp_depth: 0.85, gp_rot: 0.0,
          lens_amount: 0.85, lens_power: 1.35, lens_thick: 0.75, lens_disp: 0.65,
          gm_amount: 0.85, gm_flow: 0.75, gm_chaos: 0.65, gm_blur: 0.55,

          fb_decay: 0.94, fb_mix: 0.30, fb_smear: 0.38, curl_strength: 0.26, curl_scale: 1.6, curl_speed: 0.95, adv_strength: 0.30, adv_detail: 2.2,
          glitch_amt: 0.30, glitch_rate: 0.55, refr_strength: 0.30, refr_blur: 0.60
        }
      }
    };

    function applyPreset(name) {
      const p = PRESETS[name];
      if (!p) return;

      // reset to defaults first to avoid "stale" params from other presets
      state.toggles = JSON.parse(JSON.stringify(defaults.toggles));
      state.params = JSON.parse(JSON.stringify(defaults.params));

      state.toggles = { ...state.toggles, ...(p.toggles || {}) };
      state.params = { ...state.params, ...(p.params || {}) };

      saveState();
      syncCheckboxes();
      ensureFormIds();
      renderSliders();
      requestHistoryClear = true;
    }

    // first run: start clean (all zero), no preset auto-applied
    // User can pick a preset manually.


    // --- textures ---
    // source image texture
    const texSrc = gl.createTexture();
    // ping-pong textures
    const texPing = gl.createTexture();
    const texPong = gl.createTexture();
    let pingIsA = true;
    let requestHistoryClear = false;

    const fbo = gl.createFramebuffer();

    // bloom mip chain (A=downsample/extract, B=blurred)
    const BLOOM_MIPS = 5;
    const bloomA = Array.from({ length: BLOOM_MIPS }, () => gl.createTexture());
    const bloomB = Array.from({ length: BLOOM_MIPS }, () => gl.createTexture());
    const bloomSizes = Array.from({ length: BLOOM_MIPS }, () => ({ w: 1, h: 1 }));
    const fboBloom = gl.createFramebuffer();

    // final output ping-pong for TAA / present
    const texFinalA = gl.createTexture();
    const texFinalB = gl.createTexture();
    const fboFinal = gl.createFramebuffer();
    let finalIsA = true;

    // TAA history ping-pong (separate from final targets; avoids read/write same texture)
    const texTaaA = gl.createTexture();
    const texTaaB = gl.createTexture();
    let taaIsA = true;

    // Source image metadata (used to preserve aspect ratio on canvas)
    let srcW = 1400;
    let srcH = 900;



    function setTexParams() {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }

    function allocRT(tex, w, h) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      setTexParams();
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindTexture(gl.TEXTURE_2D, null);
    }


    function allocBloomTargets(w, h) {
      // base level at half-res for performance
      let bw = Math.max(1, w >> 1);
      let bh = Math.max(1, h >> 1);
      for (let i = 0; i < BLOOM_MIPS; i++) {
        bloomSizes[i].w = bw;
        bloomSizes[i].h = bh;
        allocRT(bloomA[i], bw, bh);
        allocRT(bloomB[i], bw, bh);
        bw = Math.max(1, bw >> 1);
        bh = Math.max(1, bh >> 1);
      }
    }

    // Clear feedback history (ping/pong) — used when tuning sliders to avoid dirty trails.
    function clearHistory() {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 1);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texPing, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texPong, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texFinalA, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texFinalB, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texTaaA, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texTaaB, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      pingIsA = true;
      finalIsA = true;
      taaIsA = true;
    }


    function fitToMax(w, h, maxSide) {
      const s = Math.min(1, maxSide / Math.max(1, w), maxSide / Math.max(1, h));
      return { w: Math.max(1, Math.floor(w * s)), h: Math.max(1, Math.floor(h * s)), s };
    }

    let lockRenderToImage = true; // user request: always keep maximum image quality
    let lastUploadedNativeW = 0, lastUploadedNativeH = 0;


    // --- EXIF orientation (JPEG) -------------------------------------------------
    // Edge/Chromium can ignore createImageBitmap({imageOrientation:"from-image"}) in some contexts,
    // so we normalize orientation manually to avoid 90° rotated uploads.
    function exifOrientationFromJPEG(arrayBuffer) {
      try {
        const dv = new DataView(arrayBuffer);
        if (dv.byteLength < 4) return 1;
        // JPEG SOI
        if (dv.getUint16(0, false) !== 0xFFD8) return 1;
        let offset = 2;
        while (offset + 4 <= dv.byteLength) {
          const marker = dv.getUint16(offset, false); offset += 2;
          if ((marker & 0xFF00) !== 0xFF00) return 1;
          // SOS or EOI -> stop
          if (marker === 0xFFDA || marker === 0xFFD9) return 1;
          const size = dv.getUint16(offset, false); offset += 2;
          if (size < 2) return 1;
          // APP1
          if (marker === 0xFFE1) {
            // "Exif\0\0"
            const exif0 = dv.getUint32(offset, false);
            const exif1 = dv.getUint16(offset + 4, false);
            if (exif0 !== 0x45786966 || exif1 !== 0x0000) return 1;
            let tiff = offset + 6;
            if (tiff + 8 > dv.byteLength) return 1;
            const endian = dv.getUint16(tiff, false);
            const le = endian === 0x4949; // "II" little endian
            const magic = dv.getUint16(tiff + 2, le);
            if (magic !== 0x002A) return 1;
            const ifd0Off = dv.getUint32(tiff + 4, le);
            let ifd0 = tiff + ifd0Off;
            if (ifd0 + 2 > dv.byteLength) return 1;
            const count = dv.getUint16(ifd0, le);
            for (let i = 0; i < count; i++) {
              const ent = ifd0 + 2 + i * 12;
              if (ent + 12 > dv.byteLength) break;
              const tag = dv.getUint16(ent, le);
              if (tag === 0x0112) {
                const type = dv.getUint16(ent + 2, le);
                const num = dv.getUint32(ent + 4, le);
                // type 3 = SHORT, count 1
                if (type === 3 && num === 1) {
                  const val = dv.getUint16(ent + 8, le);
                  return val || 1;
                }
                // fallback: read as uint32
                return dv.getUint32(ent + 8, le) || 1;
              }
            }
            return 1;
          }
          offset += (size - 2);
        }
      } catch (_e) { }
      return 1;
    }

    async function bitmapFromFile(file) {
      // IMPORTANT: "Upload as-is" (no EXIF rotation/flip corrections).
      // We intentionally rely on the browser's default image decoding/orientation behavior
      // so the image appears exactly like it does when opened normally.
      let bmp;
      // Decode via HTMLImageElement (most consistent across file:// and localhost)
      const url = URL.createObjectURL(file);
      try {
        bmp = await new Promise((resolve, reject) => {
          const img = new Image();
          img.decoding = "async";
          img.onload = () => resolve(img);
          img.onerror = (e) => reject(e);
          img.src = url;
        });
        // If decode() exists, await it for crisp dimensions on some browsers
        if (bmp.decode) {
          try { await bmp.decode(); } catch (_e) { }
        }
      } finally {
        URL.revokeObjectURL(url);
      }
      const nativeH = bmp.height || bmp.naturalHeight || 1;
      lastUploadedNativeW = nativeW; lastUploadedNativeH = nativeH;

      // 4) If image exceeds GPU limits, downscale (minimal) AFTER orientation normalization
      if (nativeW > MAX_RT || nativeH > MAX_RT) {
        const fit = fitToMax(nativeW, nativeH, MAX_RT);
        const c = document.createElement("canvas");
        c.width = fit.w; c.height = fit.h;
        const ctx = c.getContext("2d", { alpha: true });
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(bmp, 0, 0, fit.w, fit.h);
        if (bmp.close) try { bmp.close(); } catch (_e) { }
        if (window.createImageBitmap) {
          try {
            bmp = await createImageBitmap(c);
          } catch (_e) {
            bmp = c;
          }
        } else {
          bmp = c;
        }
        setStatus(`⚠️ Image limited to ${fit.w}×${fit.h} (GPU max ${MAX_RT}px)`);
      } else {
        setStatus(`✅ Image ${nativeW}×${nativeH} loaded`);
      }

      return bmp;
    }


    function uploadImageToTexture(source) {
      // Track source dimensions to keep correct aspect (no stretch)
      const w = source.width || source.naturalWidth || source.videoWidth || 1;
      const h = source.height || source.naturalHeight || source.videoHeight || 1;
      srcW = Math.max(1, w);
      srcH = Math.max(1, h);

      gl.bindTexture(gl.TEXTURE_2D, texSrc);
      setTexParams();
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

      // WebGL1: internalFormat must equal format (RGBA) for texImage2D(source)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);

      gl.bindTexture(gl.TEXTURE_2D, null);

      // Clear history so feedback/TAA don't smear old frames
      requestHistoryClear = true;

      // Lock internal render resolution to image resolution (maximum quality) and resize targets.
      if (lockRenderToImage) {
        resize();
      }
    }

    // Branded placeholder texture (so the app is never blank and communicates input UX)
    function makePlaceholderTexture(w = 1400, h = 900) {
      const off = document.createElement("canvas");
      off.width = w; off.height = h;
      const cx = off.getContext("2d");

      // Background
      const g = cx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#07070a");
      g.addColorStop(1, "#0d0d13");
      cx.fillStyle = g;
      cx.fillRect(0, 0, w, h);

      // Subtle grid
      cx.save();
      cx.globalAlpha = 0.10;
      cx.strokeStyle = "#ffffff";
      cx.lineWidth = 1;
      const step = 44;
      for (let x = 0; x <= w; x += step) {
        cx.beginPath();
        cx.moveTo(x + 0.5, 0);
        cx.lineTo(x + 0.5, h);
        cx.stroke();
      }
      for (let y = 0; y <= h; y += step) {
        cx.beginPath();
        cx.moveTo(0, y + 0.5);
        cx.lineTo(w, y + 0.5);
        cx.stroke();
      }
      cx.restore();

      // Drop zone frame
      const pad = 90;
      cx.save();
      cx.globalAlpha = 0.9;
      cx.strokeStyle = "rgba(255,255,255,0.22)";
      cx.setLineDash([10, 10]);
      cx.lineWidth = 2;
      cx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
      cx.restore();

      // Accent line
      cx.save();
      cx.globalAlpha = 0.9;
      const ag = cx.createLinearGradient(pad, pad, w - pad, pad);
      ag.addColorStop(0, "rgba(124,120,255,0.0)");
      ag.addColorStop(0.25, "rgba(124,120,255,0.85)");
      ag.addColorStop(0.75, "rgba(124,120,255,0.85)");
      ag.addColorStop(1, "rgba(124,120,255,0.0)");
      cx.strokeStyle = ag;
      cx.lineWidth = 3;
      cx.beginPath();
      cx.moveTo(pad, pad + 26);
      cx.lineTo(w - pad, pad + 26);
      cx.stroke();
      cx.restore();

      // Title
      cx.fillStyle = "rgba(233,233,239,0.95)";
      cx.font = "900 86px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";
      cx.fillText("ETER-2DESIGN", pad + 20, pad + 150);

      // Subtitle
      cx.fillStyle = "rgba(233,233,239,0.78)";
      cx.font = "600 30px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";
      cx.fillText("Agregá una imagen — pegala (Ctrl+V) o arrastrala", pad + 20, pad + 205);

      // Micro instructions
      cx.fillStyle = "rgba(233,233,239,0.60)";
      cx.font = "500 22px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";
      cx.fillText("TIP: Ctrl+Click = pines · Space = pausa · Export PNG = salida", pad + 20, h - pad - 40);

      // Decorative curves (soft premium motion look once FX apply)
      cx.save();
      cx.globalAlpha = 0.18;
      cx.strokeStyle = "#e9e9ef";
      cx.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        const y = (i / 14) * h;
        cx.globalAlpha = 0.06 + (i % 4) * 0.03;
        cx.beginPath();
        cx.moveTo(0, y);
        cx.bezierCurveTo(w * 0.25, y + 24, w * 0.55, y - 50, w, y + 12);
        cx.stroke();
      }
      cx.restore();

      uploadImageToTexture(off);
    }

    // Default image: always load a placeholder texture so the app is never blank.
    makePlaceholderTexture();
    if (!hasSavedState) {
      state.toggles.glassLens = 0;
      state.params.lens_amount = 0.85;
      state.params.lens_power = 0.55;
      state.params.lens_thick = 0.65;
      state.params.lens_disp = 0.35;
      // keep RAW visible by default, but make the effect discoverable
      // (user can hit EDITORIAL for stronger look)
      requestHistoryClear = true;
    }

    // --- UI: sliders schema (contextual) ---
    function fmt(v) {
      const n = Number(v);
      if (!Number.isFinite(n)) return String(v);
      if (Math.abs(n) >= 10) return n.toFixed(1);
      if (Math.abs(n) >= 1) return n.toFixed(2);
      return n.toFixed(3);
    }

    function makeSlider(groupEl, def) {
      const wrap = document.createElement("div");
      wrap.className = "slider";

      const meta = document.createElement("div");
      meta.className = "meta";

      const k = document.createElement("div");
      k.className = "k";
      k.title = def.tip || "";
      k.innerHTML = `<span class="keyText">${def.label}</span>`;

      const v = document.createElement("div");
      v.className = "v";
      v.innerHTML = `<span>value</span> <code id="val_${def.key}">${fmt(state.params[def.key])}</code>`;

      meta.appendChild(k);
      meta.appendChild(v);

      const controls = document.createElement("div");
      controls.className = "sliderControls";

      const r = document.createElement("input");
      r.type = "range";
      r.min = def.min; r.max = def.max; r.step = def.step;
      r.value = state.params[def.key];
      r.title = def.tip || "";
      r.dataset.key = def.key;

      const n = document.createElement("input");
      n.type = "number";
      n.min = def.min; n.max = def.max; n.step = def.step;
      n.value = state.params[def.key];
      n.title = def.tip || "";
      n.dataset.key = def.key;

      const reset = document.createElement("button");
      reset.className = "miniBtn";
      reset.textContent = "↺";
      reset.title = `Reset: ${def.def}`;

      function setVal(x) {
        const prev = state.params[def.key];
        let val = parseFloat(x);
        if (!Number.isFinite(val)) return;
        val = Math.max(def.min, Math.min(def.max, val));
        state.params[def.key] = val;
        r.value = val;
        n.value = val;
        const vv = wrap.querySelector(`#val_${def.key}`);
        if (vv) vv.textContent = fmt(val);
        saveState();

        // Intelligent history reset: if feedback is on and you move a slider strongly,
        // clear ping/pong to avoid "dirty" trails while tuning.
        if (state.toggles.feedback && def.key !== "history_reset") {
          const range = (parseFloat(def.max) - parseFloat(def.min)) || 1.0;
          const thr = range * (state.params.history_reset || 0.12);
          if (Math.abs(val - prev) > thr) requestHistoryClear = true;
        }
      }

      r.addEventListener("input", () => setVal(r.value));
      n.addEventListener("change", () => setVal(n.value));
      reset.addEventListener("click", () => setVal(def.def));

      controls.appendChild(r);
      controls.appendChild(n);
      controls.appendChild(reset);

      wrap.appendChild(meta);
      wrap.appendChild(controls);

      groupEl.appendChild(wrap);
    }

    function makeGroup(title, rightTag) {
      const g = document.createElement("div");
      g.className = "group";
      const t = document.createElement("div");
      t.className = "groupTitle";
      t.innerHTML = `<div>${title}</div><span class="pill">${rightTag || "controls"}</span>`;
      g.appendChild(t);
      return g;
    }

    function setupFxRows() {
      document.querySelectorAll(".effects label.fx").forEach(label => {
        const cb = label.querySelector('input[type="checkbox"][data-fx]');
        if (!cb) return;
        const fx = cb.dataset.fx;
        if (label.parentElement && label.parentElement.classList.contains("fxRow")) return;
        const row = document.createElement("div");
        row.className = "fxRow";
        row.dataset.fx = fx;
        label.parentElement.insertBefore(row, label);
        row.appendChild(label);
        const panel = document.createElement("div");
        panel.className = "fxPanel";
        panel.dataset.fxPanel = fx;
        row.appendChild(panel);
      });
    }

    function syncFxPanels() {
      document.querySelectorAll(".fxRow").forEach(row => {
        const key = row.dataset.fx;
        const panel = row.querySelector(".fxPanel");
        if (!panel || !key) return;
        const open = !!state.toggles[key] && panel.childElementCount > 0;
        row.classList.toggle("is-open", open);
        panel.style.maxHeight = open ? `${panel.scrollHeight}px` : "0px";
      });
    }

    function renderSliders() {
      slidersEl.innerHTML = "";

      // GLOBAL group (always)
      const g0 = makeGroup("GLOBAL", "always");
      slidersEl.appendChild(g0);
      makeSlider(g0, { key: "quality", label: "Render Quality", min: 0.5, max: 2.0, step: 0.05, def: defaults.params.quality, tip: "Multiplica devicePixelRatio. Más alto = más nítido, más GPU." });
      makeSlider(g0, { key: "intensity", label: "Master Intensity", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.intensity, tip: "Intensidad global de mezcla/contraste del stack." });
      makeSlider(g0, { key: "scale", label: "Master Scale", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.scale, tip: "Escala global (afecta densidades/patrones)." });
      // Grade (editorial)
      const gGrade = makeGroup("GRADE", "lgg");
      slidersEl.appendChild(gGrade);
      makeSlider(gGrade, { key: "grade_lift", label: "Lift", min: -0.08, max: 0.08, step: 0.001, def: defaults.params.grade_lift, tip: "Levanta/baja sombras (paper black)." });
      makeSlider(gGrade, { key: "grade_gamma", label: "Gamma", min: 0.65, max: 1.45, step: 0.005, def: defaults.params.grade_gamma, tip: "Contraste de medios (editorial)." });
      makeSlider(gGrade, { key: "grade_gain", label: "Gain", min: 0.75, max: 1.35, step: 0.005, def: defaults.params.grade_gain, tip: "Empuja highlights sin clipear (antes de tonemap)." });
      makeSlider(gGrade, { key: "history_reset", label: "History Reset", min: 0.02, max: 0.25, step: 0.005, def: defaults.params.history_reset, tip: "Umbral de cambio: si movés sliders fuerte, limpia history para no ensuciar feedback." });

      const panelMap = new Map();
      document.querySelectorAll(".fxPanel[data-fx-panel]").forEach(panel => {
        panel.innerHTML = "";
        panelMap.set(panel.dataset.fxPanel, panel);
      });

      const addFx = (key, defs) => {
        const panel = panelMap.get(key);
        if (!panel || !state.toggles[key]) return;
        defs.forEach(def => makeSlider(panel, def));
      };

      addFx("stippling", [
        { key: "threshold", label: "Threshold", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.threshold, tip: "Umbral de tinta (Stippling)." },
        { key: "noise", label: "Noise", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.noise, tip: "Variación de grano del stipple." },
        { key: "dotSize", label: "Dot Size", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.dotSize, tip: "Tamaño relativo de puntos." }
      ]);

      addFx("dots", [
        { key: "dotSize", label: "Dot Size", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.dotSize, tip: "Tamaño relativo de dots." }
      ]);

      addFx("patterns", [
        { key: "scale", label: "Pattern Scale", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.scale, tip: "Escala global del patrón." }
      ]);

      addFx("edge", [
        { key: "threshold", label: "Threshold", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.threshold, tip: "Umbral de borde (Edge)." }
      ]);

      addFx("distort", [
        { key: "warp", label: "Warp", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.warp, tip: "Fuerza de distorsion UV." }
      ]);

      addFx("displace", [
        { key: "warp", label: "Warp", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.warp, tip: "Fuerza de desplazamiento band." }
      ]);

      addFx("dither", [
        { key: "threshold", label: "Threshold", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.threshold, tip: "Umbral de dither." },
        { key: "noise", label: "Noise", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.noise, tip: "Ruido del dither." }
      ]);

      addFx("recolor", [
        { key: "palette", label: "Palette", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.palette, tip: "Selector de paleta (Recolor)." }
      ]);

      addFx("crt", [
        { key: "scan", label: "Scanlines", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.scan, tip: "Intensidad de scanlines." }
      ]);

      addFx("ascii", [
        { key: "pixel", label: "Pixel/ASCII", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.pixel, tip: "Tamaño de celda ASCII/pixel." }
      ]);

      addFx("feedback", [
        { key: "fb_decay", label: "Decay", min: 0.70, max: 0.99, step: 0.005, def: defaults.params.fb_decay, tip: "Persistencia del frame anterior." },
        { key: "fb_mix", label: "New Frame Mix", min: 0.05, max: 0.90, step: 0.01, def: defaults.params.fb_mix, tip: "Cuanto entra el frame nuevo." },
        { key: "fb_smear", label: "Smear/Displace", min: 0.0, max: 0.75, step: 0.01, def: defaults.params.fb_smear, tip: "Desplazamiento del feedback." }
      ]);

      addFx("curl", [
        { key: "curl_strength", label: "Strength", min: 0.0, max: 0.65, step: 0.01, def: defaults.params.curl_strength, tip: "Fuerza del campo vectorial." },
        { key: "curl_scale", label: "Scale", min: 0.6, max: 6.0, step: 0.05, def: defaults.params.curl_scale, tip: "Escala del noise." },
        { key: "curl_speed", label: "Speed", min: 0.0, max: 2.0, step: 0.02, def: defaults.params.curl_speed, tip: "Velocidad del campo." }
      ]);

      addFx("advect", [
        { key: "adv_strength", label: "Flow Strength", min: 0.0, max: 0.8, step: 0.01, def: defaults.params.adv_strength, tip: "Cuanto empuja el flujo." },
        { key: "adv_detail", label: "Flow Detail", min: 0.6, max: 4.0, step: 0.05, def: defaults.params.adv_detail, tip: "Detalle/turbulencia del flujo." }
      ]);

      addFx("halftone", [
        { key: "ht_size", label: "Dot Size", min: 1.0, max: 10.0, step: 0.1, def: defaults.params.ht_size, tip: "Tamano del patron." },
        { key: "ht_amount", label: "Amount", min: 0.0, max: 0.8, step: 0.01, def: defaults.params.ht_amount, tip: "Intensidad del halftone." },
        { key: "ht_temporal", label: "Temporal Dither", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.ht_temporal, tip: "Dither temporal suave." }
      ]);

      addFx("film", [
        { key: "film_grain", label: "Grain", min: 0.0, max: 0.5, step: 0.005, def: defaults.params.film_grain, tip: "Grano fino (pro = sutil)." },
        { key: "film_vignette", label: "Vignette", min: 0.0, max: 0.6, step: 0.01, def: defaults.params.film_vignette, tip: "Vigneta suave." },
        { key: "film_gate", label: "Gate Weave", min: 0.0, max: 0.5, step: 0.01, def: defaults.params.film_gate, tip: "Micro-jitter tipo film." }
      ]);

      addFx("analog", [
        { key: "solar_amount", label: "Solar Amount", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.solar_amount, tip: "Fuerza de solarizacion parcial." },
        { key: "solar_threshold", label: "Solar Threshold", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.solar_threshold, tip: "Umbral para invertir tonos." },
        { key: "solar_soft", label: "Solar Softness", min: 0.0, max: 0.5, step: 0.01, def: defaults.params.solar_soft, tip: "Suavidad del umbral." },
        { key: "analog_amount", label: "Analog Amount", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.analog_amount, tip: "Fuerza del mapeo analogico." },
        { key: "double_amount", label: "Double Exposure", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.double_amount, tip: "Mezcla con frame previo." },
        { key: "motion_x", label: "Motion X", min: -1.0, max: 1.0, step: 0.01, def: defaults.params.motion_x, tip: "Desplazamiento horizontal del smear." },
        { key: "motion_y", label: "Motion Y", min: -1.0, max: 1.0, step: 0.01, def: defaults.params.motion_y, tip: "Desplazamiento vertical del smear." },
        { key: "dust_amount", label: "Dust", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.dust_amount, tip: "Polvo/artefactos de escaneo." }
      ]);

      addFx("ca", [
        { key: "ca_amount", label: "CA Amount", min: 0.0, max: 0.8, step: 0.01, def: defaults.params.ca_amount, tip: "Aberracion cromatica micro." },
        { key: "soft_amount", label: "Lens Softness", min: 0.0, max: 0.8, step: 0.01, def: defaults.params.soft_amount, tip: "Suavidad tipo lente." }
      ]);

      addFx("bloom", [
        { key: "bloom_thr", label: "Threshold", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.bloom_thr, tip: "Que tan brillante para bloom." },
        { key: "bloom_int", label: "Intensity", min: 0.0, max: 1.2, step: 0.01, def: defaults.params.bloom_int, tip: "Intensidad del bloom." },
        { key: "bloom_rad", label: "Radius", min: 0.5, max: 4.0, step: 0.05, def: defaults.params.bloom_rad, tip: "Radio del glow." }
      ]);

      addFx("portal", [
        { key: "portal_int", label: "Intensity", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.portal_int, tip: "Cuanto se superpone el portal." },
        { key: "portal_scale", label: "Scale", min: 0.6, max: 2.2, step: 0.01, def: defaults.params.portal_scale, tip: "Escala del portal." }
      ]);

      addFx("refract", [
        { key: "refr_strength", label: "Strength", min: 0.0, max: 0.9, step: 0.01, def: defaults.params.refr_strength, tip: "Fuerza de refraccion." },
        { key: "refr_blur", label: "Blur", min: 0.0, max: 1.2, step: 0.01, def: defaults.params.refr_blur, tip: "Blur dentro del vidrio." }
      ]);

      addFx("glitch", [
        { key: "glitch_amt", label: "Amount", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.glitch_amt, tip: "Cantidad de glitch." },
        { key: "glitch_rate", label: "Rate", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.glitch_rate, tip: "Frecuencia de glitch." }
      ]);

      addFx("fog", [
        { key: "fog_amount", label: "Amount", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.fog_amount, tip: "Cantidad de atmosfera." },
        { key: "fog_depth", label: "Depth", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.fog_depth, tip: "Donde empieza a actuar." },
        { key: "fog_tint", label: "Tint", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.fog_tint, tip: "Tinte frio/calido." }
      ]);

      addFx("lut", [
        { key: "lut_amount", label: "Amount", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.lut_amount, tip: "Fuerza del gradient-map." },
        { key: "lut_style", label: "Style", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.lut_style, tip: "Variacion de paleta." }
      ]);

      addFx("dof", [
        { key: "dof_amount", label: "Amount", min: 0.0, max: 0.6, step: 0.01, def: defaults.params.dof_amount, tip: "Fuerza del desenfoque." },
        { key: "dof_radius", label: "Focus Radius", min: 0.15, max: 1.4, step: 0.01, def: defaults.params.dof_radius, tip: "Radio de foco." }
      ]);

      addFx("taa", [
        { key: "taa_amount", label: "Amount", min: 0.0, max: 0.95, step: 0.01, def: defaults.params.taa_amount, tip: "Acumulacion temporal." }
      ]);

      addFx("disp", [
        { key: "disp_amount", label: "Amount", min: 0.0, max: 1.0, step: 0.01, def: defaults.params.disp_amount, tip: "Separacion RGB en highlights." }
      ]);

      addFx("glassWet", [
        { key: "gw_amount", label: "Wet Amount", min: 0, max: 1.5, step: 0.001, def: defaults.params.gw_amount, tip: "Fuerza de gotas/condensacion." },
        { key: "gw_density", label: "Droplet Density", min: 0, max: 1, step: 0.001, def: defaults.params.gw_density, tip: "Cantidad de gotas." },
        { key: "gw_size", label: "Droplet Size", min: 0, max: 1, step: 0.001, def: defaults.params.gw_size, tip: "Tamano promedio de gotas." },
        { key: "gw_refract", label: "Droplet Refraction", min: 0, max: 3, step: 0.001, def: defaults.params.gw_refract, tip: "Refraccion de gotas." },
        { key: "gw_blur", label: "Droplet Blur", min: 0, max: 1, step: 0.001, def: defaults.params.gw_blur, tip: "Blur detras del vidrio." }
      ]);

      addFx("glassFrost", [
        { key: "gf_amount", label: "Frost Amount", min: 0, max: 1.5, step: 0.001, def: defaults.params.gf_amount, tip: "Difusion esmerilada." },
        { key: "gf_blur", label: "Frost Blur", min: 0, max: 1, step: 0.001, def: defaults.params.gf_blur, tip: "Radio de blur del frost." },
        { key: "gf_edge", label: "Edge Preserve", min: 0, max: 1, step: 0.001, def: defaults.params.gf_edge, tip: "Preserva bordes." },
        { key: "gf_scale", label: "Frost Scale", min: 0, max: 2, step: 0.001, def: defaults.params.gf_scale, tip: "Escala del grano." }
      ]);

      addFx("glassPattern", [
        { key: "gp_amount", label: "Pattern Amount", min: 0, max: 1.5, step: 0.001, def: defaults.params.gp_amount, tip: "Fuerza del patron." },
        { key: "gp_scale", label: "Pattern Scale", min: 0, max: 1, step: 0.001, def: defaults.params.gp_scale, tip: "Tamano del patron." },
        { key: "gp_depth", label: "Pattern Depth", min: 0, max: 1.5, step: 0.001, def: defaults.params.gp_depth, tip: "Relieve del patron." },
        { key: "gp_rot", label: "Pattern Rotation", min: -3.1416, max: 3.1416, step: 0.0005, def: defaults.params.gp_rot, tip: "Rotacion del patron." }
      ]);

      addFx("glassLens", [
        { key: "lens_amount", label: "Lens Amount", min: 0, max: 1.5, step: 0.001, def: defaults.params.lens_amount, tip: "Fuerza de lente." },
        { key: "lens_power", label: "Lens Power", min: 0, max: 3, step: 0.001, def: defaults.params.lens_power, tip: "Potencia de refraccion." },
        { key: "lens_thick", label: "Lens Thickness", min: 0, max: 1, step: 0.001, def: defaults.params.lens_thick, tip: "Espesor de lente." },
        { key: "lens_disp", label: "Lens Dispersion", min: 0, max: 1.5, step: 0.001, def: defaults.params.lens_disp, tip: "Dispersion espectral real." }
      ]);

      addFx("glassMelt", [
        { key: "gm_amount", label: "Melt Amount", min: 0, max: 1.5, step: 0.001, def: defaults.params.gm_amount, tip: "Intensidad del melt/ether." },
        { key: "gm_flow", label: "Melt Flow", min: 0, max: 1, step: 0.001, def: defaults.params.gm_flow, tip: "Velocidad de flujo." },
        { key: "gm_chaos", label: "Melt Chaos", min: 0, max: 1, step: 0.001, def: defaults.params.gm_chaos, tip: "Complejidad del campo." },
        { key: "gm_blur", label: "Melt Blur", min: 0, max: 1, step: 0.001, def: defaults.params.gm_blur, tip: "Blur y difusion del melt." }
      ]);

      ensureFormIds();
      syncFxPanels();
    }

    // Initial render
    setupFxRows();
    renderSliders();

    // --- Settings accordion toggle ---
    {
      const sRow = document.getElementById("settingsRow");
      const sBody = document.getElementById("settingsBody");
      const sBtn = document.getElementById("settingsToggleBtn");
      if (sRow && sBody && sBtn) {
        sBtn.addEventListener("click", () => {
          const open = sRow.classList.toggle("is-open");
          sBody.style.maxHeight = open ? `${sBody.scrollHeight}px` : "0px";
        });
      }
    }

    // Give form fields id/name (reduces DevTools "autofill" warnings)
    (function tagFormFields() {
      let n = 0;
      document.querySelectorAll('input,select,textarea').forEach(el => {
        if (el.type === 'file') return;
        if (!el.id) {
          if (el.dataset && el.dataset.fx) el.id = `fx_${el.dataset.fx}`;
          else if (el.type === 'range' || el.type === 'number') {
            // generated sliders don't always have a stable key attribute here
            el.id = `fld_${++n}`;
          } else {
            el.id = `fld_${++n}`;
          }
        }
        if (!el.name) el.name = el.id;
      });
    })();

    // --- accessibility helpers ---

    function ensureFormIds() {
      // Accessibility: give inputs stable id/name to reduce browser warnings & improve label targeting
      let n = 0;
      document.querySelectorAll("input,select,textarea").forEach(el => {
        const type = (el.getAttribute("type") || "").toLowerCase();
        const key = el.dataset && el.dataset.fx ? `fx_${el.dataset.fx}` : (el.dataset && el.dataset.key ? `${el.dataset.key}_${type || "x"}` : null);
        if (!el.id) el.id = key || `fld_${++n}`;
        if (!el.name) el.name = el.id;
        if (!el.getAttribute("aria-label")) {
          if (el.closest("label.fx")) {
            const nameEl = el.closest("label.fx").querySelector(".fxName");
            if (nameEl) el.setAttribute("aria-label", nameEl.textContent.trim());
          }
        }
      });
    }

    // --- effect toggles handlers ---
    function syncCheckboxes() {
      document.querySelectorAll('input[type="checkbox"][data-fx]').forEach(cb => {
        const k = cb.dataset.fx;
        cb.checked = !!state.toggles[k];
      });
    }
    syncCheckboxes();
    ensureFormIds();

    function onToggleChange(e) {
      const cb = e.target;
      if (cb && cb.matches('input[type="checkbox"][data-fx]')) {
        const k = cb.dataset.fx;
        state.toggles[k] = cb.checked ? 1 : 0;
        saveState();
        renderSliders();
        if (state.toggles.feedback || state.toggles.analog) requestHistoryClear = true;
      }
    }
    document.getElementById("effectsBase").addEventListener("change", onToggleChange);
    document.getElementById("effectsAdv").addEventListener("change", onToggleChange);

    // --- buttons ---
    function resetAll() {
      state.paused = false;
      state.toggles = JSON.parse(JSON.stringify(defaults.toggles));
      state.params = JSON.parse(JSON.stringify(defaults.params));
      saveState();
      syncCheckboxes();
      ensureFormIds();
      renderSliders();
      pingIsA = true; // reset feedback history
      btnPlay.textContent = "⏸ Pause";
      // force resize realloc
      lastW = lastH = 0;
    }

    document.getElementById("btnReset").addEventListener("click", resetAll);

    document.getElementById("btnStart").addEventListener("click", () => {
      // Quick start = Editorial preset (clean + pro)
      applyPreset('editorial');
    });

    // Preset buttons
    document.getElementById("presetSubtle").addEventListener("click", () => applyPreset('subtle'));
    document.getElementById("presetEditorial").addEventListener("click", () => applyPreset('editorial'));
    document.getElementById("presetAnalog").addEventListener("click", () => applyPreset('analog'));
    document.getElementById("presetLiquid").addEventListener("click", () => applyPreset('liquid'));
    document.getElementById("presetVanguard").addEventListener("click", () => applyPreset('vanguard'));

    let recorder = null;
    let recordChunks = [];
    let recording = false;

    function pickRecordMime() {
      const prefs = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
      for (const m of prefs) {
        if (window.MediaRecorder && MediaRecorder.isTypeSupported(m)) return m;
      }
      return "";
    }

    function startRecording() {
      if (!canvas || !canvas.captureStream || !window.MediaRecorder) {
        setStatus("Export Video: no disponible en este navegador.");
        return;
      }
      const stream = canvas.captureStream(30);
      const mimeType = pickRecordMime();
      try {
        recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      } catch (e) {
        setStatus("Export Video: error al iniciar recorder.");
        return;
      }

      recordChunks = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recordChunks.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(recordChunks, { type: recorder.mimeType || "video/webm" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        const ts = new Date().toISOString().replace(/[:.]/g, "-");
        a.href = url;
        a.download = `eter-2design-${ts}.webm`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        setStatus("Video exportado.");
      };

      recorder.start();
      recording = true;
      if (btnRecord) btnRecord.textContent = "⏹ Stop Video";
      setStatus("Grabando video...");
    }

    function stopRecording() {
      if (recorder && recording) {
        recorder.stop();
      }
      recording = false;
      if (btnRecord) btnRecord.textContent = "Export Video";
    }

    if (btnRecord) {
      btnRecord.addEventListener("click", () => {
        if (recording) stopRecording();
        else startRecording();
      });
    }

    document.getElementById("btnExport").addEventListener("click", async () => {
      // Robust PNG export for WebGL canvas (avoids huge data URLs and improves reliability)
      try {
        await new Promise(r => requestAnimationFrame(() => r()));
        if (canvas.toBlob) {
          const blob = await new Promise(res => canvas.toBlob(res, "image/png"));
          if (blob) {
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.download = "eter-2design-export.png";
            a.href = url;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            setStatus("⬇ Exported PNG");
            return;
          }
        }
        // Fallback
        const a = document.createElement("a");
        a.download = "eter-2design-export.png";
        a.href = canvas.toDataURL("image/png");
        a.click();
        setStatus("⬇ Exported PNG (fallback)");
      } catch (err) {
        console.warn("Export failed:", err);
        setStatus("⚠️ Export failed (see console)");
      }
    });


    // --- IMAGE INPUT (single pipeline, AS-IS / no EXIF transforms) ---
    // Everything (Upload / Paste / Drag&Drop) goes through loadImageFromBlob(blob).
    // Goal: maximum stability + "as-is" rendering (no rotations / no metadata correction).
    const openFilePicker = () => {
      try { fileEl.value = ""; } catch (_e) { }
      try { fileEl.click(); } catch (_e) { }
    };

    btnUpload?.addEventListener("click", (e) => {
      e.preventDefault();
      openFilePicker();
    });

    async function loadImageFromBlob(blob, label) {
      if (!blob) return;
      try {
        const url = URL.createObjectURL(blob);
        const img = new Image();
        // Ensure cross-origin isn't an issue for local blobs; keep empty.
        img.onload = () => {
          try {
            uploadImageToTexture(img);          // uploads + updates uImgAspect internally
            requestHistoryClear = true;         // avoid smearing from previous image
            const w = img.naturalWidth || img.width || 1;
            const h = img.naturalHeight || img.height || 1;
            setStatus(`✅ Imagen ${label || "cargada"} · ${w}×${h} (as-is)`);
            canvas.focus();
          } catch (err) {
            console.warn("uploadImageToTexture failed:", err);
            setStatus("⚠️ No pude subir la imagen a GPU (ver consola).");
          } finally {
            URL.revokeObjectURL(url);
          }
        };
        img.onerror = (err) => {
          console.warn("Image decode failed:", err);
          try { URL.revokeObjectURL(url); } catch (_e) { }
          setStatus("⚠️ No pude decodificar la imagen.");
        };
        img.src = url;
        // Decode hint (non-blocking)
        if (img.decode) { img.decode().catch(() => { }); }
      } catch (err) {
        console.warn("loadImageFromBlob failed:", err);
        setStatus("⚠️ Carga de imagen falló (ver consola).");
      }
    }

    // Upload: file picker
    fileEl.addEventListener("change", async () => {
      const f = fileEl.files && fileEl.files[0];
      if (!f) return;
      await loadImageFromBlob(f, "cargada");
    });

    // Paste: prefer clipboardData items; fallback to async Clipboard API when available (https/localhost)
    async function pasteImageFromClipboard(e) {
      try {
        const items = (e.clipboardData && e.clipboardData.items) ? Array.from(e.clipboardData.items) : [];
        const imgItem = items.find(it => it.type && it.type.startsWith("image/"));
        if (imgItem) {
          e.preventDefault();
          const file = imgItem.getAsFile();
          if (file) await loadImageFromBlob(file, "pegada");
          return;
        }
        // Fallback: Clipboard API (works on https/localhost with permissions)
        if (navigator.clipboard && navigator.clipboard.read) {
          const clipItems = await navigator.clipboard.read().catch(() => null);
          if (!clipItems) return;
          for (const ci of clipItems) {
            const t = (ci.types || []).find(t => t.startsWith("image/"));
            if (!t) continue;
            const blob = await ci.getType(t);
            e.preventDefault();
            await loadImageFromBlob(blob, "pegada");
            return;
          }
        }
      } catch (err) {
        console.warn("Paste image failed:", err);
        // do not spam status for non-image pastes
      }
    }
    document.addEventListener("paste", pasteImageFromClipboard, true);

    // Drag & drop: prevent navigation + load first file
    function handleDrop(e) {
      e.preventDefault();
      const dt = e.dataTransfer;
      const f = dt && dt.files && dt.files[0];
      if (!f) return;
      loadImageFromBlob(f, "arrastrada");
    }
    canvas.addEventListener("dragover", (e) => { e.preventDefault(); });
    canvas.addEventListener("drop", handleDrop);
    window.addEventListener("dragover", (e) => { e.preventDefault(); });
    window.addEventListener("drop", handleDrop);



    // --- mouse interaction ---
    canvas.addEventListener("pointermove", (e) => {
      const r = canvas.getBoundingClientRect();
      state.mouse[0] = (e.clientX - r.left) / r.width;
      state.mouse[1] = 1.0 - (e.clientY - r.top) / r.height;
    });

    // --- pins + view mode + device adaptive quality ---
    const btnViewRaw = document.getElementById("btnViewRaw");
    const btnViewEditorial = document.getElementById("btnViewEditorial");
    const chkAutoQuality = document.getElementById("chkAutoQuality");
    const deviceBadge = document.getElementById("deviceBadge");
    const btnPinsClear = document.getElementById("btnPinsClear");

    function classifyDevice() {
      const ua = navigator.userAgent || "";
      const isMobile = /Android|iPhone|iPad|iPod/i.test(ua) || Math.min(screen.width, screen.height) < 760;
      const mem = navigator.deviceMemory || 4;
      const cores = navigator.hardwareConcurrency || 4;
      let tier = "mid";
      if (isMobile) tier = "mobile";
      else if (mem >= 12 && cores >= 8) tier = "high";
      else if (mem <= 4 || cores <= 4) tier = "low";
      return { isMobile, mem, cores, tier };
    }

    function getGPUString() {
      try {
        const ext = gl.getExtension("WEBGL_debug_renderer_info");
        if (!ext) return "";
        const r = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || "";
        return String(r).slice(0, 60);
      } catch (e) { return ""; }
    }

    const dev = classifyDevice();
    const gpuStr = getGPUString();
    const webgpuOK = !!navigator.gpu;
    deviceBadge.textContent = `${dev.tier.toUpperCase()} · ${webgpuOK ? "WebGPU✓" : "WebGL2"}${gpuStr ? " · " + gpuStr : ""}`;
    chkAutoQuality.checked = !!state.autoQuality;

    function applyAutoQuality() {
      if (!state.autoQuality) return;
      // conservative defaults to keep it stable
      if (dev.tier === "mobile") state.params.quality = 0.85;
      else if (dev.tier === "low") state.params.quality = 0.95;
      else if (dev.tier === "mid") state.params.quality = 1.10;
      else state.params.quality = 1.25;
      // if TAA is on, reduce DPR a bit (temporal hides aliasing)
      if (state.toggles.taa) state.params.quality = Math.max(0.85, state.params.quality - 0.10);
    }

    function setView(mode) {
      state.viewMode = mode;
      btnViewRaw.style.opacity = (mode === "raw") ? "1" : "0.6";
      btnViewEditorial.style.opacity = (mode === "editorial") ? "1" : "0.6";
    }

    btnViewRaw?.addEventListener("click", () => setView("raw"));
    btnViewEditorial?.addEventListener("click", () => setView("editorial"));
    chkAutoQuality?.addEventListener("change", (e) => { state.autoQuality = !!e.target.checked; applyAutoQuality(); });
    btnPinsClear?.addEventListener("click", () => { state.pins.length = 0; });

    // default: RAW
    // Initial view mode (B = editorial)
    setView(state.viewMode || "editorial");
    applyAutoQuality();

    function nearestPin(uv, radius = 0.03) {
      let best = -1;
      let bd = radius;
      for (let i = 0; i < state.pins.length; i++) {
        const p = state.pins[i];
        const dx = uv[0] - p.x, dy = uv[1] - p.y;
        const d = Math.hypot(dx, dy);
        if (d < bd) { bd = d; best = i; }
      }
      return best;
    }

    function getUVFromEvent(e) {
      const r = canvas.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width, 1.0 - (e.clientY - r.top) / r.height];
    }

    canvas.addEventListener("pointerdown", (e) => {
      // ensure keyboard shortcuts + paste target works on mobile/webviews
      try { canvas.focus(); } catch (_e) { }
      const uv = getUVFromEvent(e);
      if (e.shiftKey) {
        const idx = nearestPin(uv, 0.04);
        if (idx >= 0) state.pins.splice(idx, 1);
        return;
      }
      if (e.ctrlKey || e.metaKey) {
        state.pinPlacing = true;
        state.pinNew[0] = uv[0];
        state.pinNew[1] = uv[1];
        state.pinDrag = state.pins.length;
        state.pins.push({ x: uv[0], y: uv[1] });
        canvas.setPointerCapture(e.pointerId);
      } else {
        const idx = nearestPin(uv, 0.04);
        if (idx >= 0) {
          state.pinDrag = idx;
          canvas.setPointerCapture(e.pointerId);
        }
      }
    });

    canvas.addEventListener("pointermove", (e) => {
      // existing mouse already set above; also drag pins
      if (state.pinDrag >= 0) {
        const uv = getUVFromEvent(e);
        const p = state.pins[state.pinDrag];
        if (p) { p.x = uv[0]; p.y = uv[1]; }
      }
    });

    canvas.addEventListener("pointerup", (e) => {
      state.pinDrag = -1;
      state.pinPlacing = false;
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) { }
    });


    // --- pause/play ---
    function togglePause() {
      state.paused = !state.paused;
      btnPlay.textContent = state.paused ? "▶ Play" : "⏸ Pause";
    }
    btnPlay.addEventListener("click", togglePause);

    window.addEventListener("keydown", (e) => {
      if (e.code === "Space") {
        e.preventDefault();
        togglePause();
      }
      if (e.key.toLowerCase() === "r") {
        resetAll();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c") {
        // copy current frame
        e.preventDefault();
        copyCanvasToClipboard();
      }
    });

    // --- resize / render targets ---
    function resize() {
      // If an image is loaded and "maximum quality" is requested, lock internal resolution to image pixels.
      // Canvas is still CSS-scaled to fit the viewport (no stretch), but processing happens at source res.
      let w, h;
      if (lockRenderToImage && srcW > 0 && srcH > 0) {
        const fit = fitToMax(srcW, srcH, MAX_RT);
        w = fit.w; h = fit.h;
      } else {
        const q = state.params.quality || 1.0;
        const dpr = Math.max(0.5, Math.min(3.0, (window.devicePixelRatio || 1) * q));
        w = Math.floor(canvas.clientWidth * dpr);
        h = Math.floor(canvas.clientHeight * dpr);
      }

      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w; canvas.height = h;
      }
      if (w !== lastW || h !== lastH) {
        lastW = w; lastH = h;
        gl.viewport(0, 0, w, h);
        allocRT(texPing, w, h);
        allocRT(texPong, w, h);
        allocRT(texFinalA, w, h);
        allocRT(texFinalB, w, h);
        allocRT(texTaaA, w, h);
        allocRT(texTaaB, w, h);
        allocBloomTargets(w, h);
        // clear both
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texPing, 0);
        gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texPong, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texFinalA, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texFinalB, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texTaaA, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texTaaB, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        pingIsA = true;
        taaIsA = true;
      }

      statusEl.textContent = `WebGL: OK | ${canvas.width}×${canvas.height}`;
    }
    window.addEventListener("resize", () => { lastW = lastH = 0; });

    // --- draw ---
    let fpsAcc = 0, fpsN = 0, fpsLast = performance.now();

    function setTogglesAndParams() {
      // toggles base
      set1f(progFX, "fx_stippling", state.toggles.stippling ? 1.0 : 0.0);
      set1f(progFX, "fx_dots", state.toggles.dots ? 1.0 : 0.0);
      set1f(progFX, "fx_patterns", state.toggles.patterns ? 1.0 : 0.0);
      set1f(progFX, "fx_edge", state.toggles.edge ? 1.0 : 0.0);
      set1f(progFX, "fx_distort", state.toggles.distort ? 1.0 : 0.0);
      set1f(progFX, "fx_displace", state.toggles.displace ? 1.0 : 0.0);
      set1f(progFX, "fx_dither", state.toggles.dither ? 1.0 : 0.0);
      set1f(progFX, "fx_recolor", state.toggles.recolor ? 1.0 : 0.0);
      set1f(progFX, "fx_crt", state.toggles.crt ? 1.0 : 0.0);
      set1f(progFX, "fx_ascii", state.toggles.ascii ? 1.0 : 0.0);

      // toggles advanced
      set1f(progFX, "fx_feedback", state.toggles.feedback ? 1.0 : 0.0);
      set1f(progFX, "fx_curl", state.toggles.curl ? 1.0 : 0.0);
      set1f(progFX, "fx_advect", state.toggles.advect ? 1.0 : 0.0);
      set1f(progFX, "fx_halftone", state.toggles.halftone ? 1.0 : 0.0);
      set1f(progFX, "fx_film", state.toggles.film ? 1.0 : 0.0);
      set1f(progFX, "fx_ca", state.toggles.ca ? 1.0 : 0.0);
      set1f(progFX, "fx_bloom", state.toggles.bloom ? 1.0 : 0.0);
      set1f(progFX, "fx_portal", state.toggles.portal ? 1.0 : 0.0);
      set1f(progFX, "fx_refract", state.toggles.refract ? 1.0 : 0.0);
      set1f(progFX, "fx_glitch", state.toggles.glitch ? 1.0 : 0.0);
      set1f(progFX, "fx_analog", state.toggles.analog ? 1.0 : 0.0);

      // params global
      set1f(progFX, "p_quality", state.params.quality);
      set1f(progFX, "p_intensity", state.params.intensity);
      set1f(progFX, "p_scale", state.params.scale);

      // base shared
      set1f(progFX, "p_threshold", state.params.threshold);
      set1f(progFX, "p_noise", state.params.noise);
      set1f(progFX, "p_warp", state.params.warp);
      set1f(progFX, "p_dotSize", state.params.dotSize);
      set1f(progFX, "p_palette", state.params.palette);
      set1f(progFX, "p_scan", state.params.scan);
      set1f(progFX, "p_pixel", state.params.pixel);

      // advanced params
      set1f(progFX, "fb_decay", state.params.fb_decay);
      set1f(progFX, "fb_mix", state.params.fb_mix);
      set1f(progFX, "fb_smear", state.params.fb_smear);

      set1f(progFX, "curl_strength", state.params.curl_strength);
      set1f(progFX, "curl_scale", state.params.curl_scale);
      set1f(progFX, "curl_speed", state.params.curl_speed);

      set1f(progFX, "adv_strength", state.params.adv_strength);
      set1f(progFX, "adv_detail", state.params.adv_detail);

      set1f(progFX, "ht_size", state.params.ht_size);
      set1f(progFX, "ht_amount", state.params.ht_amount);
      set1f(progFX, "ht_temporal", state.params.ht_temporal);

      set1f(progFX, "film_grain", state.params.film_grain);
      set1f(progFX, "film_vignette", state.params.film_vignette);
      set1f(progFX, "film_gate", state.params.film_gate);

      set1f(progFX, "double_amount", state.params.double_amount);
      set1f(progFX, "motion_x", state.params.motion_x);
      set1f(progFX, "motion_y", state.params.motion_y);

      set1f(progFX, "ca_amount", state.params.ca_amount);
      set1f(progFX, "soft_amount", state.params.soft_amount);

      set1f(progFX, "bloom_thr", state.params.bloom_thr);
      set1f(progFX, "bloom_int", state.params.bloom_int);
      set1f(progFX, "bloom_rad", state.params.bloom_rad);

      set1f(progFX, "portal_int", state.params.portal_int);
      set1f(progFX, "portal_scale", state.params.portal_scale);

      set1f(progFX, "refr_strength", state.params.refr_strength);
      set1f(progFX, "refr_blur", state.params.refr_blur);

      set1f(progFX, "glitch_amt", state.params.glitch_amt);
      set1f(progFX, "glitch_rate", state.params.glitch_rate);
    }

    // timeline (stable even when paused)
    let simTime = 0;
    let frameCount = 0;
    let lastNow = performance.now();

    function frame(t) {
      resize();
      if (requestHistoryClear) { clearHistory(); requestHistoryClear = false; }

      const now = performance.now();
      // clamp dt: avoids Infinity fps when two frames share the same timestamp
      let dt = (now - lastNow) / 1000;
      dt = Math.max(1.0 / 240.0, Math.min(0.05, dt));
      lastNow = now;

      if (!state.paused) simTime += dt;

      fpsAcc += 1 / dt; fpsN++;
      if (now - fpsLast > 350) {
        fpsEl.textContent = `${Math.round(fpsAcc / fpsN)} fps`;
        fpsAcc = 0; fpsN = 0; fpsLast = now;
      }

      const time = simTime;
      frameCount++;

      // Determine ping/pong
      const texOut = pingIsA ? texPing : texPong;
      const texPrev = pingIsA ? texPong : texPing;

      // PASS 1: FX -> render to texOut
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texOut, 0);

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);

      bindQuad(progFX);

      // bind textures
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texSrc);
      gl.uniform1i(uTexFX, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, texPrev);
      gl.uniform1i(uPrevFX, 1);

      gl.uniform2f(uResFX, canvas.width, canvas.height);
      gl.uniform1f(uImgAspectFX, srcW / srcH);
      gl.uniform1f(uViewAspectFX, canvas.width / canvas.height);
      gl.uniform1f(uTimeFX, time);
      gl.uniform2f(uMouseFX, state.mouse[0], state.mouse[1]);

      setTogglesAndParams();

      gl.drawArrays(gl.TRIANGLES, 0, 6);

      // PASS 2+: Post pipeline (Bloom mips + Final grade)
      const bloomOn = !!state.toggles.bloom;
      const filmOn = !!state.toggles.film;
      const caOn = !!state.toggles.ca;

      if (bloomOn) {
        // 2.1 Extract -> bloomA[0]
        gl.bindFramebuffer(gl.FRAMEBUFFER, fboBloom);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, bloomA[0], 0);
        gl.viewport(0, 0, bloomSizes[0].w, bloomSizes[0].h);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);

        bindQuad(progBloomExtract);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texOut);
        gl.uniform1i(uBloomSrc, 0);
        gl.uniform2f(uBloomRes, bloomSizes[0].w, bloomSizes[0].h);

        // knee tied to intensity: more intensity => softer shoulder
        const knee = 0.35 + state.params.intensity * 0.20;
        gl.uniform1f(uBloomThr, state.params.bloom_thr);
        gl.uniform1f(uBloomKnee, knee);

        gl.drawArrays(gl.TRIANGLES, 0, 6);

        // 2.2 Downsample chain (A[i-1] -> A[i])
        for (let i = 1; i < BLOOM_MIPS; i++) {
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, bloomA[i], 0);
          gl.viewport(0, 0, bloomSizes[i].w, bloomSizes[i].h);
          gl.clear(gl.COLOR_BUFFER_BIT);

          bindQuad(progDown2x);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, bloomA[i - 1]);
          gl.uniform1i(uDownSrc, 0);
          gl.uniform2f(uDownResSrc, bloomSizes[i - 1].w, bloomSizes[i - 1].h);

          gl.drawArrays(gl.TRIANGLES, 0, 6);
        }

        // 2.3 Kawase blur each mip (2 iterations ping-pong: A -> B -> A)
        for (let i = 0; i < BLOOM_MIPS; i++) {
          // iter 1: A -> B
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, bloomB[i], 0);
          gl.viewport(0, 0, bloomSizes[i].w, bloomSizes[i].h);
          gl.clear(gl.COLOR_BUFFER_BIT);

          bindQuad(progKawase);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, bloomA[i]);
          gl.uniform1i(uBlurSrc, 0);
          gl.uniform2f(uBlurRes, bloomSizes[i].w, bloomSizes[i].h);

          // offset grows with mip; bloom_rad controls overall
          const off1 = state.params.bloom_rad * (1.0 + i * 0.85);
          gl.uniform1f(uBlurOffset, off1);
          gl.drawArrays(gl.TRIANGLES, 0, 6);

          // iter 2: B -> A (final blurred stored back in A)
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, bloomA[i], 0);
          gl.clear(gl.COLOR_BUFFER_BIT);

          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, bloomB[i]);

          const off2 = state.params.bloom_rad * (2.0 + i * 1.10);
          gl.uniform1f(uBlurOffset, off2);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        }
      }


      // 2.4 FINAL -> (offscreen) -> optional TAA -> PRESENT
      const curFinal = finalIsA ? texFinalA : texFinalB;
      const prevFinal = finalIsA ? texFinalB : texFinalA;

      // render FINAL into curFinal
      gl.bindFramebuffer(gl.FRAMEBUFFER, fboFinal);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, curFinal, 0);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);

      bindQuad(progFinal);

      // Texture units:
      // 0: sim
      // 1..5: bloom mips (or sim fallback)
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texOut);
      gl.uniform1i(uFinalSim, 0);

      const fallbackTex = texOut;
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, bloomOn ? bloomA[0] : fallbackTex);
      gl.uniform1i(uFinalB0, 1);

      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, bloomOn ? bloomA[1] : fallbackTex);
      gl.uniform1i(uFinalB1, 2);

      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, bloomOn ? bloomA[2] : fallbackTex);
      gl.uniform1i(uFinalB2, 3);

      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, bloomOn ? bloomA[3] : fallbackTex);
      gl.uniform1i(uFinalB3, 4);

      gl.activeTexture(gl.TEXTURE5);
      gl.bindTexture(gl.TEXTURE_2D, bloomOn ? bloomA[4] : fallbackTex);
      gl.uniform1i(uFinalB4, 5);

      gl.uniform2f(uFinalRes, canvas.width, canvas.height);
      gl.uniform1f(uFinalTime, time);
      gl.uniform1f(uFinalFrame, frameCount);


      gl.uniform1f(U(progFinal, "fx_ca"), caOn ? 1.0 : 0.0);
      gl.uniform1f(U(progFinal, "fx_film"), filmOn ? 1.0 : 0.0);
      gl.uniform1f(U(progFinal, "fx_bloom"), bloomOn ? 1.0 : 0.0);
      gl.uniform1f(U(progFinal, "fx_fog"), state.toggles.fog ? 1.0 : 0.0);
      gl.uniform1f(U(progFinal, "fx_lut"), state.toggles.lut ? 1.0 : 0.0);
      gl.uniform1f(U(progFinal, "fx_dof"), state.toggles.dof ? 1.0 : 0.0);
      gl.uniform1f(U(progFinal, "fx_disp"), state.toggles.disp ? 1.0 : 0.0);
      gl.uniform1f(U(progFinal, "fx_analog"), state.toggles.analog ? 1.0 : 0.0);
      gl.uniform1f(U(progFinal, "view_editorial"), state.viewMode === "editorial" ? 1.0 : 0.0);

      gl.uniform1f(U(progFinal, "fx_gw"), state.toggles.glassWet ? 1.0 : 0.0);
      gl.uniform1f(U(progFinal, "fx_gf"), state.toggles.glassFrost ? 1.0 : 0.0);
      gl.uniform1f(U(progFinal, "fx_gp"), state.toggles.glassPattern ? 1.0 : 0.0);
      gl.uniform1f(U(progFinal, "fx_gl"), state.toggles.glassLens ? 1.0 : 0.0);
      gl.uniform1f(U(progFinal, "fx_gm"), state.toggles.glassMelt ? 1.0 : 0.0);

      gl.uniform1f(U(progFinal, "gw_amount"), state.params.gw_amount);
      gl.uniform1f(U(progFinal, "gw_size"), state.params.gw_size);
      gl.uniform1f(U(progFinal, "gw_density"), state.params.gw_density);
      gl.uniform1f(U(progFinal, "gw_refract"), state.params.gw_refract);
      gl.uniform1f(U(progFinal, "gw_blur"), state.params.gw_blur);

      gl.uniform1f(U(progFinal, "gf_amount"), state.params.gf_amount);
      gl.uniform1f(U(progFinal, "gf_scale"), state.params.gf_scale);
      gl.uniform1f(U(progFinal, "gf_blur"), state.params.gf_blur);
      gl.uniform1f(U(progFinal, "gf_edge"), state.params.gf_edge);

      gl.uniform1f(U(progFinal, "gp_amount"), state.params.gp_amount);
      gl.uniform1f(U(progFinal, "gp_scale"), state.params.gp_scale);
      gl.uniform1f(U(progFinal, "gp_depth"), state.params.gp_depth);
      gl.uniform1f(U(progFinal, "gp_rot"), state.params.gp_rot);

      gl.uniform1f(U(progFinal, "lens_amount"), state.params.lens_amount);
      gl.uniform1f(U(progFinal, "lens_power"), state.params.lens_power);
      gl.uniform1f(U(progFinal, "lens_thick"), state.params.lens_thick);
      gl.uniform1f(U(progFinal, "lens_disp"), state.params.lens_disp);

      gl.uniform1f(U(progFinal, "gm_amount"), state.params.gm_amount);
      gl.uniform1f(U(progFinal, "gm_flow"), state.params.gm_flow);
      gl.uniform1f(U(progFinal, "gm_chaos"), state.params.gm_chaos);
      gl.uniform1f(U(progFinal, "gm_blur"), state.params.gm_blur);

      // pins (max 32)
      const pc = Math.min(32, state.pins.length);
      gl.uniform1i(U(progFinal, "uPinCount"), pc);
      if (pc > 0) {
        const arr = new Float32Array(64);
        for (let i = 0; i < pc; i++) {
          arr[i * 2 + 0] = state.pins[i].x;
          arr[i * 2 + 1] = state.pins[i].y;
        }
        gl.uniform2fv(U(progFinal, "uPins"), arr);
      }


      gl.uniform1f(U(progFinal, "p_intensity"), state.params.intensity);
      gl.uniform1f(U(progFinal, "grade_lift"), state.params.grade_lift);
      gl.uniform1f(U(progFinal, "grade_gamma"), state.params.grade_gamma);
      gl.uniform1f(U(progFinal, "grade_gain"), state.params.grade_gain);

      gl.uniform1f(U(progFinal, "film_grain"), state.params.film_grain);
      gl.uniform1f(U(progFinal, "film_vignette"), state.params.film_vignette);

      gl.uniform1f(U(progFinal, "ca_amount"), state.params.ca_amount);
      gl.uniform1f(U(progFinal, "soft_amount"), state.params.soft_amount);

      gl.uniform1f(U(progFinal, "bloom_int"), state.params.bloom_int);
      gl.uniform1f(U(progFinal, "bloom_rad"), state.params.bloom_rad);

      gl.uniform1f(U(progFinal, "fog_amount"), state.params.fog_amount);
      gl.uniform1f(U(progFinal, "fog_depth"), state.params.fog_depth);
      gl.uniform1f(U(progFinal, "fog_tint"), state.params.fog_tint);

      gl.uniform1f(U(progFinal, "lut_amount"), state.params.lut_amount);
      gl.uniform1f(U(progFinal, "lut_style"), state.params.lut_style);

      gl.uniform1f(U(progFinal, "solar_amount"), state.params.solar_amount);
      gl.uniform1f(U(progFinal, "solar_threshold"), state.params.solar_threshold);
      gl.uniform1f(U(progFinal, "solar_soft"), state.params.solar_soft);
      gl.uniform1f(U(progFinal, "analog_amount"), state.params.analog_amount);
      gl.uniform1f(U(progFinal, "dust_amount"), state.params.dust_amount);

      gl.uniform1f(U(progFinal, "dof_amount"), state.params.dof_amount);
      gl.uniform1f(U(progFinal, "dof_radius"), state.params.dof_radius);

      gl.uniform1f(U(progFinal, "disp_amount"), state.params.disp_amount);

      gl.uniform2f(U(progFinal, "uMouse"), state.mouse[0], state.mouse[1]);


      gl.drawArrays(gl.TRIANGLES, 0, 6);

      // --- TAA accumulation (fixed): separate history ping-pong to avoid read/write same texture ---
      let presentTex = curFinal;
      const taaCur = taaIsA ? texTaaA : texTaaB;
      const taaPrev = taaIsA ? texTaaB : texTaaA;

      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, taaCur, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      if (state.toggles.taa) {
        bindQuad(progTAA);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, curFinal);
        gl.uniform1i(U(progTAA, "uCur"), 0);

        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, taaPrev);
        gl.uniform1i(U(progTAA, "uPrev"), 1);

        gl.uniform2f(U(progTAA, "uRes"), canvas.width, canvas.height);
        gl.uniform1f(U(progTAA, "taa_amount"), state.params.taa_amount);

        gl.drawArrays(gl.TRIANGLES, 0, 6);
        presentTex = taaCur;
      } else {
        // keep history fresh even when TAA is off (so enabling it later doesn't pop)
        bindQuad(progPresent);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, curFinal);
        gl.uniform1i(U(progPresent, "uTex"), 0);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        presentTex = taaCur;
      }

      taaIsA = !taaIsA;

      // PRESENT to screen
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);

      bindQuad(progPresent);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, presentTex);
      gl.uniform1i(U(progPresent, "uTex"), 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);


      // swap
      pingIsA = !pingIsA;

      requestAnimationFrame(frame);
    }

    // kickstart once so RTs are allocated even before the first RAF
    resize();
    requestAnimationFrame(frame);
