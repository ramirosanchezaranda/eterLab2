# eterLab — Roadmap

Plan de trabajo para llevar eterLab de prototipos a producto: código limpio, responsive en
todos los dispositivos y un posicionamiento claro en el mercado.

## Diagnóstico inicial (septiembre 2026)

**Lo que funciona:** `tsc` sin errores, `vite build` compila y three.js va en su propio chunk.

| Área | Hallazgo |
|---|---|
| Basura en el repo | Archivos `$null`, copias (`* copy.html`, `* - copia.md`), plantilla de Vite sin usar (`src/`), apps vacías (`like-spline-demo-2`, `eter-2design-upgraded-v11`), `eter-tools-hub` a medio migrar (código sin `index.html`), HTML monolíticos viejos en la raíz de `eterlab/`. |
| Dependencias | `three` declarado dos veces (`^0.182` en la raíz y `^0.160` en `eterlab/`), con dos lockfiles. |
| Lint (Biome) | 87 errores, 407 advertencias. 249 `any`, 85 `!`, 18 `useIterableCallbackReturn`, 9 archivos con `@ts-nocheck` (draw-lab, 2design). |
| Duplicación | `sidebar-toggle.ts` copiado 7 veces; `renderer`, `scene`, `materials`, `sliders`, `presets` repetidos en 3–4 apps. |
| Responsive | Ningún CSS de app tiene `@media`. Columnas fijas (`460px 1fr 390px`) dejan el canvas en ~0px en celular. Hover sin alternativa táctil. |
| Rendimiento móvil | `setPixelRatio` hasta 2.5× (ULTRA 4×), resize solo por `window.resize`, pocos `dispose()` (posibles fugas de memoria GPU). |
| Arquitectura | `web3d-editor/main.ts` con 1846 líneas; 59 `innerHTML`; variables globales en `window`. |
| Nivel profesional | Sin deshacer/rehacer, sin modelo de documento guardable, sin atajos unificados, sin tests. |

## Posicionamiento

Las herramientas generalistas ya tienen dueño y son gratis o baratas (Photoshop/Firefly, Photopea,
Affinity gratis vía Canva, Spline en 3D web, Figma). Competir como "otro editor genérico" no tiene
salida.

El espacio está en **efectos visuales generativos y en tiempo real, en el navegador, exportables a
web, video y redes** — el terreno de Unicorn Studio, Rive, Cables.gl, Hydra y TouchDesigner (este
último de escritorio y con curva dura). Las apps de eterLab (líquidos, metaballs, tipografía,
nodos) ya tienen esa identidad.

## Ruta

### Fase 0 — Limpieza
- [x] Borrar `$null`, copias, plantilla `src/`, utilidades duplicadas sin usar y apps vacías.
- [ ] Terminar `eter-tools-hub` (registro de apps tipado) y reemplazar con él el `index.html` estático → pasa a Fase 1.
- [x] Mover los HTML monolíticos a `eterlab/legacy/` (siguen accesibles en `npm run dev`, no entran al build).
- [x] Un solo `package.json`/lockfile (en `eterlab/`) y una sola versión de `three`.
- [x] `.gitignore` para archivos basura de Windows.

### Fase 1 — Código limpio y paquete compartido
- [x] Hub generado desde un registro tipado (`eterlab/hub/apps.ts`) en lugar del `index.html` escrito a mano.
- [x] `eterlab/shared/` con alias `@shared`: sidebar-toggle, storage seguro, `observeSize` (ResizeObserver), `disposeObject3D`, `context2d`, `el()`.
- [x] Biome en cero errores (autofix seguro, sin reordenar imports) y los 9 `@ts-nocheck` eliminados.
- [x] `web3d-editor/main.ts` partido en `tools/`, `panels/`, `io/` (1864 → 192 líneas); globales de `window` → `__ETER_DEBUG__` solo en dev.
- [x] CI en GitHub Actions: typecheck + lint + build en cada PR.
- [ ] Llevar a `shared/` lo que sigue repetido entre apps: sliders, creación del renderer, pixel ratio adaptativo, atajos.
- [ ] Reemplazar `any` por tipos reales (quedan 184 `any`), empezando por la API pública de cada módulo.
- [ ] Cambiar el resto de `innerHTML` por `el()`.
- [ ] Partir `td-nodes/core/post.ts` (1287 líneas) y `2design/ui/sliders.ts` (1092 líneas).

