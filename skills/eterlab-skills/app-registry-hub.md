# Skill: EterLab Hub + App Registry (metadata-driven)

## Objetivo
Hub “tipo galería” con apps registradas por metadata:
- cards con thumbnail/video, tags, stack, estado
- filtros (WebGL/2D/UI/Shader/Motion), search, sorting
- páginas de app con info + CTA (GitHub/Live)

## Entradas
- Lista de apps (slug, nombre, descripción, features)
- Assets: thumbnails (png/webp) y opcional preview mp4/webm

## Salidas
- src/hub/registry.ts (fuente de verdad)
- UI hub con filtros + búsqueda + rutas
- tooling simple para agregar apps sin tocar código de UI

## Schema de registry
type AppMeta = {
  slug: string
  title: string
  tagline: string
  category: 'webgl'|'ui'|'motion'|'shader'|'tool'
  tags: string[]
  tech: string[] // Three, GLSL, GSAP, etc.
  status: 'lab'|'stable'|'wip'
  thumb: string
  route: string // /app/:slug
  entry: () => Promise<AppModule> // dynamic import
}

## Reglas
- Imports dinámicos por slug (code splitting)
- Fallback si no hay WebGL (mostrar mensaje y screenshot)
- En mobile: previews livianas (no autoplay pesado)

## Proceso
1) Crear registry con array tipado y helpers: getBySlug, filterByTag.
2) Hub page:
   - grid responsive
   - filtros por category/status
   - search por title/tags
3) App page:
   - header editorial (title/tagline/stack)
   - mount del canvas/app
   - panel “controls” (si aplica)
4) Añadir comando de “add app” (manual):
   - duplicar template en /apps/_template
   - registrar en registry con dynamic import

## DoD
- Agregar app nueva = crear carpeta + 1 línea en registry
- Build genera chunks por app
- Navegación rápida sin leaks (destroy correcto)
