
<!--
  MIGRACIÓN VITE: Este archivo está comentado y mapeado por bloques según la skill 'comments-html.md'.
  Cada sección y bloque tiene explicación de su función y destino en la estructura Vite.
  NO modificar lógica ni refactorizar aquí: solo comentarios y mapeo.
-->
<html lang="es">

<!-- SECTION: HEAD/CSS -->
<!--
  Incluye metadatos, título y CSS global. El CSS debe migrarse a index.html y/o src/styles/base.css en Vite.
  No contiene lógica JS.
-->
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">

  <title>ETER • Web 3D Lab (Spline-like) — single HTML</title>
<!--
      BLOQUE: CSS global y layout
      Qué hace: Define estilos base, layout de la app, paneles, sliders, botones, inputs, etc.
      Destino Vite: index.html (estructura) + src/styles/base.css (reglas reutilizables)
      No tocar: nombres de clases usados en el DOM
    -->
  <style>
    
    :root {
      --bg: #f6f4ef;
      --fg: #111;
      --muted: #666;
      --line: #1a1a1a22;
      --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
      --pad: 18px;
    }

    * {
      box-sizing: border-box;
    }

    html,
    body {
      height: 100%;
      margin: 0;
      background: var(--bg);
      color: var(--fg);
      font-family: var(--mono);
    }

    .app {
      height: 100vh;
      display: grid;
      grid-template-columns: 460px 1fr;
    }

    .left {
      border-right: 1px solid var(--line);
      padding: var(--pad);
      overflow: auto;
    }

    .brand {
      font-size: 14px;
      opacity: .9;
      margin-bottom: 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    .brand b {
      font-weight: 800;
      letter-spacing: 1px;
    }

    .section-title {
      font-size: 12px;
      opacity: .9;
      margin: 16px 0 8px;
    }

    .hint {
      font-size: 12px;
      color: var(--muted);
      margin: 8px 0;
      line-height: 1.35;
    }

    .toolbar {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      margin: 10px 0;
    }

    .btn {
      appearance: none;
      border: 1px solid #00000022;
      background: #fff;
      color: #111;
      padding: 10px 12px;
      border-radius: 10px;
      cursor: pointer;
      font-family: var(--mono);
      font-size: 12px;
    }

    .btn.primary {
      background: #111;
      color: #fff;
      border-color: transparent;
    }

    .btn.small {
      padding: 7px 9px;
      border-radius: 9px;
      font-size: 11px;
    }

    .btn:active {
      transform: translateY(1px);
    }

    .file {
      display: none;
    }

    .grid2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }

    .panel {
      border: 1px solid var(--line);
      border-radius: 14px;
      padding: 10px;
      background: #ffffff66;
      backdrop-filter: blur(6px);
    }

    .sliders {
      margin-top: 10px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .slider {
      display: grid;
      grid-template-columns: 1fr 160px;
      gap: 10px;
      align-items: center;
      padding: 6px 6px;
      border-radius: 10px;
    }

    .slider:hover {
      background: #00000006;
    }

    .meta {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .meta .k {
      font-size: 12px;
    }

    .meta .v {
      font-size: 11px;
      color: var(--muted);
    }

    input[type="range"] {
      width: 100%;
    }

    .right {
      position: relative;
      overflow: hidden;
    }

    canvas {
      width: 100%;
      height: 100%;
      display: block;
    }

    .top-right {
      position: absolute;
      top: 14px;
      right: 14px;
      display: flex;
      gap: 10px;
      align-items: center;
      padding: 8px 10px;
      border: 1px solid var(--line);
      border-radius: 12px;
      background: #ffffff80;
      backdrop-filter: blur(8px);
      font-size: 12px;
      user-select: none;
    }

    .status-dot {
      width: 8px;
      height: 8px;
      border-radius: 999px;
      background: #111;
      display: inline-block;
    }

    .kbd {
      border: 1px solid #00000022;
      padding: 1px 6px;
      border-radius: 6px;
      background: #fff;
      font-size: 11px;
    }

    /* Layers */
    .layers {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-top: 8px;
    }

    .layer {
      display: grid;
      grid-template-columns: 1fr auto auto auto;
      gap: 8px;
      align-items: center;
      padding: 8px 8px;
      border-radius: 12px;
      border: 1px solid transparent;
      background: #fff;
    }

    .layer:hover {
      background: #fafafa;
    }

    .layer.selected {
      border-color: #11111133;
      background: #ffffff;
    }

    .layer .name {
      font-size: 12px;
      padding: 6px 8px;
      border-radius: 10px;
      border: 1px solid #00000018;
      outline: none;
      background: #fff;
      width: 100%;
    }

    .iconbtn {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      border: 1px solid #00000022;
      background: #fff;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
      user-select: none;
    }

    .iconbtn.active {
      background: #111;
      color: #fff;
      border-color: transparent;
    }

    /* Inputs */
    select,
    input[type="text"] {
      font-family: var(--mono);
      font-size: 12px;
      padding: 10px 10px;
      border-radius: 10px;
      border: 1px solid #00000022;
      background: #fff;
      color: #111;
      outline: none;
    }

    input[type="color"] {
      width: 48px;
      height: 34px;
      border-radius: 10px;
      border: 1px solid #00000022;
      background: #fff;
      padding: 0;
    }

    .row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 6px 6px;
      border-radius: 10px;
      font-size: 12px;
    }

    .row:hover {
      background: #00000006;
    }

    .pill {
      font-size: 11px;
      color: var(--muted);
    }

    .footer {
      margin-top: 16px;
      padding-top: 12px;
      border-top: 1px solid var(--line);
      font-size: 12px;
      color: var(--muted);
      line-height: 1.4;
    }
  </style>

  <!-- SECTION: IMPORTS / DEPENDENCIAS -->
  <!--
    BLOQUE: Import map para módulos ES (Three.js y addons)
    Qué hace: Permite importar módulos desde CDN en modo single-file.
    Destino Vite: Eliminar este bloque. Instalar dependencias en package.json y usar imports en src/main.ts.
    No tocar: Nombres de módulos usados en imports JS.
  -->
  <script type="importmap">
    {
      "imports": {
        "three": "https://unpkg.com/three@0.160.0/build/three.module.js",
        "three/addons/": "https://unpkg.com/three@0.160.0/examples/jsm/"
      }
    }
  </script>
</head>

<!-- MIGRACIÓN VITE: ELIMINAR ESTE BLOQUE importmap. Vite resuelve imports desde node_modules. -->

<!-- SECTION: BODY/UI -->
<!--
  BLOQUE: Estructura principal de la UI (sidebar, paneles, canvas)
  Qué hace: Define la estructura visual y controles de la app. Todo el DOM y controles UI.
  Destino Vite: index.html (estructura) + src/ui/* (handlers y lógica de eventos)
  No tocar: IDs y clases de elementos usados por JS
-->
<body>
  <div class="app">
    <aside class="left">
      <div class="brand">
        <span>[*] <b>ETER.WEB-3D</b></span>
        <span class="pill">Spline-like • single HTML</span>
      </div>

      <div class="panel">
        <div class="section-title">/SCENE</div>
        <div class="toolbar">
          <button class="btn primary" id="btnAddSphere">Add Sphere</button>
          <button class="btn" id="btnAddPlane">Add Plane</button>
          <button class="btn" id="btnAddMetaballs">Add Metaballs</button>
          <button class="btn" id="btnDelete">Delete</button>
        </div>

        <div class="toolbar">
          <label class="btn">
            Import GLB
            <input class="file" id="fileGlb" type="file" accept=".glb,.gltf,model/gltf-binary,model/gltf+json">
          </label>
          <button class="btn" id="btnFrame">Frame</button>
          <button class="btn" id="btnPlayPause" title="Pause/Play (Space)">Pause</button>
          <button class="btn" id="btnExportGLB">Export GLB</button>
        </div>

        <div class="section-title">/LAYERS</div>
        <div class="hint">Click para seleccionar. Editá nombre. 👁 visible · 🔒 lock · 🧷 solo</div>
        <div class="layers" id="layers">
          <div class="layer"><input class="name"><button class="iconbtn active" title="Visible">👁</button><button
              class="iconbtn" title="Lock">🔒</button><button class="iconbtn" title="Solo">🧷</button></div>
        </div>

        <div class="section-title">/SELECTED</div>
        <div class="row"><span>Object</span><span class="pill" id="selName">—</span></div>
        <div class="row"><span>Tool</span><span class="pill"><span class="kbd">W</span> move · <span
              class="kbd">E</span> rotate · <span class="kbd">R</span> scale</span></div>
        <div class="row"><span>Mouse tweak</span><span class="pill"><span class="kbd">Shift</span> + drag =
            material/post</span></div>
      </div>

      <div class="panel" style="margin-top:12px;">
        <div class="section-title">/MATERIAL</div>
        <div class="toolbar">
          <button class="btn" id="matChrome">Chrome</button>
          <button class="btn" id="matGlass">Glass</button>
          <button class="btn" id="matIridescent">Iridescent</button>
        </div>

        <div class="grid2">
          <div class="row" style="margin:0;">
            <span>Color</span>
            <input type="color" id="matColor" value="#ffffff" disabled="">
          </div>
          <div class="row" style="margin:0;">
            <span>Emissive</span>
            <input type="color" id="emColor" value="#000000" disabled="">
          </div>
        </div>

        <div class="sliders" id="slidersMaterial">
          <div class="hint">Seleccioná un objeto con material editable.</div>
        </div>

        <div class="section-title">/OBJECT PRESETS</div>
        <div class="hint">Guarda/recupera solo el objeto seleccionado (transform + material + deform + metaballs).</div>
        <div class="toolbar">
          <input id="objPresetName" type="text" placeholder="obj preset…" style="width:160px;">
          <button class="btn" id="btnSaveObjPreset">Save</button>
          <select id="objPresetList" style="width:160px;">
            <option value="">—</option>
          </select>
          <button class="btn" id="btnLoadObjPreset">Load</button>
          <button class="btn" id="btnDeleteObjPreset">Delete</button>
        </div>
      </div>

      <div class="panel" style="margin-top:12px;">
        <div class="section-title">/DEFORM</div>
        <div class="hint">Deform simple: ruido en vértices (requiere subdivisión). Metaballs: Isolation.</div>
        <div class="sliders" id="slidersDeform">
          <div class="slider" title="Activa/desactiva la deformación por ruido en los vértices del objeto.">
            <div class="meta" title="Activa/desactiva la deformación por ruido en los vértices del objeto.">
              <div class="k" title="Activa/desactiva la deformación por ruido en los vértices del objeto.">Deform
                Enabled</div>
              <div class="v" title="Activa/desactiva la deformación por ruido en los vértices del objeto.">0.00</div>
            </div><input type="range" min="0" max="1" step="1"
              title="Activa/desactiva la deformación por ruido en los vértices del objeto.">
          </div>
          <div class="slider" title="Fuerza de la deformación (cuánto se desplaza el mesh).">
            <div class="meta" title="Fuerza de la deformación (cuánto se desplaza el mesh).">
              <div class="k" title="Fuerza de la deformación (cuánto se desplaza el mesh).">Deform Amount</div>
              <div class="v" title="Fuerza de la deformación (cuánto se desplaza el mesh).">0.20</div>
            </div><input type="range" min="0" max="1.2" step="0.01"
              title="Fuerza de la deformación (cuánto se desplaza el mesh).">
          </div>
          <div class="slider" title="Escala del ruido (tamaño de las ondulaciones).">
            <div class="meta" title="Escala del ruido (tamaño de las ondulaciones).">
              <div class="k" title="Escala del ruido (tamaño de las ondulaciones).">Deform Scale</div>
              <div class="v" title="Escala del ruido (tamaño de las ondulaciones).">2.20</div>
            </div><input type="range" min="0.2" max="10" step="0.01"
              title="Escala del ruido (tamaño de las ondulaciones).">
          </div>
          <div class="slider" title="Velocidad de la animación del ruido (solo si no está en Pause).">
            <div class="meta" title="Velocidad de la animación del ruido (solo si no está en Pause).">
              <div class="k" title="Velocidad de la animación del ruido (solo si no está en Pause).">Deform Speed</div>
              <div class="v" title="Velocidad de la animación del ruido (solo si no está en Pause).">0.35</div>
            </div><input type="range" min="0" max="3" step="0.01"
              title="Velocidad de la animación del ruido (solo si no está en Pause).">
          </div>
        </div>

        <div class="section-title">/BACKGROUND</div>
        <div class="grid2">
          <div class="row" style="margin:0;">
            <span>BG</span>
            <input type="color" id="bgColor" value="#000000">
          </div>
          <div class="row" style="margin:0;">
            <span>Accent</span>
            <input type="color" id="accentColor" value="#111111">
          </div>
        </div>
        <div class="sliders" id="slidersBG">
          <div class="slider" title="Exposición global (brillo) del render (tone mapping).">
            <div class="meta" title="Exposición global (brillo) del render (tone mapping).">
              <div class="k" title="Exposición global (brillo) del render (tone mapping).">Exposure</div>
              <div class="v" title="Exposición global (brillo) del render (tone mapping).">1.00</div>
            </div><input type="range" min="0.2" max="2" step="0.01"
              title="Exposición global (brillo) del render (tone mapping).">
          </div>
          <div class="slider" title="Multiplicador de intensidad de luces de la escena.">
            <div class="meta" title="Multiplicador de intensidad de luces de la escena.">
              <div class="k" title="Multiplicador de intensidad de luces de la escena.">Light Intensity</div>
              <div class="v" title="Multiplicador de intensidad de luces de la escena.">1.00</div>
            </div><input type="range" min="0" max="2" step="0.01"
              title="Multiplicador de intensidad de luces de la escena.">
          </div>
        </div>

        <div class="section-title">/RENDER</div>
        <div class="hint">Render Quality ajusta la nitidez (pixel ratio). Subilo si se ve borroso; bajalo si va lento.
        </div>
        <div class="sliders" id="slidersRender">
          <div class="slider"
            title="Sube/baja la nitidez del canvas (pixel ratio). Más alto = más nítido pero más pesado para la GPU.">
            <div class="meta"
              title="Sube/baja la nitidez del canvas (pixel ratio). Más alto = más nítido pero más pesado para la GPU.">
              <div class="k"
                title="Sube/baja la nitidez del canvas (pixel ratio). Más alto = más nítido pero más pesado para la GPU.">
                Render Quality</div>
              <div class="v"
                title="Sube/baja la nitidez del canvas (pixel ratio). Más alto = más nítido pero más pesado para la GPU.">
                ×1.00</div>
            </div><input type="range" min="0.5" max="2.5" step="0.01"
              title="Sube/baja la nitidez del canvas (pixel ratio). Más alto = más nítido pero más pesado para la GPU.">
          </div>
        </div>

        <div class="section-title">/POST</div>
        <div class="sliders" id="slidersPost">
          <div class="slider" title="Intensidad del bloom (glow) en zonas brillantes.">
            <div class="meta" title="Intensidad del bloom (glow) en zonas brillantes.">
              <div class="k" title="Intensidad del bloom (glow) en zonas brillantes.">Bloom Strength</div>
              <div class="v" title="Intensidad del bloom (glow) en zonas brillantes.">0.35</div>
            </div><input type="range" min="0" max="2.5" step="0.01"
              title="Intensidad del bloom (glow) en zonas brillantes.">
          </div>
          <div class="slider" title="Extensión/suavidad del bloom alrededor de highlights.">
            <div class="meta" title="Extensión/suavidad del bloom alrededor de highlights.">
              <div class="k" title="Extensión/suavidad del bloom alrededor de highlights.">Bloom Radius</div>
              <div class="v" title="Extensión/suavidad del bloom alrededor de highlights.">0.70</div>
            </div><input type="range" min="0" max="1.5" step="0.01"
              title="Extensión/suavidad del bloom alrededor de highlights.">
          </div>
          <div class="slider" title="Umbral del bloom: más alto = solo brilla lo muy brillante.">
            <div class="meta" title="Umbral del bloom: más alto = solo brilla lo muy brillante.">
              <div class="k" title="Umbral del bloom: más alto = solo brilla lo muy brillante.">Bloom Threshold</div>
              <div class="v" title="Umbral del bloom: más alto = solo brilla lo muy brillante.">0.85</div>
            </div><input type="range" min="0" max="1" step="0.01"
              title="Umbral del bloom: más alto = solo brilla lo muy brillante.">
          </div>
          <div class="slider" title="Cantidad de aberración cromática (separación RGB en bordes).">
            <div class="meta" title="Cantidad de aberración cromática (separación RGB en bordes).">
              <div class="k" title="Cantidad de aberración cromática (separación RGB en bordes).">Chromatic Amount</div>
              <div class="v" title="Cantidad de aberración cromática (separación RGB en bordes).">0.0015</div>
            </div><input type="range" min="0" max="0.01" step="0.0001"
              title="Cantidad de aberración cromática (separación RGB en bordes).">
          </div>
          <div class="slider" title="Dirección/ángulo de la aberración cromática.">
            <div class="meta" title="Dirección/ángulo de la aberración cromática.">
              <div class="k" title="Dirección/ángulo de la aberración cromática.">Chromatic Angle</div>
              <div class="v" title="Dirección/ángulo de la aberración cromática.">0.000</div>
            </div><input type="range" min="0" max="6.283" step="0.001"
              title="Dirección/ángulo de la aberración cromática.">
          </div>
          <div class="slider" title="Cantidad de grano/ruido cinematográfico.">
            <div class="meta" title="Cantidad de grano/ruido cinematográfico.">
              <div class="k" title="Cantidad de grano/ruido cinematográfico.">Grain Amount</div>
              <div class="v" title="Cantidad de grano/ruido cinematográfico.">0.060</div>
            </div><input type="range" min="0" max="0.25" step="0.001" title="Cantidad de grano/ruido cinematográfico.">
          </div>
          <div class="slider" title="Tamaño del grano (más alto = grano más fino).">
            <div class="meta" title="Tamaño del grano (más alto = grano más fino).">
              <div class="k" title="Tamaño del grano (más alto = grano más fino).">Grain Scale</div>
              <div class="v" title="Tamaño del grano (más alto = grano más fino).">900</div>
            </div><input type="range" min="200" max="2000" step="10"
              title="Tamaño del grano (más alto = grano más fino).">
          </div>
        </div>

        <div class="section-title">/GLOBAL PRESETS</div>
        <div class="toolbar">
          <input id="presetName" type="text" placeholder="preset name…" style="width:160px;">
          <button class="btn" id="btnSavePreset">Save</button>
          <select id="presetList" style="width:160px;">
            <option value="">—</option>
          </select>
          <button class="btn" id="btnLoadPreset">Load</button>
          <button class="btn" id="btnDeletePreset">Delete</button>
        </div>

        <div class="section-title">/EXPORT</div>
        <div class="toolbar">
          <button class="btn" id="btnPng">Export PNG</button>
          <button class="btn" id="btnRec">Record</button>
          <button class="btn" id="btnStop" disabled="">Stop</button>
        </div>

        <div class="section-title">/HELP</div>
        <div class="hint">
          • Hover sobre cualquier <b>slider</b> para ver qué cambia.<br>
          • Selección: click en el canvas (o en /LAYERS).<br>
          • Gizmo: <span class="kbd">W</span> move · <span class="kbd">E</span> rotate · <span class="kbd">R</span>
          scale.<br>
          • Quick tweak: <span class="kbd">Shift</span> + drag = material / post (dependiendo si hay objeto
          seleccionado).<br>
          • Pausa animaciones: botón <b>Pause</b> o <span class="kbd">Space</span>.<br>
          • Export GLB: exporta solo los objetos del editor (no Ground).<br>
        </div>

        <div class="footer">
          ✅ Layers (rename / hide / lock / solo)<br>
          ✅ Presets globales + presets por objeto<br>
          ✅ Color pickers (material + background)<br>
          ✅ Export GLB (subset) + PNG + Video
        </div>
      </div>
    </aside>

    <main class="right">
      <div class="top-right">
        <span class="status-dot"></span>
        <span id="statusText">WebGL: OK | 203×964 | PR 1.00 | LIVE</span>
      </div>
      <canvas id="c" data-engine="three.js r160" width="203" height="964" style="touch-action: none;"></canvas>
    </main>
  </div>

  <!-- SECTION: SCRIPTS -->
  <!--
    BLOQUE: Lógica principal JS (modular, Three.js, UI, render, presets, export, etc.)
    Qué hace: Orquesta toda la lógica de la app, desde inicialización hasta render loop y export.
    Destino Vite: src/main.ts (entrypoint), src/core/* (renderer, scene, loop), src/ui/* (UI y eventos), src/state/* (presets, storage), src/shaders/* (GLSL inline)
    No tocar: Contratos críticos (IDs DOM, keys localStorage, nombres uniforms)
  -->
  <script type="module">
    // BLOQUE: Imports de dependencias Three.js y addons
    // Qué hace: Importa todos los módulos necesarios para 3D, controles, loaders, postprocesado, etc.
    // Destino Vite: Instalar en package.json y usar imports equivalentes en src/main.ts
    import * as THREE from "three";
    import { OrbitControls } from "three/addons/controls/OrbitControls.js";
    import { TransformControls } from "three/addons/controls/TransformControls.js";
    import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
    import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
    import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
    import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
    import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
    import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
    import { MarchingCubes } from "three/addons/objects/MarchingCubes.js";
    import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

    // -------------------------
    // BLOQUE: UI / DOM
    // Qué hace: Obtiene referencias a todos los elementos del DOM (canvas, sliders, botones, etc.)
    // Destino Vite: src/ui/* (handlers y binding), index.html (estructura DOM)
    // No tocar: IDs y clases de elementos
    // -------------------------
    const canvas = document.getElementById("c");
    const statusText = document.getElementById("statusText");
    const selName = document.getElementById("selName");
    const layersEl = document.getElementById("layers");

    const matColorEl = document.getElementById("matColor");
    const emColorEl = document.getElementById("emColor");
    const bgColorEl = document.getElementById("bgColor");
    const accentColorEl = document.getElementById("accentColor");

    const slidersMaterial = document.getElementById("slidersMaterial");
    const slidersDeform = document.getElementById("slidersDeform");
    const slidersPost = document.getElementById("slidersPost");
    const slidersBG = document.getElementById("slidersBG");
    const slidersRender = document.getElementById("slidersRender");
    const btnPlayPause = document.getElementById("btnPlayPause");

    // Presets DOM
    const presetKey = "eter_web3d_presets_v2";
    const objPresetKey = "eter_web3d_objpresets_v1";

    const presetNameEl = document.getElementById("presetName");
    const presetListEl = document.getElementById("presetList");
    const objPresetNameEl = document.getElementById("objPresetName");
    const objPresetListEl = document.getElementById("objPresetList");

    // -------------------------
    // BLOQUE: Inicialización del renderer, escena y cámara
    // Qué hace: Crea renderer, escena, cámara, entorno, luces y ground
    // Destino Vite: src/core/renderer.ts, src/core/scene.ts, src/core/camera.ts
    // No tocar: settings importantes (antialias, toneMapping, outputColorSpace, canvas id)
    // -------------------------
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(bgColorEl.value);

    const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 200);
    camera.position.set(2.4, 1.6, 3.2);

    // Environment (no network)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
    scene.environment = envTex;

    // Lights
    const keyL = new THREE.DirectionalLight(0xffffff, 1.25); keyL.position.set(3, 4, 2);
    const fillL = new THREE.DirectionalLight(0xffffff, 0.65); fillL.position.set(-3, 2, -2);
    const ambL = new THREE.AmbientLight(0xffffff, 0.35);
    scene.add(keyL, fillL, ambL);

    // Ground reference (not selectable / not exported)
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 30),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(bgColorEl.value), roughness: 1, metalness: 0 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1.0;
    ground.name = "Ground";
    ground.userData._neverSelect = true;
    ground.userData._neverExport = true;
    scene.add(ground);

    // Controls
    // BLOQUE: Input / Controls (OrbitControls, TransformControls)
    // Qué hace: Inicializa controles de cámara y transformaciones, y gestiona eventos de dragging
    // Destino Vite: src/core/input.ts, src/ui/* si es UI-driven
    const orbit = new OrbitControls(camera, canvas);
    orbit.enableDamping = true;

    const transform = new TransformControls(camera, canvas);
    scene.add(transform);
    transform.addEventListener("dragging-changed", (e) => { orbit.enabled = !e.value; });

    // -------------------------
    // IMPORTANT FIX:
    // No usamos transform.getHelper() (no existe en algunas builds).
    // Para evitar seleccionar el gizmo y bucles, excluimos cualquier objeto
    // que tenga a TransformControls como ancestro (ver isInTransformGizmo).
    // -------------------------

    // -------------------------
    // Postprocessing
    // BLOQUE: Postprocesado (EffectComposer, Bloom, Chromatic Aberration, Grain)
    // Qué hace: Configura la cadena de postprocesado de la escena
    // Destino Vite: src/core/fx.ts o src/core/post.ts
    // -------------------------
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));

    const bloomPass = new UnrealBloomPass(new THREE.Vector2(1024, 1024), 0.35, 0.7, 0.85);
    composer.addPass(bloomPass);

    const ChromAberrationShader = {
      uniforms: { tDiffuse: { value: null }, uAmount: { value: 0.0015 }, uAngle: { value: 0.0 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
      fragmentShader: `
        uniform sampler2D tDiffuse; uniform float uAmount; uniform float uAngle; varying vec2 vUv;
        void main(){
          vec2 dir = vec2(cos(uAngle), sin(uAngle));
          vec2 off = dir * uAmount;
          float r = texture2D(tDiffuse, vUv + off).r;
          float g = texture2D(tDiffuse, vUv).g;
          float b = texture2D(tDiffuse, vUv - off).b;
          gl_FragColor = vec4(r,g,b,1.0);
        }
      `
    };
    const caPass = new ShaderPass(ChromAberrationShader);
    composer.addPass(caPass);

    const GrainShader = {
      uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uAmount: { value: 0.06 }, uScale: { value: 900.0 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
      fragmentShader: `
        precision highp float;
        uniform sampler2D tDiffuse; uniform float uTime; uniform float uAmount; uniform float uScale; varying vec2 vUv;
        float hash(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
        void main(){
          vec4 c = texture2D(tDiffuse, vUv);
          float n = hash(floor(vUv*uScale) + fract(uTime)*100.0) - 0.5;
          float l = dot(c.rgb, vec3(0.2126,0.7152,0.0722));
          c.rgb += (n * uAmount) * mix(0.6, 1.0, l);
          gl_FragColor = vec4(c.rgb, 1.0);
        }
      `
    };
    const grainPass = new ShaderPass(GrainShader);
    composer.addPass(grainPass);

    // -------------------------
    // Materials
    // BLOQUE: Materiales (chrome, glass, iridescent)
    // Qué hace: Define funciones para crear materiales físicos personalizados
    // Destino Vite: src/core/materials.ts
    // -------------------------
    function makeChrome() {
      return new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        metalness: 1.0,
        roughness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        envMapIntensity: 1.2
      });
    }
    function makeGlass() {
      return new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        metalness: 0.0,
        roughness: 0.05,
        transmission: 1.0,
        thickness: 0.6,
        ior: 1.35,
        envMapIntensity: 1.25,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06
      });
    }
    function makeIridescent() {
      const m = makeGlass();
      m.iridescence = 1.0;
      m.iridescenceIOR = 1.3;
      m.iridescenceThicknessRange = [120, 420];
      m.roughness = 0.06;
      return m;
    }

    // -------------------------
    // Helpers
    // BLOQUE: Helpers de selección y utilidades
    // Qué hace: Maneja selección de objetos, raycasting, exclusión de gizmo, etc.
    // Destino Vite: src/core/selection.ts o src/ui/selection.ts
    // -------------------------
    let selected = null;
    let soloTarget = null;

    function getSelectableRoots() {
      return scene.children.filter(o => o.userData?._rootSelectable);
    }

    function setSelected(obj) {
      selected = obj;
      transform.detach();

      if (obj && obj.userData?.locked) {
        // locked: no gizmo
      } else if (obj && obj.isObject3D) {
        transform.attach(obj);
      }

      selName.textContent = obj ? (obj.name || obj.type) : "—";
      refreshAllUI();
      refreshLayers();
    }

    // ✅ FIX: excluir todo lo que sea parte del TransformControls (sin getHelper)
    function isInTransformGizmo(object) {
      if (!object) return false;
      let o = object;
      while (o) {
        if (o === transform) return true;
        o = o.parent;
      }
      return false;
    }

    // Raycast select
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    canvas.addEventListener("pointerdown", (e) => {
      if (transform.dragging) return;
      if (e.shiftKey) return;

      const rect = canvas.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);

      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(scene.children, true)
        .filter(h =>
          h.object &&
          h.object.isMesh &&
          h.object !== ground &&
          !h.object.userData?._neverSelect &&
          !isInTransformGizmo(h.object)
        );

      if (hits.length) {
        let o = hits[0].object;
        while (o.parent && o.parent !== scene && !o.userData._rootSelectable) o = o.parent;
        setSelected(o);
      } else {
        soloTarget = null;
        applySolo();
        setSelected(null);
      }
    });

    // Keyboard tools
    window.addEventListener("keydown", (e) => {
      if (e.code === "Space") {
        if (isTypingTarget(document.activeElement)) return;
        e.preventDefault();
        togglePause();
        return;
      }

      if (e.key === "w" || e.key === "W") transform.setMode("translate");
      if (e.key === "e" || e.key === "E") transform.setMode("rotate");
      if (e.key === "r" || e.key === "R") transform.setMode("scale");
      if (e.key === "Delete") deleteSelected();
      if (e.key === "Escape") {
        soloTarget = null;
        applySolo();
        setSelected(null);
      }
    });

    function deleteSelected() {
      if (!selected) return;
      transform.detach();
      scene.remove(selected);

      selected.traverse?.(n => {
        if (n.isMesh) {
          n.geometry?.dispose?.();
          if (Array.isArray(n.material)) n.material.forEach(m => m?.dispose?.());
          else n.material?.dispose?.();
        }
      });

      selected = null;
      selName.textContent = "—";
      refreshAllUI();
      refreshLayers();
    }

    // -------------------------
    // Deform
    // BLOQUE: Deformación de geometría (ruido en vértices)
    // Qué hace: Aplica deformación procedural a los meshes seleccionados
    // Destino Vite: src/core/deform.ts, src/ui/deform.ts
    // -------------------------
    const deform = { enabled: 0, amount: 0.20, scale: 2.2, speed: 0.35 };

    function applyDeformToMaterial(material) {
      material.userData._deformPatched = true;
      material.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = { value: 0 };
        shader.uniforms.uDeformEnabled = { value: deform.enabled };
        shader.uniforms.uDeformAmount = { value: deform.amount };
        shader.uniforms.uDeformScale = { value: deform.scale };
        shader.uniforms.uDeformSpeed = { value: deform.speed };

        shader.vertexShader = shader.vertexShader
          .replace("#include <common>", `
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
          `)
          .replace("#include <begin_vertex>", `
            #include <begin_vertex>
            if(uDeformEnabled > 0.5){
              float t = uTime * uDeformSpeed;
              vec3 p = transformed * uDeformScale + vec3(t, -t*0.7, t*0.35);
              float n = noise3(p) - 0.5;
              transformed += normal * (n * uDeformAmount);
            }
          `);

        material.userData._shader = shader;
      };
      material.needsUpdate = true;
    }

    function patchMeshForDeform(mesh) {
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (!m || m.userData?._deformPatched) continue;
        applyDeformToMaterial(m);
      }
    }

    // -------------------------
    // Metaballs
    // BLOQUE: Metaballs (MarchingCubes)
    // Qué hace: Añade y gestiona objetos metaballs en la escena
    // Destino Vite: src/core/metaballs.ts
    // -------------------------
    function addMetaballs() {
      const mat = makeIridescent();
      const effect = new MarchingCubes(44, mat, true, true);
      effect.position.set(0, 0, 0);
      effect.scale.set(1.35, 1.35, 1.35);
      effect.name = "Metaballs";
      effect.userData._rootSelectable = true;
      effect.userData.locked = false;
      effect.userData.visible = true;

      effect.enableUvs = false;
      effect.enableColors = false;
      effect.isolation = 70;

      effect.userData.balls = [
        { x: 0.35, y: 0.30, z: 0.50, r: 0.55 },
        { x: 0.65, y: 0.55, z: 0.35, r: 0.50 },
        { x: 0.45, y: 0.62, z: 0.62, r: 0.48 },
        { x: 0.58, y: 0.35, z: 0.65, r: 0.52 }
      ];

      scene.add(effect);
      setSelected(effect);
      refreshLayers();
      return effect;
    }

    // -------------------------
    // Primitives
    // BLOQUE: Primitivas (Sphere, Plane)
    // Qué hace: Añade primitivas 3D a la escena
    // Destino Vite: src/core/primitives.ts
    // -------------------------
    function addSphere() {
      const geo = new THREE.SphereGeometry(0.75, 96, 96);
      const mesh = new THREE.Mesh(geo, makeIridescent());
      mesh.position.set(0, 0, 0);
      mesh.name = "Sphere";
      mesh.userData._rootSelectable = true;
      mesh.userData.locked = false;
      mesh.userData.visible = true;
      scene.add(mesh);
      patchMeshForDeform(mesh);
      setSelected(mesh);
      refreshLayers();
      return mesh;
    }

    function addPlane() {
      const geo = new THREE.PlaneGeometry(2.0, 2.0, 180, 180);
      const mesh = new THREE.Mesh(geo, makeGlass());
      mesh.rotation.x = -Math.PI / 2.4;
      mesh.position.set(0, -0.1, 0);
      mesh.name = "Plane";
      mesh.userData._rootSelectable = true;
      mesh.userData.locked = false;
      mesh.userData.visible = true;
      scene.add(mesh);
      patchMeshForDeform(mesh);
      setSelected(mesh);
      refreshLayers();
      return mesh;
    }

    // -------------------------
    // Import GLB
    // BLOQUE: Carga de assets (GLB/GLTF)
    // Qué hace: Permite importar modelos 3D externos y adaptarlos a la escena
    // Destino Vite: src/core/assets.ts, src/assets/
    // -------------------------
    const loader = new GLTFLoader();
    const fileGlb = document.getElementById("fileGlb");
    fileGlb.addEventListener("change", () => {
      const f = fileGlb.files?.[0];
      if (!f) return;
      const url = URL.createObjectURL(f);
      loader.load(url, (gltf) => {
        URL.revokeObjectURL(url);
        const root = gltf.scene;
        root.name = f.name.replace(/\.(glb|gltf)$/i, "");
        root.userData._rootSelectable = true;
        root.userData.locked = false;
        root.userData.visible = true;
        root.position.set(0, 0, 0);
        scene.add(root);

        root.traverse((n) => {
          if (n.isMesh) {
            let m = n.material;
            if (Array.isArray(m)) m = m[0];
            if (m && !m.isMeshPhysicalMaterial) {
              const phys = new THREE.MeshPhysicalMaterial({
                color: m.color?.clone?.() ?? new THREE.Color(0xffffff),
                metalness: m.metalness ?? 0.0,
                roughness: m.roughness ?? 0.35,
                transmission: 0.0,
                envMapIntensity: 1.0
              });
              n.material = phys;
            }
            patchMeshForDeform(n);
          }
        });

        setSelected(root);
        frameSelected();
        refreshLayers();
      }, undefined, (err) => {
        console.error(err);
        alert("No se pudo cargar el GLB/GLTF.");
      });
    });

    // -------------------------
    // Frame selected
    // BLOQUE: Enfoque de cámara al objeto seleccionado
    // Qué hace: Centra y ajusta la cámara al objeto activo
    // Destino Vite: src/core/camera.ts
    // -------------------------
    function frameSelected() {
      const obj = selected;
      if (!obj) return;
      const box = new THREE.Box3().setFromObject(obj);
      const size = box.getSize(new THREE.Vector3()).length();
      const center = box.getCenter(new THREE.Vector3());
      orbit.target.copy(center);
      camera.position.copy(center).add(new THREE.Vector3(1, 0.6, 1).normalize().multiplyScalar(Math.max(2.0, size * 1.2)));
      camera.near = Math.max(0.01, size / 100);
      camera.far = Math.max(50, size * 20);
      camera.updateProjectionMatrix();
    }

    // -------------------------
    // Solo / Visibility / Lock
    // BLOQUE: Gestión de visibilidad, solo y lock de objetos
    // Qué hace: Permite mostrar/ocultar, bloquear y aislar objetos
    // Destino Vite: src/core/visibility.ts, src/ui/layers.ts
    // -------------------------
    function applyVisibility() {
      for (const o of getSelectableRoots()) {
        const vis = (o.userData.visible !== false);
        o.visible = vis;
      }
    }

    function applySolo() {
      if (!soloTarget) {
        for (const o of getSelectableRoots()) {
          o.visible = (o.userData.visible !== false);
        }
        return;
      }
      for (const o of getSelectableRoots()) {
        o.visible = (o === soloTarget) && (o.userData.visible !== false);
      }
    }

    function toggleLock(obj) {
      if (!obj) return;
      obj.userData.locked = !obj.userData.locked;
      if (selected === obj) {
        transform.detach();
        if (!obj.userData.locked) transform.attach(obj);
      }
      refreshLayers();
    }

    // -------------------------
    // Layers UI
    // BLOQUE: UI de capas (layers)
    // Qué hace: Renderiza y gestiona la lista de objetos/capas en la UI
    // Destino Vite: src/ui/layers.ts
    // -------------------------
    function refreshLayers() {
      layersEl.innerHTML = "";
      const roots = getSelectableRoots();

      if (!roots.length) {
        layersEl.innerHTML = `<div class="hint">No objects.</div>`;
        return;
      }

      for (const o of roots) {
        const row = document.createElement("div");
        row.className = "layer" + (selected === o ? " selected" : "");

        const name = document.createElement("input");
        name.className = "name";
        name.value = o.name || o.type || "Object";
        name.addEventListener("change", () => {
          o.name = name.value.trim() || o.name;
          if (selected === o) selName.textContent = o.name;
        });

        const eye = document.createElement("button");
        eye.className = "iconbtn" + ((o.userData.visible !== false) ? " active" : "");
        eye.title = "Visible";
        eye.textContent = "👁";
        eye.addEventListener("click", (ev) => {
          ev.stopPropagation();
          o.userData.visible = !(o.userData.visible !== false);
          applyVisibility();
          applySolo();
          refreshLayers();
        });

        const lock = document.createElement("button");
        lock.className = "iconbtn" + (o.userData.locked ? " active" : "");
        lock.title = "Lock";
        lock.textContent = "🔒";
        lock.addEventListener("click", (ev) => {
          ev.stopPropagation();
          toggleLock(o);
        });

        const pin = document.createElement("button");
        pin.className = "iconbtn" + ((soloTarget === o) ? " active" : "");
        pin.title = "Solo";
        pin.textContent = "🧷";
        pin.addEventListener("click", (ev) => {
          ev.stopPropagation();
          soloTarget = (soloTarget === o) ? null : o;
          applySolo();
          refreshLayers();
        });

        row.addEventListener("click", () => {
          setSelected(o);
        });

        row.appendChild(name);
        row.appendChild(eye);
        row.appendChild(lock);
        row.appendChild(pin);
        layersEl.appendChild(row);
      }
    }

    // -------------------------
    // UI helpers (sliders)
    // BLOQUE: Helpers para sliders UI
    // Qué hace: Crea y gestiona sliders para parámetros de materiales, deform, post, etc.
    // Destino Vite: src/ui/addSlider.ts
    // -------------------------
    function addSlider(container, { label, tip = "", min, max, step, get, set, fmt = (v) => v.toFixed(2) }) {
      const wrap = document.createElement("div");
      wrap.className = "slider";
      const meta = document.createElement("div");
      meta.className = "meta";
      const k = document.createElement("div"); k.className = "k"; k.textContent = label;
      const tt = tip || label;
      wrap.title = tt;
      meta.title = tt;
      k.title = tt;
      const v = document.createElement("div"); v.className = "v"; v.textContent = fmt(get());
      meta.appendChild(k); meta.appendChild(v);

      const r = document.createElement("input");
      r.type = "range"; r.min = min; r.max = max; r.step = step; r.value = get();
      r.title = (tip || label);
      v.title = (tip || label);
      r.addEventListener("input", () => {
        set(parseFloat(r.value));
        v.textContent = fmt(get());
      });

      wrap.appendChild(meta);
      wrap.appendChild(r);
      container.appendChild(wrap);
    }

    function firstPhysicalMaterial(obj) {
      if (!obj) return null;
      if (obj instanceof MarchingCubes && obj.material?.isMeshPhysicalMaterial) return obj.material;

      let found = null;
      obj.traverse?.((n) => {
        if (found) return;
        if (n.isMesh) {
          const m = Array.isArray(n.material) ? n.material[0] : n.material;
          if (m && m.isMeshPhysicalMaterial) found = m;
        }
      });
      return found;
    }

    // -------------------------
    // MATERIAL UI + Color pickers
    // BLOQUE: UI de materiales y color pickers
    // Qué hace: Sincroniza sliders y color pickers con el material seleccionado
    // Destino Vite: src/ui/material.ts
    // -------------------------
    function refreshMaterialUI() {
      slidersMaterial.innerHTML = "";
      const m = firstPhysicalMaterial(selected);

      if (!m) {
        slidersMaterial.innerHTML = `<div class="hint">Seleccioná un objeto con material editable.</div>`;
        matColorEl.disabled = true;
        emColorEl.disabled = true;
        return;
      }

      matColorEl.disabled = false;
      emColorEl.disabled = false;
      matColorEl.value = "#" + m.color.getHexString();
      emColorEl.value = "#" + (m.emissive ? m.emissive.getHexString() : "000000");

      addSlider(slidersMaterial, {
        label: "Env Intensity", tip: "Intensidad del environment map en el material: controla cuánta reflexión/iluminación PBR recibe.", min: 0, max: 3, step: 0.01,
        get: () => m.envMapIntensity ?? 1,
        set: (v) => { m.envMapIntensity = v; m.needsUpdate = true; }
      });
      addSlider(slidersMaterial, {
        label: "Metalness", tip: "Cuán metálico se ve el material. 0 = dieléctrico (plástico/vidrio), 1 = metal.", min: 0, max: 1, step: 0.01,
        get: () => m.metalness ?? 0,
        set: (v) => { m.metalness = v; m.needsUpdate = true; }
      });
      addSlider(slidersMaterial, {
        label: "Roughness", tip: "Rugosidad microscópica: 0 = espejo, 1 = mate.", min: 0, max: 1, step: 0.01,
        get: () => m.roughness ?? 0.3,
        set: (v) => { m.roughness = v; m.needsUpdate = true; }
      });
      addSlider(slidersMaterial, {
        label: "Transmission", tip: "Transparencia tipo vidrio (PBR). 0 = opaco, 1 = vidrio.", min: 0, max: 1, step: 0.01,
        get: () => m.transmission ?? 0,
        set: (v) => { m.transmission = v; m.needsUpdate = true; }
      });
      addSlider(slidersMaterial, {
        label: "Thickness", tip: "Grosor óptico del vidrio (afecta absorción/refracción).", min: 0, max: 2, step: 0.01,
        get: () => m.thickness ?? 0,
        set: (v) => { m.thickness = v; m.needsUpdate = true; }
      });
      addSlider(slidersMaterial, {
        label: "IOR", tip: "Índice de refracción (1.0 aire, ~1.33 agua, ~1.5 vidrio).", min: 1.0, max: 1.8, step: 0.001,
        get: () => m.ior ?? 1.35,
        set: (v) => { m.ior = v; m.needsUpdate = true; },
        fmt: (v) => v.toFixed(3)
      });
      addSlider(slidersMaterial, {
        label: "Clearcoat", tip: "Capa extra brillante encima (barniz) para highlights limpios.", min: 0, max: 1, step: 0.01,
        get: () => m.clearcoat ?? 0,
        set: (v) => { m.clearcoat = v; m.needsUpdate = true; }
      });
      addSlider(slidersMaterial, {
        label: "Clearcoat Rough", tip: "Rugosidad del clearcoat: más alto = barniz más difuso.", min: 0, max: 1, step: 0.01,
        get: () => m.clearcoatRoughness ?? 0,
        set: (v) => { m.clearcoatRoughness = v; m.needsUpdate = true; }
      });
      if ("iridescence" in m) {
        addSlider(slidersMaterial, {
          label: "Iridescence", tip: "Efecto tornasolado (cambia con el ángulo).", min: 0, max: 1, step: 0.01,
          get: () => m.iridescence ?? 0,
          set: (v) => { m.iridescence = v; m.needsUpdate = true; }
        });
        addSlider(slidersMaterial, {
          label: "Iridescence IOR", tip: "IOR usado para calcular el tornasol (interferencia).", min: 1.0, max: 1.8, step: 0.001,
          get: () => m.iridescenceIOR ?? 1.3,
          set: (v) => { m.iridescenceIOR = v; m.needsUpdate = true; },
          fmt: (v) => v.toFixed(3)
        });
      }
    }

    matColorEl.addEventListener("input", () => {
      const m = firstPhysicalMaterial(selected);
      if (!m) return;
      m.color.set(matColorEl.value);
      m.needsUpdate = true;
    });
    emColorEl.addEventListener("input", () => {
      const m = firstPhysicalMaterial(selected);
      if (!m || !m.emissive) return;
      m.emissive.set(emColorEl.value);
      m.needsUpdate = true;
    });

    // -------------------------
    // DEFORM UI
    // BLOQUE: UI de deformación
    // Qué hace: Sliders y controles para deformación de objetos
    // Destino Vite: src/ui/deform.ts
    // -------------------------
    function refreshDeformUI() {
      slidersDeform.innerHTML = "";
      addSlider(slidersDeform, {
        label: "Deform Enabled", tip: "Activa/desactiva la deformación por ruido en los vértices del objeto.", min: 0, max: 1, step: 1,
        get: () => deform.enabled,
        set: (v) => { deform.enabled = v; }
      });
      addSlider(slidersDeform, {
        label: "Deform Amount", tip: "Fuerza de la deformación (cuánto se desplaza el mesh).", min: 0, max: 1.2, step: 0.01,
        get: () => deform.amount,
        set: (v) => { deform.amount = v; }
      });
      addSlider(slidersDeform, {
        label: "Deform Scale", tip: "Escala del ruido (tamaño de las ondulaciones).", min: 0.2, max: 10, step: 0.01,
        get: () => deform.scale,
        set: (v) => { deform.scale = v; }
      });
      addSlider(slidersDeform, {
        label: "Deform Speed", tip: "Velocidad de la animación del ruido (solo si no está en Pause).", min: 0, max: 3, step: 0.01,
        get: () => deform.speed,
        set: (v) => { deform.speed = v; }
      });
      if (selected instanceof MarchingCubes) {
        addSlider(slidersDeform, {
          label: "Metaballs Isolation", tip: "Nivel de “umbral” del marching cubes: cambia cuánto se fusionan/separan las metaballs.", min: 10, max: 120, step: 1,
          get: () => selected.isolation,
          set: (v) => { selected.isolation = v; }
        });
      }
    }

    // -------------------------
    // BG UI
    // BLOQUE: UI de fondo y luces
    // Qué hace: Sliders y color pickers para fondo y acento de luces
    // Destino Vite: src/ui/background.ts
    // -------------------------
    const bg = { exposure: 1.0, lightIntensity: 1.0 };

    function applyBG() {
      scene.background = new THREE.Color(bgColorEl.value);
      ground.material.color.set(bgColorEl.value);

      const ac = new THREE.Color(accentColorEl.value);
      keyL.color = ac.clone().lerp(new THREE.Color(0xffffff), 0.65);
      fillL.color = ac.clone().lerp(new THREE.Color(0xffffff), 0.80);

      keyL.intensity = 1.25 * bg.lightIntensity;
      fillL.intensity = 0.65 * bg.lightIntensity;
      ambL.intensity = 0.35 * bg.lightIntensity;

      renderer.toneMappingExposure = bg.exposure;
    }

    bgColorEl.addEventListener("input", applyBG);
    accentColorEl.addEventListener("input", applyBG);

    function refreshBGUI() {
      slidersBG.innerHTML = "";
      addSlider(slidersBG, {
        label: "Exposure", tip: "Exposición global (brillo) del render (tone mapping).", min: 0.2, max: 2.0, step: 0.01,
        get: () => bg.exposure,
        set: (v) => { bg.exposure = v; applyBG(); },
        fmt: (v) => v.toFixed(2)
      });
      addSlider(slidersBG, {
        label: "Light Intensity", tip: "Multiplicador de intensidad de luces de la escena.", min: 0.0, max: 2.0, step: 0.01,
        get: () => bg.lightIntensity,
        set: (v) => { bg.lightIntensity = v; applyBG(); },
        fmt: (v) => v.toFixed(2)
      });
    }

    // -------------------------
    // POST UI
    // BLOQUE: UI de postprocesado
    // Qué hace: Sliders para efectos de postprocesado (bloom, aberración, grano)
    // Destino Vite: src/ui/post.ts
    // -------------------------

    // -------------------------
    // RENDER UI
    // BLOQUE: UI de calidad de render
    // Qué hace: Slider para pixel ratio (nitidez)
    // Destino Vite: src/ui/render.ts
    // -------------------------
    function refreshRenderUI() {
      if (!slidersRender) return;
      slidersRender.innerHTML = "";
      addSlider(slidersRender, {
        label: "Render Quality",
        tip: "Sube/baja la nitidez del canvas (pixel ratio). Más alto = más nítido pero más pesado para la GPU.",
        min: 0.5, max: 2.5, step: 0.01,
        get: () => render.quality,
        set: (v) => { render.quality = v; applyRenderQuality(); },
        fmt: (v) => "×" + v.toFixed(2)
      });
    }
    function refreshPostUI() {
      slidersPost.innerHTML = "";
      addSlider(slidersPost, {
        label: "Bloom Strength", tip: "Intensidad del bloom (glow) en zonas brillantes.", min: 0, max: 2.5, step: 0.01,
        get: () => bloomPass.strength,
        set: (v) => { bloomPass.strength = v; }
      });
      addSlider(slidersPost, {
        label: "Bloom Radius", tip: "Extensión/suavidad del bloom alrededor de highlights.", min: 0, max: 1.5, step: 0.01,
        get: () => bloomPass.radius,
        set: (v) => { bloomPass.radius = v; }
      });
      addSlider(slidersPost, {
        label: "Bloom Threshold", tip: "Umbral del bloom: más alto = solo brilla lo muy brillante.", min: 0, max: 1.0, step: 0.01,
        get: () => bloomPass.threshold,
        set: (v) => { bloomPass.threshold = v; }
      });
      addSlider(slidersPost, {
        label: "Chromatic Amount", tip: "Cantidad de aberración cromática (separación RGB en bordes).", min: 0, max: 0.01, step: 0.0001,
        get: () => caPass.uniforms.uAmount.value,
        set: (v) => { caPass.uniforms.uAmount.value = v; },
        fmt: (v) => v.toFixed(4)
      });
      addSlider(slidersPost, {
        label: "Chromatic Angle", tip: "Dirección/ángulo de la aberración cromática.", min: 0, max: 6.283, step: 0.001,
        get: () => caPass.uniforms.uAngle.value,
        set: (v) => { caPass.uniforms.uAngle.value = v; },
        fmt: (v) => v.toFixed(3)
      });
      addSlider(slidersPost, {
        label: "Grain Amount", tip: "Cantidad de grano/ruido cinematográfico.", min: 0, max: 0.25, step: 0.001,
        get: () => grainPass.uniforms.uAmount.value,
        set: (v) => { grainPass.uniforms.uAmount.value = v; },
        fmt: (v) => v.toFixed(3)
      });
      addSlider(slidersPost, {
        label: "Grain Scale", tip: "Tamaño del grano (más alto = grano más fino).", min: 200, max: 2000, step: 10,
        get: () => grainPass.uniforms.uScale.value,
        set: (v) => { grainPass.uniforms.uScale.value = v; },
        fmt: (v) => Math.round(v).toString()
      });
    }

    // -------------------------
    // Apply material preset
    // BLOQUE: Aplicar presets de material
    // Qué hace: Permite aplicar materiales predefinidos a objetos
    // Destino Vite: src/ui/material.ts
    // -------------------------
    function applyMaterialPreset(presetFn) {
      if (!selected) return;

      if (selected instanceof MarchingCubes) {
        selected.material?.dispose?.();
        selected.material = presetFn();
        refreshMaterialUI();
        return;
      }

      selected.traverse?.((n) => {
        if (n.isMesh) {
          n.material?.dispose?.();
          n.material = presetFn();
          patchMeshForDeform(n);
        }
      });

      refreshMaterialUI();
    }

    // -------------------------
    // Mouse tweak mode (Shift + drag)
    // BLOQUE: Tweak rápido de parámetros con Shift+drag
    // Qué hace: Permite modificar roughness/transmission/bloom con gestos rápidos
    // Destino Vite: src/ui/tweak.ts
    // -------------------------
    let tweaking = false;
    let lastX = 0, lastY = 0;

    canvas.addEventListener("pointerdown", (e) => {
      if (!e.shiftKey) return;
      tweaking = true;
      lastX = e.clientX; lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointerup", (e) => {
      tweaking = false;
      try { canvas.releasePointerCapture(e.pointerId); } catch { }
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!tweaking) return;
      const dx = (e.clientX - lastX) / 260;
      const dy = (e.clientY - lastY) / 260;
      lastX = e.clientX; lastY = e.clientY;

      const m = firstPhysicalMaterial(selected);
      if (m) {
        m.roughness = THREE.MathUtils.clamp((m.roughness ?? 0.3) + dx, 0, 1);
        if ("transmission" in m) {
          m.transmission = THREE.MathUtils.clamp((m.transmission ?? 0) - dy, 0, 1);
        } else {
          m.metalness = THREE.MathUtils.clamp((m.metalness ?? 0) - dy, 0, 1);
        }
        m.needsUpdate = true;
        refreshMaterialUI();
      } else {
        bloomPass.strength = THREE.MathUtils.clamp(bloomPass.strength + dx, 0, 2.5);
        caPass.uniforms.uAmount.value = THREE.MathUtils.clamp(caPass.uniforms.uAmount.value - dy * 0.002, 0, 0.01);
        refreshPostUI();
      }
    });
    canvas.addEventListener("wheel", (e) => {
      if (!e.shiftKey) return;
      e.preventDefault();
      const delta = Math.sign(e.deltaY) * 0.06;
      bloomPass.strength = THREE.MathUtils.clamp(bloomPass.strength - delta, 0, 2.5);
      refreshPostUI();
    }, { passive: false });

    // -------------------------
    // Deform uniforms + metaballs update
    // BLOQUE: Actualización de uniforms de deform y metaballs
    // Qué hace: Sincroniza uniforms animados en el render loop
    // Destino Vite: src/core/loop.ts
    // -------------------------
    const clock = new THREE.Clock();

    // -------------------------
    // Pause / Play (Space)
    // BLOQUE: Pausa y play de la animación
    // Qué hace: Permite pausar/reanudar el loop con Space o botón
    // Destino Vite: src/core/loop.ts, src/ui/playpause.ts
    // -------------------------
    let paused = false;
    let frozenTime = 0;
    function isTypingTarget(el) {
      if (!el) return false;
      const tag = (el.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return true;
      if (el.isContentEditable) return true;
      return false;
    }
    function togglePause() {
      paused = !paused;
      if (paused) frozenTime = clock.getElapsedTime();
      if (btnPlayPause) btnPlayPause.textContent = paused ? "Play" : "Pause";
      // status refresh
      resize();
    }

    // -------------------------
    // Render Quality (pixel ratio multiplier)
    // BLOQUE: Calidad de render (pixel ratio)
    // Qué hace: Ajusta la nitidez del canvas
    // Destino Vite: src/ui/render.ts
    // -------------------------
    const render = { quality: (Math.min(2, (window.devicePixelRatio || 1)) / (window.devicePixelRatio || 1)) }; // multiplier over devicePixelRatio (default clamps to PR<=2)
    function applyRenderQuality() {
      const base = window.devicePixelRatio || 1;
      const pr = Math.min(3, Math.max(0.5, base * render.quality));
      renderer.setPixelRatio(pr);
      resize();
    }


    // BLOQUE: Actualización de uniforms de deformación
    // Qué hace: Propaga valores de deform a los shaders de materiales
    // Destino Vite: src/core/loop.ts
    function updateDeformUniforms(t) {
      scene.traverse((n) => {
        if (n.isMesh) {
          const mats = Array.isArray(n.material) ? n.material : [n.material];
          for (const m of mats) {
            const sh = m?.userData?._shader;
            if (sh) {
              sh.uniforms.uTime.value = t;
              sh.uniforms.uDeformEnabled.value = deform.enabled;
              sh.uniforms.uDeformAmount.value = deform.amount;
              sh.uniforms.uDeformScale.value = deform.scale;
              sh.uniforms.uDeformSpeed.value = deform.speed;
            }
          }
        }
      });
    }

    // BLOQUE: Animación de metaballs
    // Qué hace: Actualiza posiciones de las bolas metaball en el tiempo
    // Destino Vite: src/core/loop.ts
    function updateMetaballs(t) {
      scene.traverse((o) => {
        if (o instanceof MarchingCubes) {
          const tt = t * 0.35;
          o.reset();
          const balls = o.userData.balls || [];
          for (let i = 0; i < balls.length; i++) {
            const b = balls[i];
            const x = b.x + 0.08 * Math.sin(tt + i * 1.3);
            const y = b.y + 0.08 * Math.cos(tt * 1.1 + i * 1.7);
            const z = b.z + 0.08 * Math.sin(tt * 0.9 + i * 2.1);
            o.addBall(x, y, z, b.r, 12);
          }
          o.update();
        }
      });
    }

    // -------------------------
    // Resize
    // BLOQUE: Resize de renderer/camera/composer
    // Qué hace: Ajusta tamaños y aspect ratio al cambiar tamaño de ventana
    // Destino Vite: src/core/resize.ts
    // -------------------------
    function resize() {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      composer.setSize(w, h);
      statusText.textContent = `WebGL: OK | ${w}×${h} | PR ${renderer.getPixelRatio().toFixed(2)} | ${paused ? "PAUSED" : "LIVE"}`;
    }
    window.addEventListener("resize", resize);
    resize();
    applyRenderQuality();

    // -------------------------
    // Export: PNG / Video
    // BLOQUE: Exportar PNG y grabar video WebM
    // Qué hace: Permite exportar imagen y grabar video del canvas
    // Destino Vite: src/ui/export.ts
    // -------------------------
    document.getElementById("btnPng").addEventListener("click", () => {
      const a = document.createElement("a");
      a.download = "eter-web3d.png";
      a.href = canvas.toDataURL("image/png");
      a.click();
    });

    let mediaRecorder = null;
    let chunks = [];
    const btnRec = document.getElementById("btnRec");
    const btnStop = document.getElementById("btnStop");

    function startRecording() {
      const stream = canvas.captureStream(60);
      let mime = "video/webm;codecs=vp9";
      if (!MediaRecorder.isTypeSupported(mime)) mime = "video/webm;codecs=vp8";
      mediaRecorder = new MediaRecorder(stream, { mimeType: mime });
      chunks = [];
      mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: "video/webm" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "eter-web3d.webm";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      };
      mediaRecorder.start();
    }
    function stopRecording() {
      if (mediaRecorder && mediaRecorder.state !== "inactive") mediaRecorder.stop();
      mediaRecorder = null;
    }

    btnRec.addEventListener("click", () => {
      startRecording();
      btnRec.disabled = true;
      btnStop.disabled = false;
    });
    btnStop.addEventListener("click", () => {
      stopRecording();
      btnRec.disabled = false;
      btnStop.disabled = true;
    });

    // -------------------------
    // Export: GLB (subset)
    // BLOQUE: Exportar GLB (escena 3D)
    // Qué hace: Permite exportar la escena o subset como GLB
    // Destino Vite: src/ui/export.ts
    // -------------------------
    function marchingCubesToMesh(mc) {
      const geom = (typeof mc.generateBufferGeometry === "function")
        ? mc.generateBufferGeometry()
        : (mc.geometry?.clone?.() ?? null);
      if (!geom) return null;

      const mesh = new THREE.Mesh(geom, mc.material.clone());
      mesh.position.copy(mc.position);
      mesh.quaternion.copy(mc.quaternion);
      mesh.scale.copy(mc.scale);
      mesh.name = mc.name || "MetaballsBaked";
      return mesh;
    }

    function exportGLB() {
      const group = new THREE.Group();
      group.name = "ETER_EXPORT";

      for (const o of getSelectableRoots()) {
        if (o.userData.visible === false) continue;

        if (o instanceof MarchingCubes) {
          const baked = marchingCubesToMesh(o);
          if (baked) group.add(baked);
          continue;
        }

        const clone = o.clone(true);
        clone.traverse((n) => {
          if (n.isMesh) {
            n.geometry = n.geometry?.clone?.() ?? n.geometry;
            if (Array.isArray(n.material)) n.material = n.material.map(m => m?.clone?.() ?? m);
            else n.material = n.material?.clone?.() ?? n.material;
          }
        });
        group.add(clone);
      }

      const exporter = new GLTFExporter();
      exporter.parse(
        group,
        (result) => {
          const blob = new Blob([result], { type: "model/gltf-binary" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = "eter-scene.glb";
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 5000);
        },
        (err) => { console.error(err); alert("Error exportando GLB."); },
        { binary: true }
      );
    }
    document.getElementById("btnExportGLB").addEventListener("click", exportGLB);

    // -------------------------
    // Presets helpers
    // BLOQUE: Helpers de presets (globales y por objeto)
    // Qué hace: Serializa y aplica presets usando localStorage
    // Destino Vite: src/state/presets.ts
    // -------------------------
    function getStore(key) {
      try { return JSON.parse(localStorage.getItem(key) || "{}"); } catch { return {}; }
    }
    function setStore(key, obj) {
      localStorage.setItem(key, JSON.stringify(obj));
    }

    function refreshPresetLists() {
      const presets = getStore(presetKey);
      presetListEl.innerHTML = "";
      const names = Object.keys(presets).sort();
      if (!names.length) {
        const opt = document.createElement("option"); opt.value = ""; opt.textContent = "—";
        presetListEl.appendChild(opt);
      } else {
        for (const n of names) {
          const opt = document.createElement("option"); opt.value = n; opt.textContent = n;
          presetListEl.appendChild(opt);
        }
      }

      const objp = getStore(objPresetKey);
      objPresetListEl.innerHTML = "";
      const onames = Object.keys(objp).sort();
      if (!onames.length) {
        const opt = document.createElement("option"); opt.value = ""; opt.textContent = "—";
        objPresetListEl.appendChild(opt);
      } else {
        for (const n of onames) {
          const opt = document.createElement("option"); opt.value = n; opt.textContent = n;
          objPresetListEl.appendChild(opt);
        }
      }
    }

    function serializeMaterial(m) {
      if (!m || !m.isMeshPhysicalMaterial) return null;
      return {
        color: m.color.getHex(),
        emissive: (m.emissive ? m.emissive.getHex() : 0x000000),
        metalness: m.metalness ?? 0,
        roughness: m.roughness ?? 0.3,
        transmission: m.transmission ?? 0,
        thickness: m.thickness ?? 0,
        ior: m.ior ?? 1.35,
        envMapIntensity: m.envMapIntensity ?? 1.0,
        clearcoat: m.clearcoat ?? 0,
        clearcoatRoughness: m.clearcoatRoughness ?? 0,
        iridescence: m.iridescence ?? 0,
        iridescenceIOR: m.iridescenceIOR ?? 1.3,
        iridescenceThicknessRange: m.iridescenceThicknessRange ?? [120, 420]
      };
    }

    function applySerializedMaterial(m, rec) {
      if (!m || !rec) return;
      m.color.setHex(rec.color ?? 0xffffff);
      if (m.emissive) m.emissive.setHex(rec.emissive ?? 0x000000);
      m.metalness = rec.metalness ?? m.metalness;
      m.roughness = rec.roughness ?? m.roughness;
      if ("transmission" in m) m.transmission = rec.transmission ?? m.transmission;
      if ("thickness" in m) m.thickness = rec.thickness ?? m.thickness;
      if ("ior" in m) m.ior = rec.ior ?? m.ior;
      m.envMapIntensity = rec.envMapIntensity ?? m.envMapIntensity;
      m.clearcoat = rec.clearcoat ?? m.clearcoat;
      m.clearcoatRoughness = rec.clearcoatRoughness ?? m.clearcoatRoughness;
      if ("iridescence" in m) {
        m.iridescence = rec.iridescence ?? m.iridescence;
        m.iridescenceIOR = rec.iridescenceIOR ?? m.iridescenceIOR;
        m.iridescenceThicknessRange = rec.iridescenceThicknessRange ?? m.iridescenceThicknessRange;
      }
      m.needsUpdate = true;
    }

    function serializeRootObject(root) {
      const base = {
        name: root.name || root.type,
        type: (root instanceof MarchingCubes) ? "metaballs" : "object",
        position: root.position.toArray(),
        rotation: [root.rotation.x, root.rotation.y, root.rotation.z],
        scale: root.scale.toArray(),
        visible: root.userData.visible !== false,
        locked: !!root.userData.locked,
        material: serializeMaterial(firstPhysicalMaterial(root)),
        deform: { ...deform }
      };
      if (root instanceof MarchingCubes) {
        base.metaballs = { isolation: root.isolation, balls: root.userData.balls || [] };
      }
      return base;
    }

    function clearSceneObjects() {
      const roots = getSelectableRoots();
      for (const o of roots) {
        transform.detach();
        scene.remove(o);
        o.traverse?.(n => {
          if (n.isMesh) {
            n.geometry?.dispose?.();
            if (Array.isArray(n.material)) n.material.forEach(mm => mm?.dispose?.());
            else n.material?.dispose?.();
          }
        });
      }
      selected = null;
      soloTarget = null;
      applySolo();
      selName.textContent = "—";
    }

    function rebuildSceneFromGlobalPreset(p) {
      clearSceneObjects();

      bgColorEl.value = p.bgColor || "#f6f4ef";
      accentColorEl.value = p.accentColor || "#111111";
      bg.exposure = p.bg?.exposure ?? 1.0;
      bg.lightIntensity = p.bg?.lightIntensity ?? 1.0;

      bloomPass.strength = p.post?.bloomStrength ?? 0.35;
      bloomPass.radius = p.post?.bloomRadius ?? 0.7;
      bloomPass.threshold = p.post?.bloomThreshold ?? 0.85;
      caPass.uniforms.uAmount.value = p.post?.caAmount ?? 0.0015;
      caPass.uniforms.uAngle.value = p.post?.caAngle ?? 0.0;
      grainPass.uniforms.uAmount.value = p.post?.grainAmount ?? 0.06;
      grainPass.uniforms.uScale.value = p.post?.grainScale ?? 900;

      deform.enabled = p.deform?.enabled ?? 0;
      deform.amount = p.deform?.amount ?? 0.20;
      deform.scale = p.deform?.scale ?? 2.2;
      deform.speed = p.deform?.speed ?? 0.35;

      applyBG();

      for (const o of (p.objects || [])) {
        let created = null;
        if (o.type === "metaballs") {
          created = addMetaballs();
          created.isolation = o.metaballs?.isolation ?? created.isolation;
          created.userData.balls = o.metaballs?.balls ?? created.userData.balls;
        } else {
          created = addSphere();
        }

        created.name = o.name || created.name;
        created.position.fromArray(o.position);
        created.rotation.set(o.rotation[0], o.rotation[1], o.rotation[2]);
        created.scale.fromArray(o.scale);
        created.userData.visible = (o.visible !== false);
        created.userData.locked = !!o.locked;

        applySerializedMaterial(firstPhysicalMaterial(created), o.material);
      }

      applyVisibility();
      applySolo();
      refreshAllUI();
      refreshLayers();
    }

    // GLOBAL preset actions
    document.getElementById("btnSavePreset").addEventListener("click", () => {
      const name = (presetNameEl.value || "").trim();
      if (!name) { alert("Poné un nombre de preset."); return; }
      const objects = getSelectableRoots().map(serializeRootObject);
      const preset = {
        bgColor: bgColorEl.value,
        accentColor: accentColorEl.value,
        bg: { exposure: bg.exposure, lightIntensity: bg.lightIntensity },
        deform: { ...deform },
        post: {
          bloomStrength: bloomPass.strength,
          bloomRadius: bloomPass.radius,
          bloomThreshold: bloomPass.threshold,
          caAmount: caPass.uniforms.uAmount.value,
          caAngle: caPass.uniforms.uAngle.value,
          grainAmount: grainPass.uniforms.uAmount.value,
          grainScale: grainPass.uniforms.uScale.value
        },
        objects
      };
      const presets = getStore(presetKey);
      presets[name] = preset;
      setStore(presetKey, presets);
      refreshPresetLists();
      presetListEl.value = name;
    });

    document.getElementById("btnLoadPreset").addEventListener("click", () => {
      const name = presetListEl.value;
      const presets = getStore(presetKey);
      if (!presets[name]) return;
      rebuildSceneFromGlobalPreset(presets[name]);
      presetNameEl.value = name;
      const roots = getSelectableRoots();
      if (roots.length) setSelected(roots[0]);
      frameSelected();
    });

    document.getElementById("btnDeletePreset").addEventListener("click", () => {
      const name = presetListEl.value;
      const presets = getStore(presetKey);
      if (!presets[name]) return;
      delete presets[name];
      setStore(presetKey, presets);
      refreshPresetLists();
    });

    // OBJECT presets actions
    function serializeSelectedAsObjPreset() {
      if (!selected) return null;
      return serializeRootObject(selected);
    }

    function applyObjPresetToSelected(p) {
      if (!selected || !p) return;
      selected.name = p.name || selected.name;
      selected.position.fromArray(p.position);
      selected.rotation.set(p.rotation[0], p.rotation[1], p.rotation[2]);
      selected.scale.fromArray(p.scale);
      selected.userData.visible = (p.visible !== false);
      selected.userData.locked = !!p.locked;

      applySerializedMaterial(firstPhysicalMaterial(selected), p.material);

      if (selected instanceof MarchingCubes && p.metaballs) {
        selected.isolation = p.metaballs.isolation ?? selected.isolation;
        selected.userData.balls = p.metaballs.balls ?? selected.userData.balls;
      }

      if (p.deform) {
        deform.enabled = p.deform.enabled ?? deform.enabled;
        deform.amount = p.deform.amount ?? deform.amount;
        deform.scale = p.deform.scale ?? deform.scale;
        deform.speed = p.deform.speed ?? deform.speed;
      }

      applyVisibility();
      applySolo();
      refreshAllUI();
      refreshLayers();
    }

    document.getElementById("btnSaveObjPreset").addEventListener("click", () => {
      const name = (objPresetNameEl.value || "").trim();
      if (!name) { alert("Poné un nombre de obj preset."); return; }
      if (!selected) { alert("Seleccioná un objeto."); return; }
      const p = serializeSelectedAsObjPreset();
      const store = getStore(objPresetKey);
      store[name] = p;
      setStore(objPresetKey, store);
      refreshPresetLists();
      objPresetListEl.value = name;
    });

    document.getElementById("btnLoadObjPreset").addEventListener("click", () => {
      const name = objPresetListEl.value;
      const store = getStore(objPresetKey);
      if (!store[name]) return;
      if (!selected) { alert("Seleccioná un objeto."); return; }
      applyObjPresetToSelected(store[name]);
      objPresetNameEl.value = name;
    });

    document.getElementById("btnDeleteObjPreset").addEventListener("click", () => {
      const name = objPresetListEl.value;
      const store = getStore(objPresetKey);
      if (!store[name]) return;
      delete store[name];
      setStore(objPresetKey, store);
      refreshPresetLists();
    });

    // -------------------------
    // UI refresh master
    // BLOQUE: Refresco maestro de UI
    // Qué hace: Sincroniza todos los paneles y sliders con el estado actual
    // Destino Vite: src/ui/
    // -------------------------
    function refreshAllUI() {
      refreshMaterialUI();
      refreshDeformUI();
      refreshRenderUI();
      refreshPostUI();
      refreshBGUI();
      refreshPresetLists();
      applyBG();
    }

    // -------------------------
    // Buttons
    // BLOQUE: Handlers de botones UI
    // Qué hace: Asocia eventos de click a funciones principales
    // Destino Vite: src/ui/
    // -------------------------
    document.getElementById("btnAddSphere").addEventListener("click", addSphere);
    document.getElementById("btnAddPlane").addEventListener("click", addPlane);
    document.getElementById("btnAddMetaballs").addEventListener("click", addMetaballs);
    document.getElementById("btnDelete").addEventListener("click", deleteSelected);
    document.getElementById("btnFrame").addEventListener("click", frameSelected);

    if (btnPlayPause) {
      btnPlayPause.addEventListener("click", togglePause);
    }

    document.getElementById("matChrome").addEventListener("click", () => applyMaterialPreset(makeChrome));
    document.getElementById("matGlass").addEventListener("click", () => applyMaterialPreset(makeGlass));
    document.getElementById("matIridescent").addEventListener("click", () => applyMaterialPreset(makeIridescent));

    // -------------------------
    // Initial content
    // BLOQUE: Inicialización de contenido por defecto
    // Qué hace: Aplica fondo, añade metaballs, refresca UI y centra cámara
    // Destino Vite: src/main.ts
    // -------------------------
    applyBG();
    addMetaballs();
    refreshLayers();
    refreshAllUI();
    frameSelected();

    // -------------------------
    // Loop
    // BLOQUE: Render loop principal (requestAnimationFrame)
    // Qué hace: Orquesta el ciclo de animación, update y render
    // Destino Vite: src/core/loop.ts
    // -------------------------
    function loop() {
      orbit.update();
      const t = paused ? frozenTime : clock.getElapsedTime();
      grainPass.uniforms.uTime.value = t;
      updateDeformUniforms(t);
      updateMetaballs(t);
      composer.render();
      requestAnimationFrame(loop);
    }
    loop();
  </script>


</body>

</html>