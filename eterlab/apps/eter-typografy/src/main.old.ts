// @ts-nocheck
import * as THREE from "three";
  import { OrbitControls } from "three/addons/controls/OrbitControls.js";
  import { TransformControls } from "three/addons/controls/TransformControls.js";
  import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
  import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
  import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
  import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
  import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
  import { FXAAShader } from "three/addons/shaders/FXAAShader.js";
  import { MarchingCubes } from "three/addons/objects/MarchingCubes.js";
  import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

  // DOM
  const canvas = document.getElementById("c");
  const statusText = document.getElementById("statusText");
  const layersEl = document.getElementById("layers");
  const selName = document.getElementById("selName");

  const bgColorEl = document.getElementById("bgColor");
  const accentColorEl = document.getElementById("accentColor");
  const matColorEl = document.getElementById("matColor");
  const emColorEl = document.getElementById("emColor");
  const slidersMaterial = document.getElementById("slidersMaterial");
  const slidersText = document.getElementById("slidersText");
  const slidersPost = document.getElementById("slidersPost");
  const textValueEl = document.getElementById("textValue");
  const textColorEl = document.getElementById("textColor");
  const btnPlayPause = document.getElementById("btnPlayPause");

  // Renderer
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(2.5, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bgColorEl.value);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 400);
  camera.position.set(2.4, 1.6, 3.2);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

  const keyL = new THREE.DirectionalLight(0xffffff, 1.4); keyL.position.set(3,4,2);
  const fillL = new THREE.DirectionalLight(0xffffff, 0.7); fillL.position.set(-3,2,-2);
  const ambL = new THREE.AmbientLight(0xffffff, 0.25);
  scene.add(keyL, fillL, ambL);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(60,60),
    new THREE.MeshStandardMaterial({ color:new THREE.Color(bgColorEl.value), roughness:1, metalness:0 })
  );
  ground.rotation.x = -Math.PI/2;
  ground.position.y = -1.1;
  ground.userData._neverSelect = true;
  scene.add(ground);

  const orbit = new OrbitControls(camera, canvas);
  orbit.enableDamping = true;

  const transform = new TransformControls(camera, canvas);
  scene.add(transform);
  transform.addEventListener("dragging-changed", (e)=> orbit.enabled = !e.value);

  // Post
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  const bloomPass = new UnrealBloomPass(new THREE.Vector2(1024,1024), 0.45, 0.75, 0.85);
  composer.addPass(bloomPass);

  const fxaaPass = new ShaderPass(FXAAShader);
  composer.addPass(fxaaPass);

  const ChromAberrationShader = {
    uniforms: { tDiffuse:{value:null}, uAmount:{value:0.0018}, uAngle:{value:0.0} },
    vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
    fragmentShader:`
      uniform sampler2D tDiffuse; uniform float uAmount; uniform float uAngle; varying vec2 vUv;
      void main(){
        vec2 dir=vec2(cos(uAngle),sin(uAngle)); vec2 off=dir*uAmount;
        float r=texture2D(tDiffuse,vUv+off).r; float g=texture2D(tDiffuse,vUv).g; float b=texture2D(tDiffuse,vUv-off).b;
        gl_FragColor=vec4(r,g,b,1.0);
      }`
  };
  const caPass = new ShaderPass(ChromAberrationShader);
  composer.addPass(caPass);

  const GrainShader = {
    uniforms:{ tDiffuse:{value:null}, uTime:{value:0}, uAmount:{value:0.012}, uScale:{value:1100.0} },
    vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
    fragmentShader:`
      precision highp float;
      uniform sampler2D tDiffuse; uniform float uTime; uniform float uAmount; uniform float uScale; varying vec2 vUv;
      float hash(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
      void main(){
        vec4 c=texture2D(tDiffuse,vUv);
        float n=hash(floor(vUv*uScale)+fract(uTime)*100.0)-0.5;
        c.rgb += n*uAmount;
        gl_FragColor=vec4(c.rgb,1.0);
      }`
  };
  const grainPass = new ShaderPass(GrainShader);
  composer.addPass(grainPass);

  // Materials
  function makeChrome(){ return new THREE.MeshPhysicalMaterial({ color:0xffffff, metalness:1.0, roughness:0.08, clearcoat:1.0, clearcoatRoughness:0.08, envMapIntensity:1.6 });}
  function makeGlass(){ return new THREE.MeshPhysicalMaterial({ color:0xffffff, metalness:0.0, roughness:0.06, transmission:1.0, thickness:0.7, ior:1.35, envMapIntensity:1.6, clearcoat:1.0, clearcoatRoughness:0.06 });}
  function makeIridescent(){ const m=makeGlass(); m.iridescence=1.0; m.iridescenceIOR=1.3; m.iridescenceThicknessRange=[140,520]; m.roughness=0.07; return m; }

  const liquid = { enabled: 1, distortion: 0.28, scale: 3.6, speed: 0.35 };
  function makeLiquidGlassMaterial(){
    const m = new THREE.MeshPhysicalMaterial({
      color:0xffffff, metalness:0.0, roughness:0.08,
      transmission:1.0, thickness:0.35, ior:1.42,
      envMapIntensity:1.7, clearcoat:1.0, clearcoatRoughness:0.08,
      iridescence:0.65, iridescenceIOR:1.3, iridescenceThicknessRange:[120,420],
    });
    m.onBeforeCompile = (shader)=>{
      shader.uniforms.uTime = { value:0 };
      shader.uniforms.uLiquidEnabled = { value: liquid.enabled };
      shader.uniforms.uLiquidDist = { value: liquid.distortion };
      shader.uniforms.uLiquidScale = { value: liquid.scale };
      shader.uniforms.uLiquidSpeed = { value: liquid.speed };
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <normal_fragment_maps>",
        `
        #include <normal_fragment_maps>
        if(uLiquidEnabled > 0.5){
          vec2 uv = vUv * uLiquidScale;
          float t = uTime * uLiquidSpeed;
          float n = sin(uv.x*2.2 + t) * cos(uv.y*2.0 - t*1.1);
          float n2 = sin((uv.x+uv.y)*1.7 - t*0.9);
          float amt = (n*0.6 + n2*0.4) * uLiquidDist;
          normal = normalize(normal + vec3(amt, -amt, amt*0.6));
        }`
      );
      m.userData._shader = shader;
    };
    m.needsUpdate = true;
    return m;
  }

  // ---- Text sprite (NO external libs) ----
  function drawRoundedRect(ctx,x,y,w,h,r){
    const rr = Math.max(0, Math.min(r, Math.min(w,h)*0.5));
    ctx.beginPath();
    ctx.moveTo(x+rr,y);
    ctx.arcTo(x+w,y,x+w,y+h,rr);
    ctx.arcTo(x+w,y+h,x,y+h,rr);
    ctx.arcTo(x,y+h,x,y,rr);
    ctx.arcTo(x,y,x+w,y,rr);
    ctx.closePath();
  }

  function createTextSprite(opts){
    const o = {
      text: opts?.text ?? "Liquid Glass",
      color: opts?.color ?? "#ffffff",
      fontPx: opts?.fontPx ?? 64,
      padding: opts?.padding ?? 36,
      radius: opts?.radius ?? 44,
      bgAlpha: opts?.bgAlpha ?? 0.0
    };

    const cnv = document.createElement("canvas");
    const ctx = cnv.getContext("2d");

    function redraw(){
      const font = `600 ${o.fontPx}px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial`;
      ctx.font = font;
      const metrics = ctx.measureText(o.text);
      const textW = Math.ceil(metrics.width);
      const textH = Math.ceil(o.fontPx * 1.2);

      cnv.width = textW + o.padding*2;
      cnv.height = textH + o.padding*2;

      ctx.clearRect(0,0,cnv.width,cnv.height);
      ctx.font = font;
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";

      if(o.bgAlpha > 0){
        ctx.save();
        ctx.globalAlpha = o.bgAlpha;
        ctx.fillStyle = "#000000";
        drawRoundedRect(ctx, 0, 0, cnv.width, cnv.height, o.radius);
        ctx.fill();
        ctx.restore();
      }

      ctx.fillStyle = o.color;
      ctx.fillText(o.text, cnv.width/2, cnv.height/2);
      texture.needsUpdate = true;

      // escala del sprite (mundo) basada en tamaño del canvas
      const aspect = cnv.width / cnv.height;
      sprite.scale.set(1.6*aspect, 1.6, 1);
    }

    const texture = new THREE.CanvasTexture(cnv);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const mat = new THREE.SpriteMaterial({ map: texture, transparent: true });
    const sprite = new THREE.Sprite(mat);

    sprite.name = "Text";
    sprite.userData._rootSelectable = true;
    sprite.userData.visible = true;
    sprite.userData.locked = false;
    sprite.userData._isTextSprite = true;

    sprite.userData._textState = o;
    sprite.userData._redraw = redraw;

    redraw();
    return sprite;
  }

  // Selection + layers
  let selected=null, soloTarget=null;
  let paused=false, frozenTime=0;
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();

  function getSelectableRoots(){ return scene.children.filter(o=>o.userData?._rootSelectable); }
  function isInTransformGizmo(object){ let o=object; while(o){ if(o===transform) return true; o=o.parent; } return false; }

  function setSelected(obj){
    selected=obj; transform.detach();
    if(obj && !obj.userData?.locked) transform.attach(obj);
    selName.textContent = obj ? (obj.name || obj.type) : "—";
    refreshAllUI(); refreshLayers();
  }

  canvas.addEventListener("pointerdown",(e)=>{
    if(transform.dragging) return;
    if(e.shiftKey) return;

    const rect=canvas.getBoundingClientRect();
    mouse.x=((e.clientX-rect.left)/rect.width)*2-1;
    mouse.y=-(((e.clientY-rect.top)/rect.height)*2-1);
    raycaster.setFromCamera(mouse,camera);

    const hits = raycaster.intersectObjects(scene.children,true).filter(h=>{
      const o=h.object;
      return o && (o.isMesh || o.isSprite) && !o.userData?._neverSelect && !isInTransformGizmo(o);
    });

    if(hits.length){
      let o=hits[0].object;
      while(o.parent && o.parent!==scene && !o.userData._rootSelectable) o=o.parent;
      setSelected(o);
    }else{
      soloTarget=null; applySolo(); setSelected(null);
    }
  });

  window.addEventListener("keydown",(e)=>{
    if(e.key==="w"||e.key==="W") transform.setMode("translate");
    if(e.key==="e"||e.key==="E") transform.setMode("rotate");
    if(e.key==="r"||e.key==="R") transform.setMode("scale");
    if(e.key==="Delete") deleteSelected();
    if(e.key===" "){ e.preventDefault(); togglePause(); }
  });

  function applyVisibility(){ for(const o of getSelectableRoots()) o.visible = (o.userData.visible !== false); }
  function applySolo(){
    if(!soloTarget){ for(const o of getSelectableRoots()) o.visible=(o.userData.visible!==false); return; }
    for(const o of getSelectableRoots()) o.visible = (o===soloTarget) && (o.userData.visible!==false);
  }

  function toggleLock(obj){
    obj.userData.locked = !obj.userData.locked;
    if(selected===obj){
      transform.detach();
      if(!obj.userData.locked) transform.attach(obj);
    }
    refreshLayers();
  }

  function refreshLayers(){
    layersEl.innerHTML="";
    const roots=getSelectableRoots();
    if(!roots.length){ layersEl.innerHTML=`<div class="hint">No objects.</div>`; return; }
    for(const o of roots){
      const row=document.createElement("div");
      row.className="layer"+(selected===o?" selected":"");
      const name=document.createElement("input");
      name.className="name";
      name.value=o.name||o.type||"Object";
      name.addEventListener("change",()=>{ o.name=name.value.trim()||o.name; if(selected===o) selName.textContent=o.name; });

      const eye=document.createElement("button");
      eye.className="iconbtn"+((o.userData.visible!==false)?" active":"");
      eye.textContent="👁";
      eye.onclick=(ev)=>{ ev.stopPropagation(); o.userData.visible = !(o.userData.visible!==false); applyVisibility(); applySolo(); refreshLayers(); };

      const lock=document.createElement("button");
      lock.className="iconbtn"+(o.userData.locked?" active":"");
      lock.textContent="🔒";
      lock.onclick=(ev)=>{ ev.stopPropagation(); toggleLock(o); };

      const pin=document.createElement("button");
      pin.className="iconbtn"+((soloTarget===o)?" active":"");
      pin.textContent="🧷";
      pin.onclick=(ev)=>{ ev.stopPropagation(); soloTarget=(soloTarget===o)?null:o; applySolo(); refreshLayers(); };

      row.onclick=()=>setSelected(o);
      row.append(name,eye,lock,pin);
      layersEl.appendChild(row);
    }
  }

  function addSlider(container,{label,min,max,step,get,set,fmt=(v)=>v.toFixed(2)}){
    const wrap=document.createElement("div"); wrap.className="slider";
    const meta=document.createElement("div"); meta.className="meta";
    const k=document.createElement("div"); k.className="k"; k.textContent=label;
    const v=document.createElement("div"); v.className="v"; v.textContent=fmt(get());
    meta.append(k,v);
    const r=document.createElement("input");
    r.type="range"; r.min=min; r.max=max; r.step=step; r.value=get();
    r.oninput=()=>{ set(parseFloat(r.value)); v.textContent=fmt(get()); };
    wrap.append(meta,r);
    container.appendChild(wrap);
  }

  function firstPhysicalMaterial(obj){
    if(!obj) return null;
    if(obj instanceof MarchingCubes && obj.material?.isMeshPhysicalMaterial) return obj.material;
    let found=null;
    obj.traverse?.((n)=>{
      if(found) return;
      if(n.isMesh){
        const m=Array.isArray(n.material)?n.material[0]:n.material;
        if(m && m.isMeshPhysicalMaterial) found=m;
      }
    });
    return found;
  }

  function refreshMaterialUI(){
    slidersMaterial.innerHTML="";
    const m=firstPhysicalMaterial(selected);
    if(!m){ slidersMaterial.innerHTML=`<div class="hint">Seleccioná un objeto con material editable.</div>`; return; }
    matColorEl.value="#"+m.color.getHexString();
    emColorEl.value="#"+(m.emissive?m.emissive.getHexString():"000000");

    addSlider(slidersMaterial,{label:"Env Intensity",min:0,max:3,step:0.01,get:()=>m.envMapIntensity??1,set:v=>{m.envMapIntensity=v;m.needsUpdate=true;}});
    addSlider(slidersMaterial,{label:"Metalness",min:0,max:1,step:0.01,get:()=>m.metalness??0,set:v=>{m.metalness=v;m.needsUpdate=true;}});
    addSlider(slidersMaterial,{label:"Roughness",min:0,max:1,step:0.01,get:()=>m.roughness??0.3,set:v=>{m.roughness=v;m.needsUpdate=true;}});
    addSlider(slidersMaterial,{label:"Transmission",min:0,max:1,step:0.01,get:()=>m.transmission??0,set:v=>{m.transmission=v;m.needsUpdate=true;}});
    addSlider(slidersMaterial,{label:"Thickness",min:0,max:2,step:0.01,get:()=>m.thickness??0,set:v=>{m.thickness=v;m.needsUpdate=true;}});
    addSlider(slidersMaterial,{label:"IOR",min:1,max:1.8,step:0.001,get:()=>m.ior??1.35,set:v=>{m.ior=v;m.needsUpdate=true;},fmt:v=>v.toFixed(3)});

    if(m.userData?._shader){
      addSlider(slidersMaterial,{label:"Liquid Distortion",min:0,max:0.8,step:0.01,get:()=>liquid.distortion,set:v=>{liquid.distortion=v;}});
      addSlider(slidersMaterial,{label:"Liquid Scale",min:0.5,max:10,step:0.01,get:()=>liquid.scale,set:v=>{liquid.scale=v;}});
      addSlider(slidersMaterial,{label:"Liquid Speed",min:0,max:3,step:0.01,get:()=>liquid.speed,set:v=>{liquid.speed=v;}});
    }
  }

  matColorEl.oninput=()=>{
    const m=firstPhysicalMaterial(selected); if(!m) return;
    m.color.set(matColorEl.value); m.needsUpdate=true;
  };
  emColorEl.oninput=()=>{
    const m=firstPhysicalMaterial(selected); if(!m || !m.emissive) return;
    m.emissive.set(emColorEl.value); m.needsUpdate=true;
  };

  function refreshTextUI(){
    slidersText.innerHTML="";
    if(!(selected && selected.userData?._isTextSprite)){
      slidersText.innerHTML=`<div class="hint">Seleccioná un Text para editar.</div>`;
      return;
    }
    const st = selected.userData._textState;

    textValueEl.value = st.text;
    textColorEl.value = st.color;

    addSlider(slidersText,{label:"Text Size",min:18,max:140,step:1,
      get:()=>st.fontPx,set:v=>{st.fontPx=v; selected.userData._redraw();},fmt:v=>Math.round(v)+""});

    addSlider(slidersText,{label:"Padding",min:0,max:90,step:1,
      get:()=>st.padding,set:v=>{st.padding=v; selected.userData._redraw();},fmt:v=>Math.round(v)+""});

    addSlider(slidersText,{label:"Radius",min:0,max:120,step:1,
      get:()=>st.radius,set:v=>{st.radius=v; selected.userData._redraw();},fmt:v=>Math.round(v)+""});

    addSlider(slidersText,{label:"BG Alpha",min:0,max:0.9,step:0.01,
      get:()=>st.bgAlpha,set:v=>{st.bgAlpha=v; selected.userData._redraw();},fmt:v=>v.toFixed(2)});
  }

  textValueEl.oninput=()=>{
    if(selected?.userData?._isTextSprite){
      selected.userData._textState.text = textValueEl.value;
      selected.userData._redraw();
    }
  };
  textColorEl.oninput=()=>{
    if(selected?.userData?._isTextSprite){
      selected.userData._textState.color = textColorEl.value;
      selected.userData._redraw();
    }
  };

  function refreshPostUI(){
    slidersPost.innerHTML="";
    addSlider(slidersPost,{label:"Bloom Strength",min:0,max:2.5,step:0.01,get:()=>bloomPass.strength,set:v=>bloomPass.strength=v});
    addSlider(slidersPost,{label:"Bloom Radius",min:0,max:1.5,step:0.01,get:()=>bloomPass.radius,set:v=>bloomPass.radius=v});
    addSlider(slidersPost,{label:"Chromatic",min:0,max:0.01,step:0.0001,get:()=>caPass.uniforms.uAmount.value,set:v=>caPass.uniforms.uAmount.value=v,fmt:v=>v.toFixed(4)});
    addSlider(slidersPost,{label:"Grain",min:0,max:0.1,step:0.001,get:()=>grainPass.uniforms.uAmount.value,set:v=>grainPass.uniforms.uAmount.value=v,fmt:v=>v.toFixed(3)});
  }

  function refreshAllUI(){
    refreshMaterialUI();
    refreshTextUI();
    refreshPostUI();
    applyBG();
  }

  function applyBG(){
    scene.background = new THREE.Color(bgColorEl.value);
    ground.material.color.set(bgColorEl.value);

    const ac = new THREE.Color(accentColorEl.value);
    keyL.color = ac.clone().lerp(new THREE.Color(0xffffff), 0.6);
    fillL.color = ac.clone().lerp(new THREE.Color(0xffffff), 0.75);

    keyL.intensity = 1.4;
    fillL.intensity = 0.7;
    ambL.intensity = 0.25;
  }
  bgColorEl.oninput=applyBG;
  accentColorEl.oninput=applyBG;

  // Metaballs
  function randomBalls(count=6){
    const balls=[];
    for(let i=0;i<count;i++){
      balls.push({ x:0.25+Math.random()*0.5, y:0.25+Math.random()*0.5, z:0.25+Math.random()*0.5, r:0.34+Math.random()*0.34 });
    }
    return balls;
  }
  function addMetaballs(){
    const mat = makeIridescent();
    const mc = new MarchingCubes(64, mat, true, true);
    mc.scale.set(1.35,1.35,1.35);
    mc.name="Metaballs";
    mc.userData._rootSelectable=true;
    mc.userData.visible=true;
    mc.userData.locked=false;
    mc.isolation=70;
    mc.userData.balls=randomBalls(6);
    scene.add(mc);
    setSelected(mc);
    refreshLayers();
    return mc;
  }
  function reseedMetaballs(){
    if(selected instanceof MarchingCubes){
      selected.userData.balls = randomBalls(6);
    }
  }

  // Glass card + text
  function roundedRectShape(w,h,r){
    const x=-w/2,y=-h/2;
    const s=new THREE.Shape();
    s.moveTo(x+r,y);
    s.lineTo(x+w-r,y);
    s.quadraticCurveTo(x+w,y,x+w,y+r);
    s.lineTo(x+w,y+h-r);
    s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    s.lineTo(x+r,y+h);
    s.quadraticCurveTo(x,y+h,x,y+h-r);
    s.lineTo(x,y+r);
    s.quadraticCurveTo(x,y,x+r,y);
    return s;
  }

  function addGlassCard(){
    const geo=new THREE.ShapeGeometry(roundedRectShape(2.0,0.8,0.2),64);
    const mat=makeLiquidGlassMaterial();
    const card=new THREE.Mesh(geo,mat);
    card.position.set(0,0.15,0);
    card.rotation.x=-0.08;
    card.name="GlassCard";
    card.userData._rootSelectable=true;
    card.userData.visible=true;
    card.userData.locked=false;
    scene.add(card);

    // text sprite (nativo)
    const t = createTextSprite({
      text: textValueEl.value || "Liquid Glass",
      color: textColorEl.value || "#ffffff",
      fontPx: 74,
      padding: 46,
      radius: 56,
      bgAlpha: 0.0
    });
    t.position.copy(card.position).add(new THREE.Vector3(0,0.03,0.06));
    t.name = "Text";
    scene.add(t);

    setSelected(card);
    refreshLayers();
    return card;
  }

  function addText(){
    const t = createTextSprite({
      text: textValueEl.value || "Liquid Glass",
      color: textColorEl.value || "#ffffff",
      fontPx: 78,
      padding: 48,
      radius: 60,
      bgAlpha: 0.0
    });
    t.position.set(0,0.35,0);
    t.name="Text";
    scene.add(t);
    setSelected(t);
    refreshLayers();
    return t;
  }

  // Material presets
  function applyMaterialPreset(presetFn){
    if(!selected) return;
    if(selected instanceof MarchingCubes){
      selected.material?.dispose?.();
      selected.material = presetFn();
      refreshMaterialUI();
      return;
    }
    if(selected.userData?._isTextSprite) return;
    selected.traverse?.((n)=>{
      if(n.isMesh){
        n.material?.dispose?.();
        n.material = presetFn();
      }
    });
    refreshMaterialUI();
  }

  // Import GLB
  const loader = new GLTFLoader();
  const fileGlb = document.getElementById("fileGlb");
  fileGlb.addEventListener("change", ()=>{
    const f=fileGlb.files?.[0]; if(!f) return;
    const url=URL.createObjectURL(f);
    loader.load(url,(gltf)=>{
      URL.revokeObjectURL(url);
      const root=gltf.scene;
      root.name=f.name.replace(/\.(glb|gltf)$/i,"");
      root.userData._rootSelectable=true;
      root.userData.visible=true;
      root.userData.locked=false;
      scene.add(root);
      setSelected(root);
      frameSelected();
      refreshLayers();
    },undefined,(err)=>{ console.error(err); alert("No se pudo cargar GLB/GLTF."); });
  });

  // Frame
  function frameSelected(){
    if(!selected) return;
    const box=new THREE.Box3().setFromObject(selected);
    const size=box.getSize(new THREE.Vector3()).length();
    const center=box.getCenter(new THREE.Vector3());
    orbit.target.copy(center);
    camera.position.copy(center).add(new THREE.Vector3(1,0.6,1).normalize().multiplyScalar(Math.max(2.0,size*1.2)));
    camera.near=Math.max(0.01,size/100);
    camera.far=Math.max(80,size*30);
    camera.updateProjectionMatrix();
  }

  // Delete
  function deleteSelected(){
    if(!selected) return;
    transform.detach();
    scene.remove(selected);
    selected=null;
    selName.textContent="—";
    refreshAllUI();
    refreshLayers();
  }

  // Pause
  const clock = new THREE.Clock();
  function togglePause(){
    paused=!paused;
    btnPlayPause.textContent = paused ? "Play" : "Pause";
    if(paused) frozenTime = clock.getElapsedTime();
  }

  // Resize
  function resize(){
    const w=canvas.clientWidth, h=canvas.clientHeight;
    renderer.setSize(w,h,false);
    camera.aspect=w/h; camera.updateProjectionMatrix();
    composer.setSize(w,h);
    fxaaPass.material.uniforms["resolution"].value.set(
      1/(w*renderer.getPixelRatio()),
      1/(h*renderer.getPixelRatio())
    );
    statusText.textContent=`WebGL: OK | ${w}×${h}`;
  }
  window.addEventListener("resize", resize);
  resize();

  // Export PNG / Video
  document.getElementById("btnPng").onclick=()=>{
    const a=document.createElement("a");
    a.download="eter-liquid.png";
    a.href=canvas.toDataURL("image/png");
    a.click();
  };

  let mediaRecorder=null, chunks=[];
  const btnRec=document.getElementById("btnRec");
  const btnStop=document.getElementById("btnStop");
  function startRecording(){
    const stream=canvas.captureStream(60);
    let mime="video/webm;codecs=vp9";
    if(!MediaRecorder.isTypeSupported(mime)) mime="video/webm;codecs=vp8";
    mediaRecorder=new MediaRecorder(stream,{mimeType:mime});
    chunks=[];
    mediaRecorder.ondataavailable=(e)=>{ if(e.data.size>0) chunks.push(e.data); };
    mediaRecorder.onstop=()=>{
      const blob=new Blob(chunks,{type:"video/webm"});
      const url=URL.createObjectURL(blob);
      const a=document.createElement("a");
      a.href=url; a.download="eter-liquid.webm"; a.click();
      setTimeout(()=>URL.revokeObjectURL(url), 5000);
    };
    mediaRecorder.start();
  }
  btnRec.onclick=()=>{ startRecording(); btnRec.disabled=true; btnStop.disabled=false; };
  btnStop.onclick=()=>{ if(mediaRecorder && mediaRecorder.state!=="inactive") mediaRecorder.stop(); btnRec.disabled=false; btnStop.disabled=true; };

  // Mouse tweak Shift+drag
  let tweaking=false, lastX=0,lastY=0;
  canvas.addEventListener("pointerdown",(e)=>{
    if(!e.shiftKey) return;
    tweaking=true; lastX=e.clientX; lastY=e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointerup",(e)=>{ tweaking=false; try{canvas.releasePointerCapture(e.pointerId);}catch{} });
  canvas.addEventListener("pointermove",(e)=>{
    if(!tweaking) return;
    const dx=(e.clientX-lastX)/260, dy=(e.clientY-lastY)/260;
    lastX=e.clientX; lastY=e.clientY;

    const m=firstPhysicalMaterial(selected);
    if(m){
      m.roughness = THREE.MathUtils.clamp((m.roughness??0.3)+dx,0,1);
      m.transmission = THREE.MathUtils.clamp((m.transmission??0)-dy,0,1);
      m.needsUpdate=true;
      refreshMaterialUI();
    }else{
      bloomPass.strength = THREE.MathUtils.clamp(bloomPass.strength+dx,0,2.5);
      caPass.uniforms.uAmount.value = THREE.MathUtils.clamp(caPass.uniforms.uAmount.value-dy*0.002,0,0.01);
      refreshPostUI();
    }
  });

  // UI hooks
  document.getElementById("btnAddMetaballs").onclick=addMetaballs;
  document.getElementById("btnNewMeta").onclick=reseedMetaballs;
  document.getElementById("btnAddGlassCard").onclick=addGlassCard;
  document.getElementById("btnAddText").onclick=addText;
  document.getElementById("btnDelete").onclick=deleteSelected;
  document.getElementById("btnFrame").onclick=frameSelected;
  document.getElementById("btnPlayPause").onclick=togglePause;

  document.getElementById("matGlass").onclick=()=>applyMaterialPreset(makeGlass);
  document.getElementById("matIridescent").onclick=()=>applyMaterialPreset(makeIridescent);
  document.getElementById("matChrome").onclick=()=>applyMaterialPreset(makeChrome);

  // Init
  applyBG();
  addMetaballs();
  addGlassCard();
  refreshLayers();
  refreshAllUI();
  frameSelected();

  // Loop
  function updateLiquidUniforms(t){
    scene.traverse((n)=>{
      if(n.isMesh){
        const sh=n.material?.userData?._shader;
        if(sh){
          sh.uniforms.uTime.value=t;
          sh.uniforms.uLiquidEnabled.value=liquid.enabled;
          sh.uniforms.uLiquidDist.value=liquid.distortion;
          sh.uniforms.uLiquidScale.value=liquid.scale;
          sh.uniforms.uLiquidSpeed.value=liquid.speed;
        }
      }
    });
  }
  function updateMetaballs(t){
    if(paused) return;
    scene.traverse((o)=>{
      if(o instanceof MarchingCubes){
        const tt=t*0.35;
        o.reset();
        const balls=o.userData.balls||[];
        for(let i=0;i<balls.length;i++){
          const b=balls[i];
          const x=b.x+0.08*Math.sin(tt+i*1.3);
          const y=b.y+0.08*Math.cos(tt*1.1+i*1.7);
          const z=b.z+0.08*Math.sin(tt*0.9+i*2.1);
          o.addBall(x,y,z,b.r,12);
        }
        o.update();
      }
    });
  }

  function loop(){
    orbit.update();
    const t = paused ? frozenTime : clock.getElapsedTime();
    grainPass.uniforms.uTime.value=t;
    updateLiquidUniforms(t);
    updateMetaballs(t);
    composer.render();
    requestAnimationFrame(loop);
  }
  loop();
