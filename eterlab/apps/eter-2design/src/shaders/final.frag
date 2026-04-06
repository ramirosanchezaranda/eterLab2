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
  if(fx_fog > 0.5 && fog_amount > 0.0005){
    vec2 d = vUv - uMouse;
    d.x *= uRes.x/uRes.y;
    float distF = clamp(length(d), 0.0, 1.5);

    float lum0 = luma(col);
    float farFromFocus = smoothstep(0.10, 1.10, distF);
    float lowContrast = smoothstep(0.10, 0.55, 1.0 - abs(lum0 - 0.45));
    float z = clamp((1.0 - lum0) * 0.65 + farFromFocus * 0.60 + lowContrast * 0.18, 0.0, 1.0);

    float fogMask = smoothstep(clamp(fog_depth,0.0,1.0), 1.0, z);

    vec3 fogCool = vec3(0.04, 0.07, 0.12);
    vec3 fogWarm = vec3(0.14, 0.09, 0.06);
    vec3 fogCol  = mix(fogCool, fogWarm, clamp(fog_tint,0.0,1.0));

    float amt = clamp(fog_amount,0.0,1.0);
    col = mix(col, fogCol, amt * fogMask);

    float dg = (amt * 0.65) * fogMask;
    float lumC = luma(col);
    col = mix(vec3(lumC), col, 1.0 - dg*0.22);
    col += dg * 0.03;
  }

  // ---- Dispersion: prism-like RGB split for highlights / glass (distinct from CA)
  if(fx_disp > 0.5 && disp_amount > 0.001){
    float lumS = luma(col);

    float hi = smoothstep(0.40, 0.92, lumS);
    float edge = 0.0;
    {
      float l0 = lumS;
      float lx = luma(sampleSim(vUv + vec2(px.x, 0.0)));
      float ly = luma(sampleSim(vUv + vec2(0.0, px.y)));
      edge = clamp(abs(lx-l0) + abs(ly-l0), 0.0, 1.0);
    }
    float m = clamp(hi*0.85 + edge*0.65, 0.0, 1.0);

    vec3 s0 = sampleSim(vUv);
    vec3 sx = sampleSim(vUv + vec2(px.x, 0.0));
    vec3 sy = sampleSim(vUv + vec2(0.0, px.y));
    vec2 g = vec2(luma(sx) - luma(s0), luma(sy) - luma(s0));
    vec2 n = normalize(g + 1e-6);

    float center = length(vUv - 0.5);
    float amp = disp_amount * 0.0032 * (0.25 + 0.75*m) * (0.55 + center);

    vec2 oR =  n * amp * 1.55;
    vec2 oG =  n * amp * 0.85;
    vec2 oB = -n * amp * 1.10;

    float rr = sampleSim(vUv + oR).r;
    float gg = sampleSim(vUv + oG).g;
    float bb = sampleSim(vUv + oB).b;
    vec3 prism = vec3(rr, gg, bb);

    float lumP = luma(prism) + 1e-5;
    prism *= (lumS + 1e-5) / lumP;

    col = mix(col, prism, 0.70 * m);
  }

  // ---- DOF subtle: focus around mouse (ring blur, stable taps)
  if(fx_dof > 0.5 && dof_amount > 0.001){
    vec2 d = vUv - uMouse;
    d.x *= uRes.x/uRes.y;
    float r = length(d);

    float blur = smoothstep(dof_radius, dof_radius + 0.55, r) * dof_amount;
    if(blur > 0.0005){
      float baseRad = mix(0.85, 4.25, blur);
      vec2 p = px * baseRad;

      float a0 = uTime*0.35 + uFrame*0.013;
      float ca = cos(a0), sa = sin(a0);

      vec3 acc = sampleSim(vUv) * 0.22;
      float w = 0.22;

      for(int i=0;i<8;i++){
        float ang = (float(i) / 8.0) * 6.2831853;
        vec2 dir = vec2(cos(ang), sin(ang));
        dir = vec2(dir.x*ca - dir.y*sa, dir.x*sa + dir.y*ca);
        float wi = 0.0975;
        acc += sampleSim(vUv + p*dir) * wi;
        w += wi;
      }

      vec3 b = acc / w;
      col = mix(col, b, clamp(blur,0.0,1.0));
    }
  }

  // ---- Gradient map / LUT-like grade (3-stop curve, luma-preserving)
  if(fx_lut > 0.5 && lut_amount > 0.001){
    float t = clamp(luma(col), 0.0, 1.0);

    float tc = smoothstep(0.0, 1.0, pow(t, 1.10));

    vec3 sh0 = vec3(0.05,0.06,0.08), mid0 = vec3(0.42,0.44,0.50), hi0 = vec3(0.95,0.96,0.98);
    vec3 sh1 = vec3(0.07,0.05,0.05), mid1 = vec3(0.52,0.45,0.38), hi1 = vec3(0.98,0.90,0.78);
    vec3 sh2 = vec3(0.04,0.06,0.10), mid2 = vec3(0.32,0.50,0.70), hi2 = vec3(0.72,0.86,0.99);

    float s = clamp(lut_style,0.0,1.0);
    vec3 sh = mix(sh0, sh1, smoothstep(0.0, 0.55, s));
    vec3 mi = mix(mid0, mid1, smoothstep(0.0, 0.55, s));
    vec3 hi = mix(hi0, hi1, smoothstep(0.0, 0.55, s));
    sh = mix(sh, sh2, smoothstep(0.60, 1.0, s));
    mi = mix(mi, mid2, smoothstep(0.60, 1.0, s));
    hi = mix(hi, hi2, smoothstep(0.60, 1.0, s));

    vec3 mapped = mix(sh, mi, smoothstep(0.0, 0.55, tc));
    mapped = mix(mapped, hi, smoothstep(0.45, 1.0, tc));

    float lumO = luma(col);
    float lumM = luma(mapped) + 1e-5;
    mapped *= (lumO + 1e-5) / lumM;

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
  float exposure = mix(0.92, 1.22, clamp(p_intensity,0.0,1.0));
  col *= exposure;

  float lum = luma(col);
  vec3 satCol = mix(vec3(lum), col, mix(0.92, 1.03, clamp(p_intensity,0.0,1.0)));
  col = satCol;

  float lift = grade_lift;
  float gam = max(0.35, grade_gamma);
  float gain = max(0.0, grade_gain);
  col = max(col + vec3(lift), vec3(0.0));
  col = pow(col, vec3(1.0 / gam));
  col *= gain;

  col = tonemapACES(col);

  // ---- Film pack: vignette + grain + temporal dither (anti banding)
  if(fx_film > 0.5){
    vec2 d = vUv - 0.5;
    float v = smoothstep(0.88, 0.18, dot(d,d));
    col *= mix(1.0 - film_vignette, 1.0, v);

    float g = ign(vUv * uRes + vec2(uTime*17.0, uTime*11.0));
    g = g - 0.5;
    float mid = smoothstep(0.05, 0.45, lum) * (1.0 - smoothstep(0.55, 0.98, lum));
    col += g * film_grain * (0.18 + 0.82*mid);

    float dth = ign(vUv*uRes*0.75 + uFrame*0.37) - 0.5;
    col += dth * (0.75/255.0);
  } else {
    float dth = ign(vUv*uRes*0.75 + uFrame*0.37) - 0.5;
    col += dth * (0.45/255.0);
  }

  if(fx_analog > 0.5 && dust_amount > 0.001){
    float d1 = step(1.0 - dust_amount * 0.030, ign(vUv * uRes * 0.8 + vec2(uTime * 2.1, uFrame * 0.9)));
    float d2 = step(1.0 - dust_amount * 0.022, ign(vUv * uRes * 1.3 + vec2(uTime * 1.3, uFrame * 1.7)));
    col = mix(col, col + vec3(0.12, 0.10, 0.08), d1);
    col = mix(col, col * 0.60, d2);
  }

  col = pow(clamp(col,0.0,1.0), vec3(1.0/2.2));
  gl_FragColor = vec4(col, 1.0);
}
