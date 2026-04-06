import * as THREE from "three";
import { 
  makeGlass, makeIridescent, makeWater, makeMercury,
  makeHolographic, makeCrystal, makeNeonGlow, makePlasma,
} from "./materials";
import { patchMeshForDeform } from "./deform";
import { setSelected, getSelectableRoots } from "./selection";
import { refreshLayers } from "../ui/layers";
import { quality } from "./quality";
import { RectAreaLight } from "three";
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { makeGeoHigh } from "./lod";

// Contador reservado para futuro uso en posicionamiento en espiral
// let objectCount = 0;

/**
 * Calcula una posición única para cada nuevo objeto
 * Usa un patrón en espiral para distribuir objetos
 */
function getNextPosition(scene: THREE.Scene): THREE.Vector3 {
  const existingCount = getSelectableRoots(scene).length;
  const angle = existingCount * 0.8;
  const radius = 1.5 + existingCount * 0.3;
  
  return new THREE.Vector3(
    Math.cos(angle) * radius,
    0.5 + (existingCount % 3) * 0.5,
    Math.sin(angle) * radius
  );
}

/**
 * Crea una esfera con la tessellation definida por el sistema de calidad
 * Mayor tessellation = curvas más suaves, menos faceting
 */
export function addSphere(scene: THREE.Scene): THREE.Mesh {
  const geo = makeGeoHigh('sphere', { radius: 0.75 });
  
  const mesh = new THREE.Mesh(geo, makeGlass());
  const pos = getNextPosition(scene);
  mesh.position.copy(pos);
  mesh.name = "Sphere";
  mesh.userData._rootSelectable = true;
  mesh.userData.locked = false;
  mesh.userData.visible = true;
  mesh.userData._lodType = 'sphere';
  mesh.userData._lodParams = { radius: 0.75 };
  
  scene.add(mesh);
  patchMeshForDeform(mesh);
  setSelected(mesh, scene);
  refreshLayers(scene);
  
  console.log(`✅ Sphere creada con LOD`);
  
  return mesh;
}

/**
 * Crea un plano con la tessellation definida por el sistema de calidad
 * Mayor tessellation = deformaciones más suaves
 */
export function addPlane(scene: THREE.Scene): THREE.Mesh {
  const segments = quality.planeSegments;
  const geo = new THREE.PlaneGeometry(2.0, 2.0, segments, segments);
  geo.computeVertexNormals();
  
  const mesh = new THREE.Mesh(geo, makeGlass());
  mesh.rotation.x = -Math.PI / 2.4;
  const pos = getNextPosition(scene);
  mesh.position.set(pos.x, 0.5, pos.z);
  mesh.name = "Plane";
  mesh.userData._rootSelectable = true;
  mesh.userData.locked = false;
  mesh.userData.visible = true;
  mesh.userData._qualitySegments = segments;
  
  scene.add(mesh);
  patchMeshForDeform(mesh);
  setSelected(mesh, scene);
  refreshLayers(scene);
  
  console.log(`✅ Plane creado - Segments: ${segments}x${segments}`);
  
  return mesh;
}

/**
 * Crea un cubo con la tessellation definida por el sistema de calidad
 */
export function addCube(scene: THREE.Scene): THREE.Mesh {
  const segments = Math.max(1, Math.floor(quality.sphereSegments / 8));
  const geo = new THREE.BoxGeometry(1, 1, 1, segments, segments, segments);
  
  geo.computeVertexNormals();
  
  const mesh = new THREE.Mesh(geo, makeGlass());
  const pos = getNextPosition(scene);
  mesh.position.copy(pos);
  mesh.name = "Cube";
  mesh.userData._rootSelectable = true;
  mesh.userData.locked = false;
  mesh.userData.visible = true;
  mesh.userData._qualitySegments = segments;
  
  scene.add(mesh);
  patchMeshForDeform(mesh);
  setSelected(mesh, scene);
  refreshLayers(scene);
  
  console.log(`✅ Cube creado - Segments: ${segments}`);
  
  return mesh;
}

/**
 * Crea un torus con la tessellation definida por el sistema de calidad
 */
export function addTorus(scene: THREE.Scene): THREE.Mesh {
  const geo = makeGeoHigh('torus', { radius: 0.5, tube: 0.2 });
  
  const mesh = new THREE.Mesh(geo, makeGlass());
  const pos = getNextPosition(scene);
  mesh.position.copy(pos);
  mesh.name = "Torus";
  mesh.userData._rootSelectable = true;
  mesh.userData.locked = false;
  mesh.userData.visible = true;
  mesh.userData._lodType = 'torus';
  mesh.userData._lodParams = { radius: 0.5, tube: 0.2 };
  
  scene.add(mesh);
  patchMeshForDeform(mesh);
  setSelected(mesh, scene);
  refreshLayers(scene);
  
  console.log(`✅ Torus creado con LOD`);
  
  return mesh;
}

