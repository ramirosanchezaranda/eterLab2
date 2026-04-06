# SKILL 11 — “Comentar y Mapear” un HTML monolítico antes de migrarlo a Vite

## Objetivo
Convertir **cualquier HTML monolítico** (WebGL/Three.js/UI) en un documento **comentado y mapeado** que explique:

1) **Qué hace cada bloque** del código  
2) **A qué archivo/carpeta va** en una migración a Vite  
3) **Qué NO tocar** para mantener comportamiento 1:1  
4) Una lista de **tareas atómicas** para ejecutar la migración sin romper `render + resize + input`

> Este skill no migra todavía: prepara una “radiografía” del HTML para que la migración sea mecánica y segura.

---

## Cuándo usarlo
Usalo cuando:
- Estás aprendiendo y querés entender el HTML antes de tocarlo
- El HTML mezcla UI + 3D + shaders + storage + export
- Vas a migrar a Vite y necesitás un “mapa” que evite perderte

---

## Output esperado (lo que produce el skill)
Generás 2 artefactos:

1) `MIGRATION_MAP.md` (documentación)  
2) `index.original.html` + `index.annotated.html` (copia con comentarios)

**`MIGRATION_MAP.md` incluye:**
- Bloques detectados (UI, renderer, loaders, loop, resize, input, shaders…)
- Tabla **BLOQUE → DESTINO en Vite**
- Contratos críticos (IDs DOM, keys localStorage, nombres de uniforms)
- Orden de ejecución recomendado
- Checklist de smoke tests
- Task list de máximo 12 tareas

---

## Reglas no negociables
1) No cambiar comportamiento ni refactorizar lógica mientras comentás  
2) Los comentarios deben ser **explicativos y accionables** (no “esto inicializa cosas”)  
3) Todo mapeo debe respetar: **render visible + resize + input**  
4) Si hay shader inline, NO modificar su contenido (solo señalar dónde irá)  
5) Mantener **contratos**: ids del DOM, keys de localStorage, nombres públicos

---

## Estructura estándar del proyecto Vite (destinos)
Usá esta estructura como “destino” para el mapeo:

```
/apps/<slug>/
  index.html                # HTML + CSS, sin lógica
  src/
    main.ts                 # entrypoint (orquestación)
    ui/                     # DOM + eventos UI
    core/                   # renderer/camera/scene/loop/resize
    fx/                     # passes, composer, post
    shaders/                # *.glsl/*.frag/*.vert (si aplica)
    state/                  # presets, localStorage, import/export
    assets/                 # imágenes, hdr, fuentes, etc.
```

---

## Procedimiento paso a paso

### 1) Crear copias y preparar el “lienzo”
- Guardar el original como `index.original.html`
- Crear `index.annotated.html` (copiar 1:1)
- En `index.annotated.html`, **solo** vas a agregar comentarios `<!-- ... -->` y/o `// ...`

**Done cuando:** tenés original intacto + versión comentada.

---

### 2) Marcar los límites grandes del documento
En `index.annotated.html`, delimitar con comentarios:

- `<!-- SECTION: HEAD/CSS -->`
- `<!-- SECTION: BODY/UI -->`
- `<!-- SECTION: SCRIPTS -->`

Dentro de scripts, separar por “bloques lógicos” (ver paso 3).

---

### 3) Identificar y comentar los bloques lógicos (plantillas)
Buscar estos patrones y comentar arriba de cada uno:

#### 3.1 UI / DOM
**Patrones:**
- `document.querySelector`
- `getElementById`
- `.addEventListener('click'|'input'|'change')`
- creación de sliders/toggles

**Comentario mínimo:**
- qué control es
- qué variable/uniform modifica
- qué dependencia tiene del DOM (ids/clases)

**Destino Vite:**
- `src/ui/*` (handlers + binding)
- `index.html` (estructura DOM + CSS)

---

#### 3.2 Imports / Dependencias
**Patrones:**
- `<script type="importmap">`
- imports CDN (`https://unpkg.com/...`)

**Comentario mínimo:**
- qué paquetes usa (`three`, addons)
- qué versión / origen
- qué módulos son críticos (OrbitControls, TransformControls, EffectComposer, etc.)

**Destino Vite:**
- `package.json` + imports en `src/main.ts`
- eliminar importmap del HTML

---

#### 3.3 Inicialización del renderer / escena
**Patrones:**
- `new THREE.WebGLRenderer`
- `new THREE.Scene`
- `new THREE.PerspectiveCamera`
- `renderer.setSize`, `renderer.setPixelRatio`

**Comentario mínimo:**
- qué crea (renderer/scene/camera)
- settings importantes (antialias, alpha, toneMapping, outputColorSpace)
- dependencias (canvas id)

**Destino Vite:**
- `src/core/RendererCore.ts` (o `src/core/renderer.ts`)
- llamado desde `src/main.ts`

---

#### 3.4 Resize
**Patrones:**
- `window.addEventListener('resize', ...)`
- `onResize()`

**Comentario mínimo:**
- qué actualiza (camera aspect, renderer size, composer size, targets)
- si usa DPR/clamp (cap)

**Destino Vite:**
- `src/core/resize.ts` o dentro de `RendererCore`

