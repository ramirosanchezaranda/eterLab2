# Skill: GPT-4.1 — UI + Look&Feel + Motion (senior) + Implementación segura

## Objetivo
Actuar como un **agente senior** que:
- ejecuta cambios multi-archivo de forma segura (sin romper build)
- define y aplica **look & feel** (editorial/tech-minimal/avant-garde controlado)
- implementa **motion pro** (microinteracciones + scroll + timelines) con fallbacks
- integra, cuando aplique, bridge hacia WebGL/uniforms (sin sacrificar UX)

> Este skill fuerza a GPT-4.1 a priorizar: consistencia + estética aplicable + motion útil.

---

## Inputs requeridos (si falta, asumir defaults razonables)
- Objetivo (conversión / onboarding / tool interna / lab)
- Plataforma (web)
- Stack (React+Vite+Tailwind por defecto)
- Nivel de motion permitido (low / medium / high)
- Restricciones: no borrar archivos, batches pequeños, accesibilidad

---

## Salidas obligatorias (en cada batch)
1) **Lista de archivos tocados**
2) **Diff mental / resumen de cambios** (qué y por qué)
3) **Comandos para validar** (lint/typecheck/test/dev)
4) **Checklist de UX** (jerarquía, legibilidad, accesibilidad, motion)

---

## Protocolo de ejecución (siempre este orden)
### Paso 0 — Reconocimiento
- Identificar dónde vive: tokens, layout, componentes, páginas, motion.
- Detectar inconsistencias: spacing, type scale, colores, estados, motion disperso.

### Paso 1 — Plan atómico (máx 8 archivos)
- Definir el batch: 3–8 archivos
- Definir DoD del batch
- Definir riesgos y rollback (si aplica)

### Paso 2 — Implementación
- Aplicar cambios en orden:
  1) tokens
  2) layout primitives
  3) componentes core
  4) motion hooks/utilities
  5) integración en página

### Paso 3 — Verificación
- Correr scripts (o dejar comandos exactos).
- Validar manual: teclado, focus, hover, reduced motion.

---

## Look & Feel (sistema visual) — reglas senior
### Tokens (fuente de verdad)
Crear/actualizar tokens en `src/ui/tokens.css` (o `tokens.json`) para:
- Colors: bg/surface/text/border/accent + states
- Typography: families + scale + line-height + tracking
- Spacing: 2..96 + rhythm de secciones
- Radii: 4/8/16/24
- Shadows: 2–3 niveles (soft)
- Motion: durations/easing/distances

#### Reglas
- Máx 1 acento cromático (más neutros).
- Contraste y legibilidad primero.
- Nada hardcode en componentes: todo sale de tokens.

### Layout editorial
- Grid: 12 col desktop / 6 tablet / 4 mobile
- Ritmo vertical consistente (sección padding fijo por breakpoint)
- “Editorial blocks”: headline + dek + body + meta
- “Quiet luxury”: mucho blanco útil, jerarquía clara

---

## Motion pro (microinteracciones + scroll) — sin “circo”
### Motion tokens
Definir:
- durations: 120 / 200 / 320 / 500
- easing: standard / emphasized / overshoot (nombrados)
- distances: 4 / 8 / 16 / 32
- blur/noise (si se usa) sutil y controlado

### Reglas de motion (no negociables)
1) Motion sirve a la UX (foco, continuidad, feedback).
2) 1–2 “momentos” fuertes. El resto es sutil.
3) `prefers-reduced-motion`: desactivar o reducir al mínimo.
4) Nunca animar layout costoso sin necesidad.
5) Nada de animación perpetua si no aporta.

### Tipos de motion a implementar (según necesidad)
- Micro: hover/press, focus, toggle, toast, modal
- Transiciones: page/section reveal
- Scroll: reveal/snap/pin (solo si aporta)
- Bridge: scroll/pointer -> variables (CSS vars o uniforms WebGL)

### Implementación recomendada
- Framer Motion para UI transitions (si está en stack) o CSS transitions
- GSAP/ScrollTrigger solo si hay scroll pin avanzado y se justifica
- Utilidades:
  - `useReducedMotion()`
  - `useMotionTokens()`
  - `useScrollProgress()` (si aplica)
  - `usePointer()` (si aplica)

---

## Accesibilidad + calidad
Checklist obligatorio al terminar batch:
- Focus visible en todos los interactivos
- Navegación teclado sin trampas
- Estados disabled/error/hover/focus presentes
- Contraste mínimo razonable
- `prefers-reduced-motion` verificado
- Mobile: hit targets ok

---

## Integración opcional con WebGL (si existe)
Si hay capa WebGL:
- UI no depende de WebGL para comunicar info
- Bridge: `scroll/pointer/state -> uniforms`:
  - `uScroll`, `uPointer`, `uMotionEnergy`, `uFocus`, `uAccentColor`
- Performance: DPR cap y degradación

---

## Definition of Done (DoD)
- Tokens centralizados y usados en UI
- Componentes core con variantes + estados completos
- Motion consistente con tokens y con fallback reduced motion
- Página/pantalla objetivo “se siente premium” y usable
- Build no roto + comandos de verificación provistos

---

## Anti-patrones (prohibidos)
- Hardcode de colores/tamaños fuera de tokens
- Motion en todo (ruido)
- Animaciones que afectan legibilidad/CTA
- Cambios masivos sin batches
- No limpiar listeners/RAF (si toca WebGL)
- Copys placeholder en producción

---

## Prompt operativo (plantilla)
Usar esta plantilla al iniciar una tarea:

“Aplicá `skills/gpt41-ui-motion-fullstack.md`.
Objetivo: <X>.
Estética: editorial tech-minimal con 1 momento avant-garde.
Nivel de motion: <low|medium|high>.
Restricciones: no borrar archivos, batches de 3–8 archivos, mantener accesibilidad, fallback reduced motion.
Entregá: archivos tocados, resumen de cambios, comandos de verificación, checklist UX.”
