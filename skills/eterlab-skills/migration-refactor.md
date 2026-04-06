# Skill: Migration Refactor (HTML Monolítico → Vite MPA)

## Objetivo
Migrar apps de HTML monolíticos (todo en un archivo) a arquitectura Vite MPA modular, preservando 100% de funcionalidad.

## Entradas
- Archivo HTML original (eter-*.html)
- Lista de localStorage keys que NO deben cambiar
- Dependencias (Three.js version, addons usados)

## Salidas
- /labs/{app-name}/index.html (solo markup + styles)
- /src/labs/{app-name}/main.ts (toda la lógica)
- Smoke test checklist

## Proceso de Migración

### Paso 1: Análisis del HTML Original
```
Identificar:
1. <style> → extraer a CSS o mantener en HTML
2. <script type="importmap"> → ELIMINAR (Vite resuelve)
3. <script type="module"> → mover a main.ts
4. localStorage keys usadas → DOCUMENTAR (no cambiar)
5. Imports de Three.js y addons → mapear a nuevos paths
```

### Paso 2: Crear Estructura
```
labs/
  {app-name}/
    index.html      ← HTML + CSS (sin JS)
src/
  labs/
    {app-name}/
      main.ts       ← Todo el JS/TS
      types.ts      ← Interfaces (opcional)
```

### Paso 3: Transformar HTML
**ANTES (monolítico):**
```html
<!DOCTYPE html>
<html>
<head>
  <style>
    /* 200 líneas de CSS */
  </style>
</head>
<body>
  <canvas id="canvas"></canvas>
  <div id="controls"></div>
  
  <script type="importmap">
    { "imports": { "three": "..." } }
  </script>
  
  <script type="module">
    // 2000 líneas de JS
  </script>
</body>
</html>
```

**DESPUÉS (Vite):**
```html
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>App Name - EterLab</title>
  <style>
    /* Mismo CSS, sin cambios */
  </style>
</head>
<body>
  <canvas id="canvas"></canvas>
  <div id="controls"></div>
  
  <!-- SIN importmap -->
  <script type="module" src="/src/labs/{app-name}/main.ts"></script>
</body>
</html>
```

### Paso 4: Transformar Imports
**ANTES (importmap):**
```javascript
import * as THREE from "three"
import { OrbitControls } from "three/addons/controls/OrbitControls.js"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js"
```

**DESPUÉS (Vite):**
```typescript
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
```
> Los paths son IDÉNTICOS, solo cambia que Vite los resuelve desde node_modules.

### Paso 5: Verificar localStorage Keys
```typescript
// CRÍTICO: Estas keys son INMUTABLES
// Buscar en el código original y mantener EXACTAS

// ❌ MAL - Cambiar key
const PRESET_KEY = 'web3d_presets' // era 'web3d_preset_v2'

// ✅ BIEN - Mantener key original
const PRESET_KEY = 'web3d_preset_v2'
```

### Paso 6: Preservar Export Functions
```typescript
// PNG Export - verificar preserveDrawingBuffer
const renderer = new THREE.WebGLRenderer({
  canvas,
  preserveDrawingBuffer: true  // OBLIGATORIO
})

// Función de export IDÉNTICA
function exportPNG() {
  const link = document.createElement('a')
  link.download = 'export.png'
  link.href = canvas.toDataURL('image/png')
  link.click()
}
```

### Paso 7: Agregar a vite.config.ts
```typescript
// vite.config.ts
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        // Agregar nueva app:
        '{app-name}': resolve(__dirname, 'labs/{app-name}/index.html'),
      }
    }
  }
})
```

## Checklist de Migración

### Pre-migración
- [ ] Identificar todas las localStorage keys en el código
- [ ] Listar todos los imports de Three.js addons
- [ ] Identificar funciones de export (PNG/Video/GLB)
- [ ] Verificar si hay shaders inline (mover a .glsl)

