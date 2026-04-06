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
