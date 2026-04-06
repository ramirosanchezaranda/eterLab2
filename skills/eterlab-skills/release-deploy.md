# Skill: Release/Deploy (Vercel + versiones de labs)

## Objetivo
Deploy pro:
- build por chunks, assets optimizados
- base path configurable
- versionado de apps/labs
- changelog de labs

## Proceso
1) Scripts:
   - build, preview, lint
   - optional: build:analyze
2) Generar manifest de apps (desde registry)
3) Thumbnails optimizadas (webp)
4) Deploy Vercel:
   - SPA routes OK
5) Changelog:
   - fecha + slug + cambios

## DoD
- deploy sin rutas rotas
- performance básica OK
- registry consistente en prod