/**
 * Crea una esfera 'Glass Orb' ultra glossy con softbox lights y rim overlay
 */
export function addGlassOrb(scene: THREE.Scene): THREE.Mesh {
  // Inicializar rect area lights lib
  try { RectAreaLightUniformsLib.init(); } catch (e) {}

  const segments = Math.max(64, quality.sphereSegments * 2);
  const geo = new THREE.SphereGeometry(0.8, segments, segments);
  geo.computeVertexNormals();

  // Material PBR ultra glossy (almost mirror)
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xffffff),
    metalness: 0.9,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 3.0,
    reflectivity: 1.0,
    transmission: 0.0,
    thickness: 0.1,
  });

  const orb = new THREE.Mesh(geo, mat);
  orb.position.set(0, 0.9, 0);
  orb.name = "GlassOrb";
  orb.userData._rootSelectable = true;
  orb.userData.locked = false;
  orb.userData.visible = true;

  // Add softbox RectAreaLights
  try {
    const left = new RectAreaLight(0xffffff, 6.0, 1.2, 1.2);
    left.position.set(-1.2, 1.8, 0.8);
    left.lookAt(orb.position);
    scene.add(left);

    const right = new RectAreaLight(0xffffff, 4.8, 1.0, 1.4);
    right.position.set(1.2, 1.6, 0.6);
    right.lookAt(orb.position);
    scene.add(right);

    const top = new RectAreaLight(0xffffff, 3.2, 1.6, 0.8);
    top.position.set(0, 2.2, 0);
    top.lookAt(orb.position);
    scene.add(top);
  } catch (e) {
    console.warn('RectAreaLight not available', e);
  }

  // Add gentle rim overlay as separate additive shader mesh
  const rimGeo = new THREE.SphereGeometry(0.82, 32, 16);
  const rimMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xffffff) },
      uPower: { value: 1.8 },
      uIntensity: { value: 0.35 }
    },
    vertexShader: `varying vec3 vNormal; varying vec3 vView; void main(){ vNormal = normalize(normalMatrix * normal); vec4 mvPosition = modelViewMatrix * vec4(position,1.0); vView = -mvPosition.xyz; gl_Position = projectionMatrix * mvPosition; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uPower; uniform float uIntensity; varying vec3 vNormal; varying vec3 vView; void main(){ float fres = pow(1.0 - max(0.0, dot(normalize(vView), normalize(vNormal))), uPower); vec3 c = uColor * fres * uIntensity; gl_FragColor = vec4(c, fres * 0.9); }`,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false
  });
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.name = 'GlassOrbRim';
  rimMesh.renderOrder = 999;
  orb.add(rimMesh);

  scene.add(orb);
  patchMeshForDeform(orb);
  setSelected(orb, scene);
  refreshLayers(scene);

  console.log(`✅ GlassOrb creada - segments: ${segments}`);
  return orb;
}

// ========================================
// NUEVAS PRIMITIVAS LÍQUIDAS/MODERNAS
// ========================================

/**
 * Crea una gota de agua con material Water
 */
export function addWaterDrop(scene: THREE.Scene): THREE.Mesh {
  const segments = Math.max(48, quality.sphereSegments);
  
  const geo = new THREE.SphereGeometry(0.6, segments, segments);
  geo.scale(1, 1.3, 1);
  geo.computeVertexNormals();
  
  const mesh = new THREE.Mesh(geo, makeWater());
  const pos = getNextPosition(scene);
  mesh.position.copy(pos);
  mesh.name = "WaterDrop";
  mesh.userData._rootSelectable = true;
  mesh.userData.locked = false;
  mesh.userData.visible = true;
  mesh.userData._qualitySegments = segments;
  
  scene.add(mesh);
  patchMeshForDeform(mesh);
  setSelected(mesh, scene);
  refreshLayers(scene);
  
  console.log(`✅ WaterDrop creada - Segments: ${segments}`);
  return mesh;
}

/**
 * Crea una gota de mercurio líquido
 */
