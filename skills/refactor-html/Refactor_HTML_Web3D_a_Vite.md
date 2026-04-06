# SKILL 08 — Refactorizar Single-HTML Web3D a Vite (Profesional)

## Objetivo
Migrar un **HTML monolítico con Three.js / WebGL** (JS + CSS + importmap inline) a un **proyecto Vite profesional**, manteniendo **funcionalidad 1:1**:

- render visible
- resize correcto
- input / controles intactos
- presets / localStorage sin romperse
- misma estética y UX

Este skill **no mejora ni refactoriza lógica**: solo prepara la base para escalar.

---

## Contexto de uso
Usar este skill cuando:
- Tenés un `.html` único con `<script type="module">`
- Usa `three` + `three/addons`
- Funciona en browser directo
- Querés pasar a arquitectura moderna (Vite) sin riesgo

Ejemplo real:
- `eter-web3d-editor.html`

---

## Input
- 1 archivo HTML que contiene:
  - `<style>` inline
  - `<script type="importmap">`
  - `<script type="module">` con toda la lógica JS
- Dependencias cargadas desde CDN (`unpkg`, etc.)

---

## Output esperado
```
/apps/web3d-editor/
├─ index.html              # HTML + CSS (sin JS)
├─ src/
│  ├─ main.ts              # TODO el JS migrado
│  └─ shaders/             # vacío por ahora
├─ package.json
├─ vite.config.ts
```

El proyecto debe correr con:
```bash
npm install
npm run dev
```

---

## Reglas no negociables
1. ❌ No cambiar lógica
2. ❌ No optimizar código
3. ❌ No renombrar funciones
4. ❌ No cambiar keys de localStorage
5. ❌ No tocar shaders inline todavía
6. ✅ El comportamiento debe ser 1:1

Si algo se rompe → **rollback inmediato**.

---

## Procedimiento paso a paso

### 1. Baseline (antes de tocar nada)
- Guardar `index.original.html`
- Probar:
  - carga inicial
  - resize
  - interacción
  - export (PNG / GLB / video si existe)
- Tomar nota visual del estado

**Regla:** si después cambia algo, es un bug.

---

### 2. Crear proyecto Vite limpio
```bash
npm create vite@latest web3d-editor -- --template vanilla-ts
cd web3d-editor
npm install
npm install three
```

No agregar más dependencias.

---

### 3. Migrar HTML
- Copiar **todo el `<body>` + `<style>`** del HTML original a `index.html`
- Eliminar del HTML:
  - `<script type="importmap">`
  - `<script type="module">`
- Agregar al final:
```html
<script type="module" src="/src/main.ts"></script>
```

El DOM debe quedar **idéntico**.

---

### 4. Migrar JS a `main.ts`
- Copiar **TODO** el contenido del `<script type="module">`
- Pegar en `src/main.ts`
- Reemplazar imports CDN por imports de npm:

```ts
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { TransformControls } from 'three/addons/controls/TransformControls.js'
```

Vite resuelve desde `node_modules`.

---

### 5. Preservar contratos críticos
Verificar que NO cambian:
- IDs del DOM
- Nombres de funciones
- Keys de localStorage
- Shaders inline
- Orden de inicialización
- Render loop (`requestAnimationFrame`)

Esto garantiza compatibilidad total.

---

### 6. Validar render loop
Confirmar que siguen funcionando:
- `renderer.render()` / `composer.render()`
- `resize()` en `window.resize`
- controles (Orbit / Transform)
- animaciones

Si el canvas no se ve → **no avanzar**.

---

### 7. Smoke tests obligatorios
Antes de seguir refactorizando:
- [ ] Canvas visible
- [ ] OrbitControls OK
- [ ] TransformControls OK
- [ ] UI responde
- [ ] Export funciona
- [ ] Sin errores de consola

---

## Definición de DONE
Este skill está completo cuando:
- El proyecto corre en Vite
- El comportamiento es 1:1
- No hay regressions visuales
- No hay warnings críticos
- El código está listo para refactor posterior

---

## Qué habilita este skill
Una vez aplicado, recién ahí podés:
- Extraer shaders a `/shaders`
- Crear `RendererCore`
- Modularizar UI / State
- Usar TypeScript en serio
- Implementar PassSystem
- Escalar a producto real

---

## Uso en 1 línea
> **Tomás el HTML → lo dividís en `index.html + main.ts` dentro de Vite → validás que nada cambió → recién después escalás.**
