# Skill: EterLab Architecture (Vite + Apps escalables)

## Objetivo
Refactorizar/crear la base de EterLab en Vite con arquitectura modular:
- múltiples labs/apps (cada uno aislado pero compartiendo core)
- imports limpios, assets organizados, rutas claras
- build estable, deploy simple, DX para iterar shaders/motion

## Entradas
- Lista de apps actuales (html legacy o prototipos)
- Stack: Vite + React (o Vanilla), Tailwind opcional
- Requerimientos: compartir WebGL core + UI tokens

## Salidas
- Estructura de carpetas consolidada
- App shell + router/hub
- Standards: naming, módulos, presets, tokens

## Estructura recomendada
- /apps: apps (cada una con entry)
- /core: utilidades compartidas
- /webgl: renderer/scene/materials/shaders
- /ui: componentes UI y tokens
- /content: data del hub (registry, tags, thumbs)

Ejemplo:
src/
  apps/
    liquid/
      index.ts
      scene.ts
      config.ts
    typography-lab/
  core/
    math/
    dom/
    state/
  webgl/
    renderer/
    scenes/
    materials/
    shaders/
    post/
  ui/
    tokens/
    components/
  hub/
    registry.ts
    routes.ts
    HubPage.tsx

## Reglas críticas
- Cada app debe poder correr sola (dev route) y también dentro del hub.
- Nada de lógica inline gigante: separar en modules: scene, ui, config.
- Un “App Contract” común: init(container, params) + destroy().

## Proceso (orden)
1) Crear base Vite (React o Vanilla) con alias: @/ para src.
2) Definir contrato de app:
   - createApp({ mountEl, routeParams, shared })
   - retorna { destroy, resize?, tick? }
3) Crear router del hub:
   - / -> hub grid
   - /app/:slug -> monta la app
4) Crear “shared layer”:
   - event bus / store (Zustand opcional)
   - tokens + prefers-reduced-motion
5) Migrar 1 app piloto (la más simple) y documentar patrón.
6) Migrar el resto repitiendo patrón.

## DoD
- 1 app migrada 1:1 funcional
- hub lista apps desde registry
- hot reload funciona y no rompe WebGL context
- destroy limpia listeners + RAF + WebGL resources

## Anti-patrones
- apps con side effects globales sin cleanup
- dependencias circulares entre apps/core/webgl
- shaders inline en 3000 líneas sin módulos
