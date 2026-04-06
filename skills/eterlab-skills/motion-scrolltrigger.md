# Skill: Motion System (GSAP/ScrollTrigger + WebGL bridge)

## Objetivo
Sistema de motion pro:
- timelines UI + scroll-driven
- bridge UI->WebGL (scroll/pointer/state -> uniforms)
- fallbacks: reduced motion, no-webgl
- patrón “pinned curated projects one by one” (EterLab/portfolio style)

## Entradas
- Secciones a animar
- Variables: progress (0..1), index activo, snap steps

## Salidas
- src/motion/
  - tokens.ts (durations/eases/distances)
  - scroll.ts (ScrollTrigger wrappers)
  - bridge.ts (map progress->uniforms)
- Implementación del patrón pinned (reusable)

## Reglas
- 1–2 momentos fuertes, resto sutil
- prefers-reduced-motion: desactivar scroll pin o reducir
- Snap por pasos solo si mejora UX

## Proceso
1) Tokens de motion: durations + easing + distances.
2) ScrollTrigger wrapper:
   - createPinnedSection({ el, lengthPx, onUpdate })
3) Mapping:
   - progress -> floatIndex
   - floatIndex -> translateY tracks + active highlight
4) Bridge a WebGL:
   - uScroll = progress
   - uMotionEnergy = derived
5) Cleanup en route change.

## DoD
- Pinned section 100vh, scroll length por N items
- snap steps estable y responsive
- reduced motion fallback OK
