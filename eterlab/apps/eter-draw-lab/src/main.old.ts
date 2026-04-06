// @ts-nocheck
import * as THREE from "three";
  import { OrbitControls } from "three/addons/controls/OrbitControls.js";
  import { TransformControls } from "three/addons/controls/TransformControls.js";
  import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
  import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
  import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
  import { BokehPass } from "three/addons/postprocessing/BokehPass.js";
  import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
  import { FXAAShader } from "three/addons/shaders/FXAAShader.js";
  import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

  // DOM
  const canvas = document.getElementById("c");
  const overlay = document.getElementById("drawOverlay");
  const statusText = document.getElementById("statusText");
  const layersEl = document.getElementById("layers");
  const selName = document.getElementById("selName");
  const toolModePill = document.getElementById("toolModePill");

  const bgColorEl = document.getElementById("bgColor");
  const matColorEl = document.getElementById("matColor");
  const slidersMat = document.getElementById("slidersMat");
  const slidersDof = document.getElementById("slidersDof");
  const slidersLight = document.getElementById("slidersLight");
  const slidersExtrude = document.getElementById("slidersExtrude");
  const slidersSmooth = document.getElementById("slidersSmooth");
  const smoothOnEl = document.getElementById("smoothOn");

  const presetListEl = document.getElementById("presetList");
  const fileImportPreset = document.getElementById("fileImportPreset");

  // Renderer (quality)
  const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:false, preserveDrawingBuffer:true, powerPreference:"high-performance" });
  renderer.setPixelRatio(Math.min(2.5, window.devicePixelRatio || 1));
  renderer.setSize(1,1,false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bgColorEl.value);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 500);
  camera.position.set(2.6, 1.6, 3.3);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

  // Lights (studio)
  const key = new THREE.DirectionalLight(0xffffff, 2.0);
  key.position.set(3.5, 4.5, 2.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048,2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 30;
  key.shadow.camera.left = -8;
  key.shadow.camera.right = 8;
  key.shadow.camera.top = 8;
  key.shadow.camera.bottom = -8;

  const fill = new THREE.DirectionalLight(0xffffff, 0.9);
  fill.position.set(-3.5, 2.2, -2.2);

  const rim = new THREE.DirectionalLight(0xffffff, 0.8);
  rim.position.set(0.0, 3.5, -4.5);

  const amb = new THREE.AmbientLight(0xffffff, 0.12);

  scene.add(key, fill, rim, amb);

  // Shadow catcher
  const shadowCatcherMat = new THREE.ShadowMaterial({ opacity: 0.55 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40,40), shadowCatcherMat);
  floor.rotation.x = -Math.PI/2;
  floor.position.y = -1.1;
  floor.receiveShadow = true;
  floor.name = "ShadowCatcher";
  floor.userData._neverSelect = true;
  scene.add(floor);

  // Back plate
  const backPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 20),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 })
  );
  backPlate.position.set(0, 5, -10);
  backPlate.userData._neverSelect = true;
  scene.add(backPlate);

  // Controls
  const orbit = new OrbitControls(camera, canvas);
  orbit.enableDamping = true;

  const transform = new TransformControls(camera, canvas);
  scene.add(transform);
  transform.addEventListener("dragging-changed", (e)=> orbit.enabled = !e.value);

  // Post
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  const dof = { focus: 7.0, aperture: 0.0022, maxblur: 0.008 };
  const bokehPass = new BokehPass(scene, camera, {
    focus: dof.focus,
    aperture: dof.aperture,
    maxblur: dof.maxblur
  });
  composer.addPass(bokehPass);

  const fxaaPass = new ShaderPass(FXAAShader);
  composer.addPass(fxaaPass);

  // ---------- UI helpers ----------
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

  // ---------- Selection / Layers ----------
  let selected=null, soloTarget=null;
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

  function applySolo(){
    if(!soloTarget){
      for(const o of getSelectableRoots()) o.visible = (o.userData.visible !== false);
      return;
    }
    for(const o of getSelectableRoots()) o.visible = (o===soloTarget) && (o.userData.visible !== false);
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
      eye.onclick=(ev)=>{ ev.stopPropagation(); o.userData.visible = !(o.userData.visible!==false); applySolo(); refreshLayers(); };

      const lock=document.createElement("button");
      lock.className="iconbtn"+(o.userData.locked?" active":"");
      lock.textContent="🔒";
      lock.onclick=(ev)=>{ ev.stopPropagation(); o.userData.locked = !o.userData.locked; if(selected===o){ transform.detach(); if(!o.userData.locked) transform.attach(o); } refreshLayers(); };

      const pin=document.createElement("button");
      pin.className="iconbtn"+((soloTarget===o)?" active":"");
      pin.textContent="🧷";
      pin.onclick=(ev)=>{ ev.stopPropagation(); soloTarget=(soloTarget===o)?null:o; applySolo(); refreshLayers(); };

      row.onclick=()=>setSelected(o);
      row.append(name,eye,lock,pin);
      layersEl.appendChild(row);
    }
  }

  // Picking (disabled in draw/edit)
  let toolMode = "select"; // select | draw | edit
  function setToolMode(mode){
    toolMode = mode;
    toolModePill.textContent = "mode: " + mode;
    overlay.style.pointerEvents = (mode==="draw" || mode==="edit") ? "auto" : "none";
    if(mode==="select"){
      clearOverlay();
      dragPointIndex = -1;
    }
    drawOverlayAll();
  }

  function onPickPointerDown(e){
    if(toolMode !== "select") return;
    if(transform.dragging) return;

    const rect=canvas.getBoundingClientRect();
    mouse.x=((e.clientX-rect.left)/rect.width)*2-1;
    mouse.y=-(((e.clientY-rect.top)/rect.height)*2-1);
    raycaster.setFromCamera(mouse,camera);

    const hits=raycaster.intersectObjects(scene.children,true).filter(h=>{
      const o=h.object;
      return o && (o.isMesh) && !o.userData?._neverSelect && !isInTransformGizmo(o);
    });

    if(hits.length){
      let o=hits[0].object;
      while(o.parent && o.parent!==scene && !o.userData._rootSelectable) o=o.parent;
      setSelected(o);
    }else{
      soloTarget=null; applySolo(); setSelected(null);
    }
  }
  canvas.addEventListener("pointerdown", onPickPointerDown);

  window.addEventListener("keydown",(e)=>{
    if(e.key==="w"||e.key==="W") transform.setMode("translate");
    if(e.key==="e"||e.key==="E") transform.setMode("rotate");
    if(e.key==="r"||e.key==="R") transform.setMode("scale");
    if(e.key==="Delete") deleteSelected();
    if(e.key==="Escape") setToolMode("select");
  });

  function deleteSelected(){
    if(!selected) return;
    transform.detach();
    scene.remove(selected);
    selected=null;
    selName.textContent="—";
    refreshAllUI();
    refreshLayers();
  }

  // ---------- Materials ----------
  function matRobotClean(){
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(matColorEl.value),
      metalness: 0.08,
      roughness: 0.35,
      clearcoat: 0.35,
      clearcoatRoughness: 0.25,
      envMapIntensity: 1.2
    });
  }
  function matGlass(){
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(matColorEl.value),
      metalness: 0.0,
      roughness: 0.08,
      transmission: 1.0,
      thickness: 0.7,
      ior: 1.45,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.5
    });
  }
  function matChrome(){
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(matColorEl.value),
      metalness: 1.0,
      roughness: 0.07,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.6
    });
  }

  function firstPhysicalMaterial(obj){
    if(!obj) return null;
    let found=null;
    obj.traverse?.((n)=>{
      if(found) return;
      if(n.isMesh){
        const m = Array.isArray(n.material) ? n.material[0] : n.material;
        if(m && m.isMeshPhysicalMaterial) found=m;
      }
    });
    return found;
  }

  function applyMaterialPreset(presetFn){
    if(!selected) return;
    selected.traverse?.((n)=>{
      if(n.isMesh){
        n.material?.dispose?.();
        n.material = presetFn();
        n.castShadow = true;
        n.receiveShadow = false;
      }
    });
    refreshAllUI();
  }

  function refreshMaterialUI(){
    slidersMat.innerHTML="";
    const m=firstPhysicalMaterial(selected);
    if(!m){ slidersMat.innerHTML=`<div class="hint">Seleccioná un mesh para editar material.</div>`; return; }

    matColorEl.value = "#"+m.color.getHexString();

    addSlider(slidersMat,{label:"Env Intensity",min:0,max:3,step:0.01,get:()=>m.envMapIntensity??1,set:v=>{m.envMapIntensity=v;m.needsUpdate=true;}});
    addSlider(slidersMat,{label:"Metalness",min:0,max:1,step:0.01,get:()=>m.metalness??0,set:v=>{m.metalness=v;m.needsUpdate=true;}});
    addSlider(slidersMat,{label:"Roughness",min:0,max:1,step:0.01,get:()=>m.roughness??0.3,set:v=>{m.roughness=v;m.needsUpdate=true;}});
    addSlider(slidersMat,{label:"Clearcoat",min:0,max:1,step:0.01,get:()=>m.clearcoat??0,set:v=>{m.clearcoat=v;m.needsUpdate=true;}});
    addSlider(slidersMat,{label:"Transmission",min:0,max:1,step:0.01,get:()=>m.transmission??0,set:v=>{m.transmission=v;m.needsUpdate=true;}});
    addSlider(slidersMat,{label:"Thickness",min:0,max:2,step:0.01,get:()=>m.thickness??0,set:v=>{m.thickness=v;m.needsUpdate=true;}});
    addSlider(slidersMat,{label:"IOR",min:1,max:1.8,step:0.001,get:()=>m.ior??1.45,set:v=>{m.ior=v;m.needsUpdate=true;},fmt:v=>v.toFixed(3)});
  }

  matColorEl.addEventListener("input", ()=>{
    const m=firstPhysicalMaterial(selected);
    if(!m) return;
    m.color.set(matColorEl.value);
    m.needsUpdate=true;
  });

  // ---------- Render UI ----------
  bgColorEl.addEventListener("input", ()=>{
    scene.background = new THREE.Color(bgColorEl.value);
    backPlate.material.color.set(bgColorEl.value);
  });

  function refreshDofUI(){
    slidersDof.innerHTML="";
    addSlider(slidersDof,{label:"Focus",min:1,max:20,step:0.01,get:()=>dof.focus,set:v=>{dof.focus=v; bokehPass.materialBokeh.uniforms.focus.value=v;}});
    addSlider(slidersDof,{label:"Aperture",min:0.0001,max:0.01,step:0.0001,get:()=>dof.aperture,set:v=>{dof.aperture=v; bokehPass.materialBokeh.uniforms.aperture.value=v;},fmt:v=>v.toFixed(4)});
    addSlider(slidersDof,{label:"Max Blur",min:0.0,max:0.02,step:0.0001,get:()=>dof.maxblur,set:v=>{dof.maxblur=v; bokehPass.materialBokeh.uniforms.maxblur.value=v;},fmt:v=>v.toFixed(4)});
  }

  function refreshLightUI(){
    slidersLight.innerHTML="";
    addSlider(slidersLight,{label:"Key Intensity",min:0,max:6,step:0.01,get:()=>key.intensity,set:v=>key.intensity=v});
    addSlider(slidersLight,{label:"Fill Intensity",min:0,max:4,step:0.01,get:()=>fill.intensity,set:v=>fill.intensity=v});
    addSlider(slidersLight,{label:"Rim Intensity",min:0,max:4,step:0.01,get:()=>rim.intensity,set:v=>rim.intensity=v});
    addSlider(slidersLight,{label:"Ambient",min:0,max:1,step:0.01,get:()=>amb.intensity,set:v=>amb.intensity=v});
    addSlider(slidersLight,{label:"Shadow Darkness",min:0,max:1,step:0.01,get:()=>shadowCatcherMat.opacity,set:v=>shadowCatcherMat.opacity=v});
  }

  // ---------- Scene primitives ----------
  function addMesh(mesh){
    mesh.userData._rootSelectable = true;
    mesh.userData.visible = true;
    mesh.userData.locked = false;
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    scene.add(mesh);
    setSelected(mesh);
    refreshLayers();
    frameSelected();
    return mesh;
  }

  function addSphere(){
    const geo = new THREE.SphereGeometry(0.55, 96, 96);
    const mesh = new THREE.Mesh(geo, matRobotClean());
    mesh.position.set(0, -0.2, 0);
    mesh.name = "Sphere";
    mesh.userData._kind = "sphere";
    return addMesh(mesh);
  }

  function addPlane(){
    const geo = new THREE.PlaneGeometry(1.6, 1.0, 1, 1);
    const mesh = new THREE.Mesh(geo, matRobotClean());
    mesh.position.set(0, 0.2, 0);
    mesh.rotation.x = -0.25;
    mesh.name = "Plane";
    mesh.userData._kind = "plane";
    return addMesh(mesh);
  }

  function addBox(){
    const geo = new THREE.BoxGeometry(0.9,0.9,0.9, 1,1,1);
    const mesh = new THREE.Mesh(geo, matRobotClean());
    mesh.position.set(0, -0.1, 0);
    mesh.name = "Box";
    mesh.userData._kind = "box";
    return addMesh(mesh);
  }

  function addTorus(){
    const geo = new THREE.TorusGeometry(0.5, 0.18, 64, 160);
    const mesh = new THREE.Mesh(geo, matRobotClean());
    mesh.position.set(0, 0.1, 0);
    mesh.name = "Torus";
    mesh.userData._kind = "torus";
    return addMesh(mesh);
  }

  function addCapsule(){
    const geo = new THREE.CapsuleGeometry(0.35, 0.9, 16, 64);
    const mesh = new THREE.Mesh(geo, matRobotClean());
    mesh.position.set(0, 0.05, 0);
    mesh.name = "Capsule";
    mesh.userData._kind = "capsule";
    return addMesh(mesh);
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
      root.userData._kind="glb";

      root.traverse((n)=>{
        if(n.isMesh){
          n.castShadow = true;
          n.receiveShadow = false;
          n.material = matRobotClean();
        }
      });

      scene.add(root);
      setSelected(root);
      refreshLayers();
      frameSelected();
    },undefined,(err)=>{ console.error(err); alert("No se pudo cargar GLB/GLTF."); });
  });

  // Frame
  function frameSelected(){
    if(!selected) return;
    const box=new THREE.Box3().setFromObject(selected);
    const size=box.getSize(new THREE.Vector3()).length();
    const center=box.getCenter(new THREE.Vector3());
    orbit.target.copy(center);
    camera.position.copy(center).add(new THREE.Vector3(1,0.7,1).normalize().multiplyScalar(Math.max(2.2,size*1.2)));
    camera.near=Math.max(0.01,size/120);
    camera.far=Math.max(80,size*40);
    camera.updateProjectionMatrix();
  }

  // Export PNG
  document.getElementById("btnPng").onclick=()=>{
    const a=document.createElement("a");
    a.download="eter-studio.png";
    a.href=canvas.toDataURL("image/png");
    a.click();
  };

  // ---------- DRAW / EDIT POINTS / SMOOTH ----------
  const octx = overlay.getContext("2d");

  const draw = {
    points: [],              // overlay pixel points (dpr-scaled)
    closed: true,
    depth: 0.35,
    bevel: 0.06,
    bevelSegments: 3,
    steps: 1,

    smoothEnabled: true,
    smoothTension: 0.2,      // 0..1
    smoothSamples: 140,      // samples along curve
    editPointRadius: 9,      // pick radius in px (dpr scaled)
  };

  let isDrawing=false;
  let dragPointIndex=-1;

  function resizeOverlay(){
    const dpr = (window.devicePixelRatio||1);
    overlay.width = Math.floor(overlay.clientWidth * dpr);
    overlay.height = Math.floor(overlay.clientHeight * dpr);
    octx.setTransform(1,0,0,1,0,0);
  }

  function clearOverlay(){
    octx.clearRect(0,0,overlay.width, overlay.height);
  }

  function drawOverlayAll(){
    clearOverlay();
    if(!draw.points.length) return;

    // stroke fill
    octx.save();
    const dpr=(window.devicePixelRatio||1);
    octx.lineWidth = 3 * dpr;
    octx.strokeStyle = "rgba(0,0,0,0.85)";
    octx.fillStyle = "rgba(0,0,0,0.06)";
    octx.beginPath();
    for(let i=0;i<draw.points.length;i++){
      const p=draw.points[i];
      if(i===0) octx.moveTo(p.x, p.y);
      else octx.lineTo(p.x, p.y);
    }
    if(draw.closed && draw.points.length>2) octx.closePath();
    octx.fill();
    octx.stroke();

    // points
    if(toolMode==="edit"){
      for(let i=0;i<draw.points.length;i++){
        const p=draw.points[i];
        const r = draw.editPointRadius * dpr * 0.65;
        octx.beginPath();
        octx.fillStyle = (i===dragPointIndex) ? "rgba(0,0,0,0.9)" : "rgba(0,0,0,0.75)";
        octx.arc(p.x, p.y, r, 0, Math.PI*2);
        octx.fill();

        octx.beginPath();
        octx.strokeStyle = "rgba(255,255,255,0.9)";
        octx.lineWidth = 2*dpr;
        octx.arc(p.x, p.y, r, 0, Math.PI*2);
        octx.stroke();
      }

      // preview smooth curve
      const curvePts = getSmoothedOverlayPoints();
      if(curvePts.length>2){
        octx.beginPath();
        octx.strokeStyle = "rgba(0,0,0,0.35)";
        octx.lineWidth = 2*dpr;
        for(let i=0;i<curvePts.length;i++){
          const p=curvePts[i];
          if(i===0) octx.moveTo(p.x, p.y);
          else octx.lineTo(p.x, p.y);
        }
        if(draw.closed) octx.closePath();
        octx.stroke();
      }
    }
    octx.restore();
  }

  function overlayPointFromEvent(e){
    const rect=overlay.getBoundingClientRect();
    const dpr=(window.devicePixelRatio||1);
    return {
      x: (e.clientX-rect.left)*dpr,
      y: (e.clientY-rect.top)*dpr
    };
  }

  // Draw mode: add spaced points
  overlay.addEventListener("pointerdown",(e)=>{
    if(toolMode==="draw"){
      isDrawing=true;
      draw.points=[];
      const p=overlayPointFromEvent(e);
      draw.points.push(p);
      drawOverlayAll();
      overlay.setPointerCapture(e.pointerId);
      return;
    }

    if(toolMode==="edit"){
      // pick point
      const p=overlayPointFromEvent(e);
      dragPointIndex = pickPointIndex(p.x, p.y);
      if(dragPointIndex>=0){
        overlay.setPointerCapture(e.pointerId);
        drawOverlayAll();
      }
      return;
    }
  });

  overlay.addEventListener("pointermove",(e)=>{
    if(toolMode==="draw" && isDrawing){
      const p=overlayPointFromEvent(e);
      const last=draw.points[draw.points.length-1];
      const dpr=(window.devicePixelRatio||1);
      const minDist = 3*dpr;
      const dx=p.x-last.x, dy=p.y-last.y;
      if((dx*dx+dy*dy) < (minDist*minDist)) return;
      draw.points.push(p);
      drawOverlayAll();
      return;
    }

    if(toolMode==="edit" && dragPointIndex>=0){
      const p=overlayPointFromEvent(e);
      draw.points[dragPointIndex] = p;
      drawOverlayAll();
      return;
    }
  });

  overlay.addEventListener("pointerup",(e)=>{
    if(toolMode==="draw"){
      isDrawing=false;
      try{ overlay.releasePointerCapture(e.pointerId); }catch{}
      drawOverlayAll();
      return;
    }
    if(toolMode==="edit"){
      if(dragPointIndex>=0){
        try{ overlay.releasePointerCapture(e.pointerId); }catch{}
      }
      dragPointIndex=-1;
      drawOverlayAll();
      return;
    }
  });

  function pickPointIndex(x,y){
    const dpr=(window.devicePixelRatio||1);
    const r = draw.editPointRadius * dpr;
    const r2 = r*r;
    let best=-1;
    let bestD=Infinity;
    for(let i=0;i<draw.points.length;i++){
      const p=draw.points[i];
      const dx=x-p.x, dy=y-p.y;
      const d=dx*dx+dy*dy;
      if(d<r2 && d<bestD){
        bestD=d; best=i;
      }
    }
    return best;
  }

  // Smooth: CatmullRom in overlay space
  function getSmoothedOverlayPoints(){
    if(!draw.smoothEnabled || draw.points.length < 4) return draw.points.slice();

    // Three.js no expone CatmullRomCurve2; usar CatmullRomCurve3 con z=0.
    const pts = draw.points.map(p=>new THREE.Vector3(p.x, p.y, 0));
    const curve = new THREE.CatmullRomCurve3(pts, !!draw.closed, "centripetal", draw.smoothTension);
    const n = Math.max(40, Math.round(draw.smoothSamples));
    const out = [];
    for(let i=0;i<n;i++){
      const t=i/(n-1);
      const v=curve.getPoint(t);
      out.push({x:v.x, y:v.y});
    }
    return out;
  }

  // Extrude: world mapping
  function makeExtrudeMeshFromOverlayPoints(overlayPts){
    if(overlayPts.length < 10) throw new Error("Forma demasiado chica.");

    const w = overlay.width;
    const h = overlay.height;

    const WORLD_SCALE = 2.2;
    const pts2 = overlayPts.map(p=>{
      const nx = (p.x / w) * 2 - 1;
      const ny = -((p.y / h) * 2 - 1);
      return new THREE.Vector2(nx*WORLD_SCALE, ny*WORLD_SCALE);
    });

    // Ensure closed
    if(draw.closed){
      const first=pts2[0], last=pts2[pts2.length-1];
      if(first.distanceTo(last) > 0.0001) pts2.push(first.clone());
    }

    const shape = new THREE.Shape();
    shape.moveTo(pts2[0].x, pts2[0].y);
    for(let i=1;i<pts2.length;i++){
      shape.lineTo(pts2[i].x, pts2[i].y);
    }

    const extrudeSettings = {
      depth: draw.depth,
      bevelEnabled: true,
      bevelThickness: draw.bevel,
      bevelSize: draw.bevel,
      bevelOffset: 0,
      bevelSegments: Math.round(draw.bevelSegments),
      steps: Math.round(draw.steps)
    };

    const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    geo.computeVertexNormals();
    geo.center();

    const mesh = new THREE.Mesh(geo, matRobotClean());
    mesh.name = "DrawMesh";
    mesh.position.set(0, -0.15, 0);
    mesh.userData._kind="drawmesh";
    mesh.userData._draw = {
      points: draw.points.map(p=>({x:p.x, y:p.y})),
      closed: draw.closed,
      smoothEnabled: draw.smoothEnabled,
      smoothTension: draw.smoothTension,
      smoothSamples: draw.smoothSamples,
      depth: draw.depth,
      bevel: draw.bevel,
      bevelSegments: draw.bevelSegments,
      steps: draw.steps
    };

    return mesh;
  }

  function create3DFromCurrentStroke(){
    try{
      const basePts = (draw.smoothEnabled ? getSmoothedOverlayPoints() : draw.points.slice());
      const mesh = makeExtrudeMeshFromOverlayPoints(basePts);
      addMesh(mesh);
      setToolMode("select");
      draw.points=[];
      drawOverlayAll();
    }catch(err){
      console.error(err);
      alert(err?.message || "No se pudo crear la malla.");
    }
  }

  function refreshExtrudeUI(){
    slidersExtrude.innerHTML="";
    addSlider(slidersExtrude,{label:"Depth",min:0.02,max:1.2,step:0.01,get:()=>draw.depth,set:v=>draw.depth=v});
    addSlider(slidersExtrude,{label:"Bevel",min:0.0,max:0.25,step:0.005,get:()=>draw.bevel,set:v=>draw.bevel=v,fmt:v=>v.toFixed(3)});
    addSlider(slidersExtrude,{label:"Bevel Segments",min:0,max:8,step:1,get:()=>draw.bevelSegments,set:v=>draw.bevelSegments=v,fmt:v=>Math.round(v)+""});
    addSlider(slidersExtrude,{label:"Steps",min:1,max:6,step:1,get:()=>draw.steps,set:v=>draw.steps=v,fmt:v=>Math.round(v)+""});
  }

  function refreshSmoothUI(){
    slidersSmooth.innerHTML="";
    addSlider(slidersSmooth,{label:"Tension",min:0,max:1,step:0.01,get:()=>draw.smoothTension,set:v=>{draw.smoothTension=v; drawOverlayAll();}});
    addSlider(slidersSmooth,{label:"Samples",min:40,max:360,step:1,get:()=>draw.smoothSamples,set:v=>{draw.smoothSamples=v; drawOverlayAll();},fmt:v=>Math.round(v)+""});
  }

  smoothOnEl.addEventListener("change", ()=>{
    draw.smoothEnabled = !!smoothOnEl.checked;
    drawOverlayAll();
  });

  // ---------- Presets system ----------
  const PRESET_KEY = "eter_studio_presets_v2";

  function loadPresets(){
    try{
      const raw = localStorage.getItem(PRESET_KEY);
      if(!raw) return [];
      const data = JSON.parse(raw);
      return Array.isArray(data) ? data : [];
    }catch{
      return [];
    }
  }

  function savePresets(list){
    localStorage.setItem(PRESET_KEY, JSON.stringify(list));
  }

  function nanoid(){
    return Math.random().toString(16).slice(2) + "-" + Date.now().toString(16);
  }

  function getMaterialSnapshot(m){
    if(!m || !m.isMeshPhysicalMaterial) return null;
    return {
      type: guessMaterialType(m),
      color: "#"+m.color.getHexString(),
      metalness: m.metalness ?? 0,
      roughness: m.roughness ?? 0.3,
      clearcoat: m.clearcoat ?? 0,
      clearcoatRoughness: m.clearcoatRoughness ?? 0,
      transmission: m.transmission ?? 0,
      thickness: m.thickness ?? 0,
      ior: m.ior ?? 1.45,
      envMapIntensity: m.envMapIntensity ?? 1.0
    };
  }

  function guessMaterialType(m){
    // heuristic: choose closest preset
    if((m.metalness ?? 0) > 0.8) return "chrome";
    if((m.transmission ?? 0) > 0.5 && (m.roughness ?? 0) < 0.2) return "glass";
    return "robot";
  }

  function applyMaterialSnapshot(target, snap){
    if(!snap) return;
    let base;
    if(snap.type==="chrome") base = matChrome();
    else if(snap.type==="glass") base = matGlass();
    else base = matRobotClean();

    base.color.set(snap.color || "#111111");
    base.metalness = snap.metalness ?? base.metalness;
    base.roughness = snap.roughness ?? base.roughness;
    base.clearcoat = snap.clearcoat ?? base.clearcoat;
    base.clearcoatRoughness = snap.clearcoatRoughness ?? base.clearcoatRoughness;
    base.transmission = snap.transmission ?? base.transmission;
    base.thickness = snap.thickness ?? base.thickness;
    base.ior = snap.ior ?? base.ior;
    base.envMapIntensity = snap.envMapIntensity ?? base.envMapIntensity;

    target.traverse?.((n)=>{
      if(n.isMesh){
        n.material?.dispose?.();
        n.material = base.clone();
        n.castShadow = true;
        n.receiveShadow = false;
      }
    });
  }

  function serializeObject(root){
    // only save our selectable roots
    const kind = root.userData?._kind || "unknown";
    const base = {
      kind,
      name: root.name || kind,
      position: root.position.toArray(),
      rotation: [root.rotation.x, root.rotation.y, root.rotation.z],
      scale: root.scale.toArray(),
      visible: root.visible,
      locked: !!root.userData.locked,
      material: getMaterialSnapshot(firstPhysicalMaterial(root)),
    };

    if(kind==="drawmesh"){
      base.draw = root.userData._draw || null;
    }
    // For GLB: can't serialize geometry; store as "glb placeholder"
    if(kind==="glb"){
      base.note = "GLB objects can't be reloaded without the file; this is a placeholder.";
    }
    return base;
  }

  function deserializeObject(data){
    const kind = data.kind;
    let obj=null;

    if(kind==="sphere") obj = new THREE.Mesh(new THREE.SphereGeometry(0.55,96,96), matRobotClean());
    if(kind==="plane") obj = new THREE.Mesh(new THREE.PlaneGeometry(1.6,1.0), matRobotClean());
    if(kind==="box") obj = new THREE.Mesh(new THREE.BoxGeometry(0.9,0.9,0.9), matRobotClean());
    if(kind==="torus") obj = new THREE.Mesh(new THREE.TorusGeometry(0.5,0.18,64,160), matRobotClean());
    if(kind==="capsule") obj = new THREE.Mesh(new THREE.CapsuleGeometry(0.35,0.9,16,64), matRobotClean());

    if(kind==="drawmesh"){
      // rebuild from stored draw data
      const d = data.draw;
      if(!d || !Array.isArray(d.points) || d.points.length<3) return null;

      // apply draw state temporarily
      const prev = {...draw};
      draw.points = d.points.map(p=>({x:p.x,y:p.y}));
      draw.closed = d.closed ?? true;
      draw.smoothEnabled = d.smoothEnabled ?? true;
      draw.smoothTension = d.smoothTension ?? 0.2;
      draw.smoothSamples = d.smoothSamples ?? 140;
      draw.depth = d.depth ?? 0.35;
      draw.bevel = d.bevel ?? 0.06;
      draw.bevelSegments = d.bevelSegments ?? 3;
      draw.steps = d.steps ?? 1;

      const pts = (draw.smoothEnabled ? getSmoothedOverlayPoints() : draw.points.slice());
      obj = makeExtrudeMeshFromOverlayPoints(pts);
      obj.userData._kind = "drawmesh";
      obj.userData._draw = d;

      // restore draw UI state
      Object.assign(draw, prev);
    }

    if(!obj) return null;

    obj.name = data.name || kind;
    obj.position.fromArray(data.position || [0,0,0]);
    if(data.rotation) obj.rotation.set(data.rotation[0], data.rotation[1], data.rotation[2]);
    obj.scale.fromArray(data.scale || [1,1,1]);

    obj.userData._rootSelectable = true;
    obj.userData.visible = (data.visible !== false);
    obj.userData.locked = !!data.locked;
    obj.userData._kind = kind;

    obj.castShadow = true;
    obj.receiveShadow = false;

    if(data.material) applyMaterialSnapshot(obj, data.material);

    return obj;
  }

  function serializeScene(){
    const roots = getSelectableRoots();
    return {
      version: 2,
      time: Date.now(),
      render: {
        bg: bgColorEl.value,
        dof: {...dof},
        lights: {
          key: key.intensity, fill: fill.intensity, rim: rim.intensity, amb: amb.intensity,
          shadowDarkness: shadowCatcherMat.opacity,
          keyPos: key.position.toArray(),
          fillPos: fill.position.toArray(),
          rimPos: rim.position.toArray()
        }
      },
      objects: roots.map(serializeObject),
      camera: {
        pos: camera.position.toArray(),
        target: orbit.target.toArray()
      }
    };
  }

  function clearSelectableObjects(){
    transform.detach();
    const roots = getSelectableRoots();
    for(const o of roots) scene.remove(o);
    selected=null;
    selName.textContent="—";
    refreshLayers();
    refreshAllUI();
  }

  function applySceneData(data){
    if(!data || !Array.isArray(data.objects)) return;

    clearSelectableObjects();

    // render
    if(data.render?.bg){
      bgColorEl.value = data.render.bg;
      scene.background = new THREE.Color(bgColorEl.value);
      backPlate.material.color.set(bgColorEl.value);
    }

    if(data.render?.dof){
      dof.focus = data.render.dof.focus ?? dof.focus;
      dof.aperture = data.render.dof.aperture ?? dof.aperture;
      dof.maxblur = data.render.dof.maxblur ?? dof.maxblur;
      bokehPass.materialBokeh.uniforms.focus.value = dof.focus;
      bokehPass.materialBokeh.uniforms.aperture.value = dof.aperture;
      bokehPass.materialBokeh.uniforms.maxblur.value = dof.maxblur;
    }

    if(data.render?.lights){
      key.intensity = data.render.lights.key ?? key.intensity;
      fill.intensity = data.render.lights.fill ?? fill.intensity;
      rim.intensity = data.render.lights.rim ?? rim.intensity;
      amb.intensity = data.render.lights.amb ?? amb.intensity;
      shadowCatcherMat.opacity = data.render.lights.shadowDarkness ?? shadowCatcherMat.opacity;
      if(data.render.lights.keyPos) key.position.fromArray(data.render.lights.keyPos);
      if(data.render.lights.fillPos) fill.position.fromArray(data.render.lights.fillPos);
      if(data.render.lights.rimPos) rim.position.fromArray(data.render.lights.rimPos);
    }

    // objects
    const created=[];
    for(const od of data.objects){
      if(od.kind==="glb"){
        // placeholder: skip (can't reload without file)
        continue;
      }
      const obj = deserializeObject(od);
      if(obj){
        scene.add(obj);
        created.push(obj);
      }
    }

    // camera
    if(data.camera?.pos) camera.position.fromArray(data.camera.pos);
    if(data.camera?.target) orbit.target.fromArray(data.camera.target);
    camera.updateProjectionMatrix();

    refreshLayers();
    refreshAllUI();

    if(created.length) setSelected(created[created.length-1]);
  }

  function makeThumbnailDataURL(){
    // Downscale current canvas to thumbnail
    const w = canvas.width;
    const h = canvas.height;
    const tw = 240;
    const th = Math.round(tw * (h / w));
    const tmp = document.createElement("canvas");
    tmp.width = tw;
    tmp.height = th;
    const ctx = tmp.getContext("2d");
    ctx.drawImage(canvas, 0, 0, tw, th);
    return tmp.toDataURL("image/jpeg", 0.85);
  }

  function renderPresetList(){
    const presets = loadPresets();
    presetListEl.innerHTML = "";
    if(!presets.length){
      presetListEl.innerHTML = `<div class="hint">No presets guardados.</div>`;
      return;
    }

    presets.sort((a,b)=> (b.updatedAt||0)-(a.updatedAt||0));

    for(const p of presets){
      const row = document.createElement("div");
      row.className = "preset";

      const thumb = document.createElement("div");
      thumb.className = "thumb";
      if(p.thumb){
        const img=document.createElement("img");
        img.src = p.thumb;
        thumb.appendChild(img);
      }else{
        thumb.textContent="no thumb";
      }

      const meta = document.createElement("div");
      meta.className = "pmeta";

      const name = document.createElement("div");
      name.className = "pname";
      name.textContent = p.name || "Preset";

      const actions = document.createElement("div");
      actions.className = "pactions";

      const btnLoad = document.createElement("button");
      btnLoad.className="btn primary";
      btnLoad.textContent="Load";
      btnLoad.onclick=()=>{
        applySceneData(p.data);
      };

      const btnRename = document.createElement("button");
      btnRename.className="btn";
      btnRename.textContent="Rename";
      btnRename.onclick=()=>{
        const nn = prompt("Nuevo nombre:", p.name || "");
        if(!nn) return;
        const list = loadPresets();
        const idx = list.findIndex(x=>x.id===p.id);
        if(idx>=0){
          list[idx].name = nn;
          list[idx].updatedAt = Date.now();
          savePresets(list);
          renderPresetList();
        }
      };

      const btnDelete = document.createElement("button");
      btnDelete.className="btn";
      btnDelete.textContent="Delete";
      btnDelete.onclick=()=>{
        if(!confirm("Borrar preset?")) return;
        const list = loadPresets().filter(x=>x.id!==p.id);
        savePresets(list);
        renderPresetList();
      };

      actions.append(btnLoad, btnRename, btnDelete);
      meta.append(name, actions);

      row.append(thumb, meta);
      presetListEl.appendChild(row);
    }
  }

  function savePreset(){
    const name = prompt("Nombre del preset:", "Studio Preset");
    if(!name) return;

    const data = serializeScene();
    const thumb = makeThumbnailDataURL();

    const list = loadPresets();
    list.push({
      id: nanoid(),
      name,
      thumb,
      data,
      createdAt: Date.now(),
      updatedAt: Date.now()
    });
    savePresets(list);
    renderPresetList();
  }

  function exportPresetJSON(){
    const data = serializeScene();
    const blob = new Blob([JSON.stringify(data, null, 2)], {type:"application/json"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "eter-preset.json";
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url), 1500);
  }

  function importPresetJSON(file){
    const reader = new FileReader();
    reader.onload = ()=>{
      try{
        const data = JSON.parse(reader.result);
        // Save into presets list too
        const list = loadPresets();
        list.push({
          id: nanoid(),
          name: "Imported " + new Date().toLocaleString(),
          thumb: makeThumbnailDataURL(),
          data,
          createdAt: Date.now(),
          updatedAt: Date.now()
        });
        savePresets(list);
        renderPresetList();
        applySceneData(data);
      }catch(e){
        console.error(e);
        alert("JSON inválido.");
      }
    };
    reader.readAsText(file);
  }

  // ---------- Buttons wiring ----------
  document.getElementById("btnAddSphere").onclick = addSphere;
  document.getElementById("btnAddPlane").onclick = addPlane;
  document.getElementById("btnAddDrawMesh").onclick = ()=> setToolMode("draw");
  document.getElementById("btnDelete").onclick = deleteSelected;
  document.getElementById("btnFrame").onclick = frameSelected;

  document.getElementById("matRobot").onclick = ()=>applyMaterialPreset(matRobotClean);
  document.getElementById("matGlass").onclick = ()=>applyMaterialPreset(matGlass);
  document.getElementById("matChrome").onclick = ()=>applyMaterialPreset(matChrome);

  // Tabs
  document.querySelectorAll(".tab").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      document.querySelectorAll(".tab").forEach(b=>b.classList.remove("active"));
      document.querySelectorAll(".tabpane").forEach(p=>p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(btn.dataset.tab).classList.add("active");
    });
  });

  // Draw tools
  document.getElementById("btnDrawMode").onclick = ()=> setToolMode(toolMode==="draw" ? "select" : "draw");
  document.getElementById("btnEditMode").onclick = ()=> setToolMode(toolMode==="edit" ? "select" : "edit");
  document.getElementById("btnClearStroke").onclick = ()=>{ draw.points=[]; drawOverlayAll(); };
  document.getElementById("btnCreate3D").onclick = create3DFromCurrentStroke;

  // Shape tools
  document.getElementById("btnAddBox").onclick = addBox;
  document.getElementById("btnAddTorus").onclick = addTorus;
  document.getElementById("btnAddCapsule").onclick = addCapsule;

  document.getElementById("btnToggleShadow").onclick = ()=>{ floor.visible = !floor.visible; };
  document.getElementById("btnFloorUp").onclick = ()=>{ floor.position.y += 0.05; };
  document.getElementById("btnFloorDown").onclick = ()=>{ floor.position.y -= 0.05; };

  // Presets tools
  document.getElementById("btnSavePreset").onclick = savePreset;
  document.getElementById("btnExportPreset").onclick = exportPresetJSON;
  document.getElementById("btnClearPresets").onclick = ()=>{
    if(!confirm("Borrar TODOS los presets guardados?")) return;
    localStorage.removeItem(PRESET_KEY);
    renderPresetList();
  };
  fileImportPreset.addEventListener("change", ()=>{
    const f = fileImportPreset.files?.[0];
    if(!f) return;
    importPresetJSON(f);
    fileImportPreset.value="";
  });

  // ---------- Resize ----------
  function resize(){
    const w=canvas.clientWidth, h=canvas.clientHeight;
    renderer.setSize(w,h,false);
    camera.aspect=w/h; camera.updateProjectionMatrix();
    composer.setSize(w,h);
    fxaaPass.material.uniforms["resolution"].value.set(
      1/(w*renderer.getPixelRatio()),
      1/(h*renderer.getPixelRatio())
    );
    overlay.style.width = w+"px";
    overlay.style.height = h+"px";
    resizeOverlay();
    statusText.textContent = `WebGL: OK | ${w}×${h}`;
    drawOverlayAll();
  }
  window.addEventListener("resize", resize);

  // ---------- Refresh UI ----------
  function refreshAllUI(){
    refreshMaterialUI();
    refreshDofUI();
    refreshLightUI();
    refreshExtrudeUI();
    refreshSmoothUI();
    smoothOnEl.checked = !!draw.smoothEnabled;
  }

  // ---------- Init ----------
  addSphere();
  refreshLayers();
  refreshAllUI();
  setToolMode("select");
  resize();
  renderPresetList();

  // ---------- Loop ----------
  function loop(){
    orbit.update();
    composer.render();
    requestAnimationFrame(loop);
  }
  loop();
