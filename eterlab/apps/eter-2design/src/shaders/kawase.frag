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
