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