**Funciones con lógica pero sin controles en el HTML del Web3D Editor** (se activan al agregar los botones):
presets globales y por objeto, dibujo de gotas líquidas, materiales Velvet / Ceramic / Frosted Glass / Deep Water / Rose Gold,
escenas Underwater / Minimal. Cargar un preset global solo restaura el fondo: falta un deserializador de objetos.

### Fase 2 — Responsive y táctil
- Breakpoints: celular (<640px), tablet (640–1024px), escritorio.
  - Celular: canvas a pantalla completa, paneles como hoja inferior deslizable con pestañas.
  - Tablet: panel superpuesto plegable.
  - Siempre: `clamp()`/`min()`, `100dvh`, `env(safe-area-inset-*)`, botones de 44px mínimo.
- Pointer Events en todo, `touch-action: none` en el canvas, pellizco para zoom, dos dedos para desplazar, pulsación larga como menú contextual. Hover solo bajo `@media (hover: hover)`.
- Detección de potencia del dispositivo: DPR máx. 1.5 en celular, preset inicial bajo, resolución dinámica según FPS, pausa con `visibilitychange`.
- Capturas de Playwright en 375 / 768 / 1440px como regresión visual.

### Fase 3 — Base profesional común
- Modelo de documento JSON versionado con migraciones; guardado automático en IndexedDB; archivo `.eter`.
- Deshacer/rehacer con patrón Command y panel de historial.
- Sistema de herramientas y atajos unificado; paleta de comandos (Ctrl+K).
- Procesamiento pesado (filtros, marching cubes, exportación) en Web Workers con `OffscreenCanvas`.

### Fase 4 — Producto: exportar, insertar y audio
Prioridad alta, es lo que convierte el proyecto en producto:
- **Exportar video y loops**: MP4/WebM con WebCodecs, GIF, secuencia PNG.
- **Insertar en sitios**: `<script>` o web component con el efecto (modelo Unicorn Studio).
- **Visuales reactivos al audio** en todas las apps (micrófono o archivo, análisis FFT → parámetros).

Prioridad media:
- Editor 3D: jerarquía, gizmo mundo/local con snap y entrada numérica, PBR con HDRI, SMAA/GTAO/contorno/AgX, importar GLTF/OBJ/FBX (Draco, Meshopt, KTX2), exportar GLB/USDZ/STL, línea de tiempo con keyframes, migración a `WebGPURenderer` + TSL con respaldo WebGL2.
- Plantillas y presets en galería (base para un marketplace).
- PWA instalable y sin conexión.
- IA puntual: texturas desde texto, imagen a 3D, recorte de fondo.

Prioridad baja (por ahora):
- Edición de imágenes completa (capas, máscaras, curvas, selecciones, pinceles con presión).
- Colaboración en tiempo real.

### Fase 5 — eter-hands (manos + audio + visuales)
- MediaPipe Hand Landmarker (local, sin servidor) + Web Audio / Tone.js.
- Planteado como **instrumento expresivo** (tipo theremin, gestos que disparan loops), no como
  composición nota a nota: la webcam a ~30 fps agrega latencia. Para componer, secuenciador en
  pantalla y manos como control en vivo.
- Si funciona, integrarlo como entrada genérica: cualquier slider de cualquier app mapeable a un gesto.
- Web MIDI para controladores físicos (Chrome, Edge, Firefox; no Safari iOS).

### Fase 6 — Cuentas, nube y pagos
- Local-first primero (Fase 3); la app se usa sin registro.
- Supabase: Auth (Google, GitHub, magic link), Postgres para proyectos y galería, Storage para exportaciones.
- Pedir cuenta recién al guardar en la nube o compartir.
- Pagos (Stripe o Lemon Squeezy) cuando haya funciones que valga la pena cobrar: 4K, video sin marca de agua, inserción en sitios.

### Transversal — Calidad sostenida
- Vitest para modelo de documento, comandos y matemática.
- Playwright para flujos principales.
- Presupuestos de tamaño de bundle y FPS (ver `skills/eterlab-skills/performance-budgets.md`).