export function addMercuryBlob(scene: THREE.Scene): THREE.Mesh {
  const segments = Math.max(64, quality.sphereSegments);
  
  const geo = new THREE.SphereGeometry(0.5, segments, segments);
  geo.scale(1.2, 0.8, 1.0);
  geo.computeVertexNormals();
  
  const mesh = new THREE.Mesh(geo, makeMercury());
  const pos = getNextPosition(scene);
  mesh.position.copy(pos);
  mesh.name = "MercuryBlob";
  mesh.userData._rootSelectable = true;
  mesh.userData.locked = false;
  mesh.userData.visible = true;
  mesh.userData._qualitySegments = segments;
  
  scene.add(mesh);
  patchMeshForDeform(mesh);
  setSelected(mesh, scene);
  refreshLayers(scene);
  
  console.log(`✅ MercuryBlob creado - Segments: ${segments}`);
  return mesh;
}

/**
 * Crea un cristal con efecto de dispersión
 */
export function addCrystal(scene: THREE.Scene): THREE.Mesh {
  const segments = Math.max(6, Math.floor(quality.sphereSegments / 4));
  
  const geo = new THREE.OctahedronGeometry(0.7, 0);
  geo.computeVertexNormals();
  
  const mesh = new THREE.Mesh(geo, makeCrystal());
  const pos = getNextPosition(scene);
  mesh.position.copy(pos);
  mesh.rotation.y = Math.PI / 4;
  mesh.name = "Crystal";
  mesh.userData._rootSelectable = true;
  mesh.userData.locked = false;
  mesh.userData.visible = true;
  mesh.userData._qualitySegments = segments;
  
  scene.add(mesh);
  patchMeshForDeform(mesh);
  setSelected(mesh, scene);
  refreshLayers(scene);
  
  console.log(`✅ Crystal creado`);
  return mesh;
}

/**
 * Crea un icosaedro holográfico
 */
export function addHologram(scene: THREE.Scene): THREE.Mesh {
  const detail = Math.max(2, Math.floor(quality.sphereSegments / 16));
  
  const geo = new THREE.IcosahedronGeometry(0.6, detail);
  geo.computeVertexNormals();
  
  const mesh = new THREE.Mesh(geo, makeHolographic());
  const pos = getNextPosition(scene);
  mesh.position.copy(pos);
  mesh.name = "Hologram";
  mesh.userData._rootSelectable = true;
  mesh.userData.locked = false;
  mesh.userData.visible = true;
  mesh.userData._qualitySegments = detail;
  
  scene.add(mesh);
  patchMeshForDeform(mesh);
  setSelected(mesh, scene);
  refreshLayers(scene);
  
  console.log(`✅ Hologram creado - Detail: ${detail}`);
  return mesh;
}

/**
 * Crea un torus con efecto neón
 */
export function addNeonRing(scene: THREE.Scene): THREE.Mesh {
  const radialSegments = Math.max(32, quality.sphereSegments);
  const tubularSegments = Math.max(48, Math.floor(quality.sphereSegments * 1.5));
  
  const geo = new THREE.TorusGeometry(0.5, 0.12, radialSegments, tubularSegments);
  geo.computeVertexNormals();
  
  const mesh = new THREE.Mesh(geo, makeNeonGlow());
  const pos = getNextPosition(scene);
  mesh.position.copy(pos);
  mesh.name = "NeonRing";
  mesh.userData._rootSelectable = true;
  mesh.userData.locked = false;
  mesh.userData.visible = true;
  mesh.userData._qualitySegments = radialSegments;
  
  scene.add(mesh);
  patchMeshForDeform(mesh);
  setSelected(mesh, scene);
  refreshLayers(scene);
  
  console.log(`✅ NeonRing creado - Segments: ${radialSegments}x${tubularSegments}`);
  return mesh;
}

/**
 * Crea una esfera de plasma
 */
export function addPlasmaSphere(scene: THREE.Scene): THREE.Mesh {
  const segments = Math.max(48, quality.sphereSegments);
  
  const geo = new THREE.SphereGeometry(0.55, segments, segments);
  geo.computeVertexNormals();
  
  const mesh = new THREE.Mesh(geo, makePlasma());
  const pos = getNextPosition(scene);
  mesh.position.copy(pos);
  mesh.name = "PlasmaSphere";
  mesh.userData._rootSelectable = true;
  mesh.userData.locked = false;
  mesh.userData.visible = true;
  mesh.userData._qualitySegments = segments;
  
  scene.add(mesh);
  patchMeshForDeform(mesh);
  setSelected(mesh, scene);
  refreshLayers(scene);
  
  console.log(`✅ PlasmaSphere creada - Segments: ${segments}`);
  return mesh;
}

/**
 * Crea un torus knot iridiscente
 */
