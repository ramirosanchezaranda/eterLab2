export const deform = { enabled: 0, amount: 0.2, scale: 2.2, speed: 0.35 };

export function applyDeformToMaterial(material: any) {
  material.userData._deformPatched = true;
  material.onBeforeCompile = (shader: any) => {
    shader.uniforms.uTime = { value: 0 };
    shader.uniforms.uDeformEnabled = { value: deform.enabled };
    shader.uniforms.uDeformAmount = { value: deform.amount };
    shader.uniforms.uDeformScale = { value: deform.scale };
    shader.uniforms.uDeformSpeed = { value: deform.speed };

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `
        #include <common>
        uniform float uTime;
        uniform float uDeformEnabled;
        uniform float uDeformAmount;
        uniform float uDeformScale;
        uniform float uDeformSpeed;

        float hash1(float n){ return fract(sin(n)*43758.5453); }
        float noise3(vec3 x){
          vec3 p = floor(x);
          vec3 f = fract(x);
          f = f*f*(3.0-2.0*f);
          float n = p.x + p.y*57.0 + p.z*113.0;
          float a = hash1(n+0.0);
          float b = hash1(n+1.0);
          float c = hash1(n+57.0);
          float d = hash1(n+58.0);
          float e = hash1(n+113.0);
          float f1= hash1(n+114.0);
          float g = hash1(n+170.0);
          float h = hash1(n+171.0);
          float x1 = mix(a,b,f.x);
          float x2 = mix(c,d,f.x);
          float x3 = mix(e,f1,f.x);
          float x4 = mix(g,h,f.x);
          float y1 = mix(x1,x2,f.y);
          float y2 = mix(x3,x4,f.y);
          return mix(y1,y2,f.z);
        }
      `,
      )
      .replace(
        "#include <begin_vertex>",
        `
        #include <begin_vertex>
        if(uDeformEnabled > 0.5){
          float t = uTime * uDeformSpeed;
          vec3 p = transformed * uDeformScale + vec3(t, -t*0.7, t*0.35);
          float n = noise3(p) - 0.5;
          transformed += normal * (n * uDeformAmount);
        }
      `,
      );

    material.userData._shader = shader;
  };
  material.needsUpdate = true;
}

export function patchMeshForDeform(mesh: any) {
  if (!mesh.isMesh) return;
  const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  for (const m of mats) {
    if (!m || m.userData?._deformPatched) continue;
    applyDeformToMaterial(m);
  }
}
