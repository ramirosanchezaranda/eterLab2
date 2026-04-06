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