export function addKnot(scene: THREE.Scene): THREE.Mesh {
  const tubularSegments = Math.max(64, quality.sphereSegments * 2);
  const radialSegments = Math.max(8, Math.floor(quality.sphereSegments / 4));
  
  const geo = new THREE.TorusKnotGeometry(0.4, 0.12, tubularSegments, radialSegments);
  geo.computeVertexNormals();
  
  const mesh = new THREE.Mesh(geo, makeIridescent());
  const pos = getNextPosition(scene);
  mesh.position.copy(pos);
  mesh.name = "Knot";
  mesh.userData._rootSelectable = true;
  mesh.userData.locked = false;
  mesh.userData.visible = true;
  mesh.userData._qualitySegments = tubularSegments;
  
  scene.add(mesh);
  patchMeshForDeform(mesh);
  setSelected(mesh, scene);
  refreshLayers(scene);
  
  console.log(`✅ Knot creado - Segments: ${tubularSegments}x${radialSegments}`);
  return mesh;
}

/**
 * Crea un cilindro de vidrio
 */
export function addCylinder(scene: THREE.Scene): THREE.Mesh {
  const segments = Math.max(32, quality.sphereSegments);
  
  const geo = new THREE.CylinderGeometry(0.4, 0.4, 1.2, segments, 1, false);
  geo.computeVertexNormals();
  
  const mesh = new THREE.Mesh(geo, makeGlass());
  const pos = getNextPosition(scene);
  mesh.position.copy(pos);
  mesh.name = "Cylinder";
  mesh.userData._rootSelectable = true;
  mesh.userData.locked = false;
  mesh.userData.visible = true;
  mesh.userData._qualitySegments = segments;
  
  scene.add(mesh);
  patchMeshForDeform(mesh);
  setSelected(mesh, scene);
  refreshLayers(scene);
  
  console.log(`✅ Cylinder creado - Segments: ${segments}`);
  return mesh;
}

/**
 * Crea un cono de cristal
 */
export function addCone(scene: THREE.Scene): THREE.Mesh {
  const segments = Math.max(32, quality.sphereSegments);
  
  const geo = new THREE.ConeGeometry(0.5, 1.0, segments);
  geo.computeVertexNormals();
  
  const mesh = new THREE.Mesh(geo, makeCrystal());
  const pos = getNextPosition(scene);
  mesh.position.copy(pos);
  mesh.name = "Cone";
  mesh.userData._rootSelectable = true;
  mesh.userData.locked = false;
  mesh.userData.visible = true;
  mesh.userData._qualitySegments = segments;
  
  scene.add(mesh);
  patchMeshForDeform(mesh);
  setSelected(mesh, scene);
  refreshLayers(scene);
  
  console.log(`✅ Cone creado - Segments: ${segments}`);
  return mesh;
}

/**
 * Actualiza la geometría de primitivas existentes cuando cambia la calidad
 * NOTA: Esto es costoso, solo usar cuando realmente cambie la calidad
 */
export function updatePrimitiveQuality(mesh: THREE.Mesh): void {
  if (!mesh.geometry) return;
  
  const oldSegments = mesh.userData._qualitySegments;
  let newSegments: number;
  let newGeometry: THREE.BufferGeometry | null = null;
  
  if (mesh.name === "Sphere") {
    newSegments = quality.sphereSegments;
    if (oldSegments !== newSegments) {
      newGeometry = new THREE.SphereGeometry(0.75, newSegments, newSegments);
    }
  } else if (mesh.name === "Plane") {
    newSegments = quality.planeSegments;
    if (oldSegments !== newSegments) {
      newGeometry = new THREE.PlaneGeometry(2.0, 2.0, newSegments, newSegments);
    }
  } else if (mesh.name === "Cube") {
    newSegments = Math.max(1, Math.floor(quality.sphereSegments / 8));
    if (oldSegments !== newSegments) {
      newGeometry = new THREE.BoxGeometry(1, 1, 1, newSegments, newSegments, newSegments);
    }
  } else if (mesh.name === "Torus") {
    newSegments = quality.sphereSegments;
    const tubularSegments = Math.floor(quality.sphereSegments * 1.5);
    if (oldSegments !== newSegments) {
      newGeometry = new THREE.TorusGeometry(0.5, 0.2, newSegments, tubularSegments);
    }
  } else {
    return;
  }
  
  if (newGeometry) {
    const oldGeometry = mesh.geometry;
    newGeometry.computeVertexNormals();
    mesh.geometry = newGeometry;
    mesh.userData._qualitySegments = newSegments!;
    oldGeometry.dispose();
    
    // Re-aplicar deform si estaba activo
    patchMeshForDeform(mesh);
    
    console.log(`🔄 ${mesh.name} actualizado - Segments: ${newSegments}`);
  }
}
