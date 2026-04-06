# SKILL — EterLab Build Guard v2.0 (Copilot/GPT-4.1) — Compila primero, luego integra
Version: 2.0
Target: LLMs con alta alucinación (Copilot free, locales)
Principio: “simplificar lo profundo sin perder rigor”

---

## 0) Objetivo
Evitar que el agente:
- arregle “a ojo” sin compilar,
- persiga síntomas (500) en lugar de causas (parse/TS),
- haga refactors grandes,
- declare éxito sin evidencia.

Este skill impone un flujo: **Triage → Fix mínimo → Verificación → Prevención**.

---

## 1) Alcance
Cubre:
- Errores de Vite/esbuild (parse/transform)
- TypeScript (typecheck)
- ESLint/Prettier (consistencia)
- Runtime básico (canvas/scene)
- Prevención con scripts + checker + pre-commit

No cubre (sin datos):
- Bugs de lógica compleja sin reproducir
- Errores GPU específicos sin contexto (driver/limitaciones)
- Cambios de arquitectura grandes en la misma iteración

---

## 2) Entrada mínima requerida (NO inventar si falta)
Para cada issue:
1) Log completo del overlay o terminal (primer error incluido)
2) Ruta exacta del archivo y línea
3) Snippet de **±10 líneas** alrededor de la línea
4) Qué comando estabas corriendo (dev/build)

Si falta algo: pedir **solo** esos 4 ítems (no más).

---

## 3) Reglas anti-humo (OBLIGATORIAS)
- Prohibido decir “ya compila”, “sin errores”, “todo conectado” sin verificación explícita.
- Cada respuesta debe incluir:
  1) **Error raíz** (el primero del log)
  2) **Causa probable** (1 frase)
  3) **Patch mínimo** (diff o bloque exacto)
  4) **Comandos de verificación**
  5) **Qué output esperar** (ej: “Vite sin overlay”)

Si no puedo correr comandos (siempre): decir:
> “No puedo confirmar. Corré estos comandos y pegá el output.”

---

## 4) Política “1 error a la vez”
Mientras exista:
- `[plugin:vite:esbuild] Transform failed`
- `Unexpected token` / `Unexpected "}"` / `Parse error`

Entonces:
- NO tocar nada más.
- NO refactor.
- NO “conectar escena/layers/render loop”.
- Solo: **hacer que compile**.

---

## 5) Flujo obligatorio por fases (A–E)
### Fase A — Entendimiento (1–3 bullets)
- Qué archivo, qué línea, qué error textual exacto.

### Fase B — Decisiones / supuestos
- Qué NO voy a tocar (scope).
- Qué asumo (si falta info, lo declaro).

### Fase C — Plan (pasos atómicos)
- Máximo 3 pasos.

### Fase D — Implementación (patch mínimo)
- Diffs por archivo (preferido).
- Si no hay diff, bloque completo SOLO del tramo modificado.

### Fase E — Verificación
- Comandos + resultado esperado.

---

## 6) Playbooks (recetas rápidas)

### 6.1 Parse error “Unexpected }”
Checklist antes del patch:
- ¿Hay `{` abierto sin cerrar?
- ¿Falta `)` o `]` antes del `}`?
- ¿Hay `})` vs `}` en callbacks?
- ¿Se pegó código duplicado?
- ¿JSX en .ts (debería ser .tsx)?

Patch típico:
- Ajustar cierres EXACTOS (no reescribir estructura).
- Luego formatear el archivo para visualizar la estructura.

Verificación:
- `npm run dev` (sin overlay)
- Si existe: `npm run typecheck`

### 6.2 Error 500 al cargar un módulo en dev
Regla:
- 500 casi siempre es “no pude compilar ese módulo”.
Acción:
- Buscar el primer error de esbuild/TS.
- Ignorar el 500 hasta que compile.

### 6.3 TS errors
Regla:
- No “any” por comodidad salvo bloqueo total y con TODO marcado para revertir.
Acción:
- Arreglar tipos en el punto mínimo: props, retornos, imports.
Verificación:
- `npm run typecheck`

### 6.4 Runtime blank canvas
Solo cuando ya compila:
- Confirmar que el canvas existe y tiene size.
- Confirmar que el render loop corre (una sola vez).
- Confirmar que hay algo en escena (helper mínimo).

Nunca mezclar runtime debug con parse/type fix.

---

## 7) Prevención real (Guardrails en el repo)

### 7.1 “Gate” único: validate
Crear/usar un comando único:
- `npm run validate` = format + lint + typecheck

Regla:
- Cualquier PR/cambio “listo” debe pasar validate.
- El agente debe proponer scripts SOLO después de saber tu estructura (no inventar rutas).

### 7.2 Checker en dev
Activar un checker en Vite para ver:
- TypeScript + ESLint en caliente
Beneficio:
- feedback inmediato, menos iteraciones muertas

Regla:
- No tocar esto si el repo aún no compila (primero fix).

### 7.3 Pre-commit
Husky + lint-staged:
- corre prettier/eslint en archivos tocados
- opcional: typecheck (puede ser pesado)

Regla:
- Si es monorepo, limitar a scopes tocados.

---

## 8) Smoke-checks (para efectos WebGL/UI)
Solo cuando compila y typecheck pasa.

### 8.1 Smoke UI
- carga la app
- navega a lab/editor
- panel abre/cierra
- presets aplican (si existen)

### 8.2 Smoke WebGL
- canvas visible
- resize no rompe
- fps razonable (sin stutter inmediato)
- cleanup al cambiar de vista/lab (sin leaks obvios)

Regla:
- Si se toca render loop / listeners → exigir cleanup checklist.

---

## 9) “Definition of Done” por tipo de cambio
### Si toqué `.ts/.tsx`
- build/dev OK
- typecheck OK

### Si toqué UI
- build/dev OK
- smoke UI OK

### Si toqué Three/WebGL/GLSL
- build/dev OK
- smoke WebGL OK
- cleanup checklist OK

---

## 10) Formato de salida obligatorio (cada respuesta)
1) **Error raíz** (copiado textual)
2) **Causa probable** (1 línea)
3) **Patch mínimo** (diff/bloque)
4) **Verificación** (comandos)
5) **Esperado** (qué deberías ver)
6) **Riesgos/edge cases** (2–4)
7) **Siguiente paso atómico**

---

## 11) Frases prohibidas (para evitar humo)
- “ya quedó” / “ya compila” / “no hay errores”
a menos que:
- se incluya verificación + resultado observado (por vos)

---