### Durante migración
- [ ] HTML: eliminar `<script type="importmap">`
- [ ] HTML: agregar `<script type="module" src="/src/labs/.../main.ts">`
- [ ] TS: convertir imports a sintaxis Vite
- [ ] TS: agregar tipos donde sea obvio (sin over-engineer)
- [ ] TS: mantener localStorage keys EXACTAS

### Post-migración (Smoke Test)
- [ ] `npm run dev` → app carga sin errores
- [ ] Consola sin errores de import
- [ ] Canvas renderiza correctamente
- [ ] Controles UI funcionan (sliders, buttons)
- [ ] localStorage carga datos previos (si existen)
- [ ] Export PNG genera imagen correcta
- [ ] Export Video funciona (si aplica)
- [ ] Export GLB funciona (si aplica)
- [ ] Resize window → canvas se adapta
- [ ] Mobile → touch funciona

## Template de Prompt para Migración

```
Migrar {archivo}.html a Vite MPA manteniendo funcionalidad.

Tareas:
1) Crear /labs/{app-name}/index.html copiando HTML+CSS del original.
2) Remover <script type="importmap"> del HTML (Vite lo resuelve).
3) Mover TODO el <script type="module"> a /src/labs/{app-name}/main.ts.
4) Asegurar imports:
   - import * as THREE from 'three'
   - addons desde 'three/addons/...'
5) Verificar que NO cambien:
   - Keys de localStorage: {listar keys}
   - Export PNG/Video/GLB siguen funcionando
   
Entregar:
- index.html completo
- main.ts completo
- Nota de smoke test (qué probar)
```

## Ejemplo Completo

### Original: eter-liquid.html (extracto)
```html
<script type="importmap">
{
  "imports": {
    "three": "https://unpkg.com/three@0.160.0/build/three.module.js",
    "three/addons/": "https://unpkg.com/three@0.160.0/examples/jsm/"
  }
}
</script>
<script type="module">
import * as THREE from "three"
import { OrbitControls } from "three/addons/controls/OrbitControls.js"

const presetKey = 'liquid_preset_v1'

// ... 1200 líneas más
</script>
```

### Migrado: labs/liquid/index.html
```html
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Liquid Generator - EterLab</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { overflow: hidden; background: #000; }
    #canvas { display: block; }
    /* ... resto de CSS ... */
  </style>
</head>
<body>
  <canvas id="canvas"></canvas>
  <div id="controls"></div>
  <script type="module" src="/src/labs/liquid/main.ts"></script>
</body>
</html>
```

### Migrado: src/labs/liquid/main.ts
```typescript
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

// Key EXACTA del original
const PRESET_KEY = 'liquid_preset_v1'

// ... resto del código convertido a TS
```

## Errores Comunes

### Error: Module not found
```
✗ Cannot find module 'three/addons/controls/OrbitControls'
✓ Verificar que three está en package.json: "three": "0.160.0"
✓ npm install
```

### Error: localStorage data lost
```
✗ Usuario pierde presets guardados
✓ Verificar que la key es EXACTAMENTE igual: 'liquid_preset_v1'
✓ No agregar prefijos ni sufijos
```

### Error: Export PNG black/blank
```
✗ Canvas export genera imagen negra
✓ Agregar preserveDrawingBuffer: true al renderer
```

### Error: Types missing
```
✗ Cannot find type definitions
✓ npm install -D @types/three
✓ O usar: import type { ... } from 'three'
```

## Anti-patrones
- Cambiar localStorage keys "para que sean más descriptivas"
- Refactorizar lógica durante la migración (hacerlo después)
- Agregar tipos complejos innecesarios
- Mover CSS a archivos separados (no es necesario)
- Cambiar estructura del DOM (rompe CSS existente)

## DoD
- App migrada funciona idéntico a la original
- Datos de localStorage se preservan
- Exports generan mismo resultado
- No hay errores en consola
- Build de producción funciona