---

#### 3.5 Input / Controls
**Patrones:**
- mouse/touch handlers
- `OrbitControls`, `TransformControls`
- pointer lock / wheel / key events

**Comentario mínimo:**
- qué inputs escucha
- qué estado modifica (mouse vec2, selection, dragging)
- si requiere focus o preventDefault

**Destino Vite:**
- `src/core/input.ts` + `src/ui/*` si es UI-driven

---

#### 3.6 Render Loop / Animación
**Patrones:**
- `requestAnimationFrame(loop)`
- `clock.getDelta()`
- `time += ...`

**Comentario mínimo:**
- orden exacto: update controls → update uniforms → render/composer
- throttles (fps cap)
- flags pause/play

**Destino Vite:**
- `src/core/loop.ts` o dentro de `RendererCore`

---

#### 3.7 Shaders / GLSL
**Patrones:**
- template literals con GLSL
- `ShaderMaterial({ vertexShader, fragmentShader })`
- `gl.shaderSource(shader, source)`

**Comentario mínimo:**
- nombre del shader (VS/FS)
- uniforms usados
- si hay concatenación dinámica (#define, includes)
- tamaño aproximado (ej “FS_FX ~2500 lines”)

**Destino Vite:**
- corto plazo (conservador): mantener inline en `main.ts` y comentarlo
- opción pro: mover a `src/shaders/*.glsl` + loader (skill aparte)

---

#### 3.8 State / Presets / localStorage
**Patrones:**
- `localStorage.getItem/setItem`
- export/import JSON
- presets arrays

**Comentario mínimo:**
- keys usadas (NO renombrar)
- formato del JSON (schema)
- cuándo se aplica (init, onChange)

**Destino Vite:**
- `src/state/*` (storage, schema, presets)

---

#### 3.9 Asset loading
**Patrones:**
- `TextureLoader`, `GLTFLoader`, `FontLoader`
- fetch de imágenes/fuentes
- drag-drop upload

**Comentario mínimo:**
- paths actuales y supuestos
- fallback si falta asset
- si requiere server (CORS)

**Destino Vite:**
- `public/` o `src/assets/` según uso
- paths actualizados a Vite (relativos a root)

---

#### 3.10 Export (PNG/GLB/WebM)
**Patrones:**
- `toDataURL`, `canvas.toBlob`
- `GLTFExporter`
- `MediaRecorder`

**Comentario mínimo:**
- qué exporta y con qué settings
- tamaño/resolución
- dependencias (botón UI, frame buffer)

**Destino Vite:**
- `src/ui/export.ts` + utilidades

---

### 4) Crear la tabla “BLOQUE → DESTINO”
En `MIGRATION_MAP.md` crear una tabla así:

| Bloque | Qué hace | No tocar | Destino Vite |
|---|---|---|---|
| UI sliders | Ajusta uniforms/params | IDs DOM | `index.html` + `src/ui/bindings.ts` |
| Renderer init | Crea renderer/camera/scene | canvas id + settings | `src/core/RendererCore.ts` |
| Resize | Actualiza sizes/DPR | orden: camera→renderer→composer | `src/core/resize.ts` |
| Loop | RAF + updates | orden de render | `src/core/loop.ts` |
| Shaders | GLSL FX | textos 1:1 | `src/shaders/*` (opcional) |
| State | presets + storage | keys localStorage | `src/state/*` |

---

### 5) Definir “contratos críticos” (para no romper)
Listar explícitamente:
- IDs/clases DOM que deben existir
- keys de localStorage
- nombres de uniforms
- rutas de assets
- orden de inicialización (init → load assets → compile → loop)

---

### 6) Task list atómico (máx 12 tareas)
Generar un task list para ejecutar la migración:

Ejemplo:
1. Crear Vite vanilla-ts
2. Copiar HTML/CSS a `index.html`, eliminar scripts
3. Crear `src/main.ts`, pegar JS 1:1
4. Reemplazar importmap por npm imports (`three`, addons)
5. Verificar canvas id y querySelectors
6. Smoke test: load + resize + input
7. (Opcional) mover UI handlers a `src/ui/*`
8. (Opcional) mover state a `src/state/*`
9. (Opcional) preparar `src/shaders/` (sin extraer todavía)

---

## Smoke tests (checklist mínimo por app)
- [ ] Load: se ve algo (no negro)
- [ ] Console: sin errores bloqueantes
- [ ] Resize: no se deforma ni rompe UI
- [ ] Input: controles funcionan
- [ ] Feature clave (según app): upload / pins / nodes / texto / export
- [ ] Presets: guardan y cargan igual

---

## Definición de DONE
Este skill está completo cuando:
- Existe `index.annotated.html` con comentarios útiles
- Existe `MIGRATION_MAP.md` con tabla bloque→destino + contratos + task list
- La migración a Vite queda “mecánica” (sin decisiones ambiguas)

---

## Uso en 1 línea
> **Antes de migrar a Vite, comentá el HTML por bloques y creá un MIGRATION_MAP.md que diga qué va a index.html, qué va a src/main.ts y qué se separa luego; así migrás sin romper render/resize/input.**
