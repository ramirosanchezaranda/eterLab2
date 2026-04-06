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

// Minimal "portal" (cheap ray-ish glow, not full raymarch)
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
