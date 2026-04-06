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
