# Skill: Shader Pipeline GLSL (pro)

## Objetivo
Pipeline de shaders modular y escalable:
- importar .glsl en Vite
- librería de utilidades (noise/fbm/sdf/color/dither)
- uniforms tipados + presets (looks)
- hot reload estable (sin romper todo)

## Entradas
- Shaders base: vertex/fragment
- Lista de utilidades (noise, fbm, hash, palettes)

## Salidas
- src/webgl/shaders/
  - chunks/ (noise.glsl, fbm.glsl, sdf.glsl, color.glsl)
  - materials/ (liquid, halftone, iridescent)
  - compile.ts (string assembly / defines)
- “Uniform Schema” por material + presets

## Reglas
- Nada de strings enormes inline
- Uniforms centralizados: uTime, uRes, uPointer, uScroll, uAccent
- Presets versionados: lookName -> uniform defaults

## Proceso
1) Config Vite para importar .glsl (plugin o raw import).
2) Definir chunks y convención:
   - #include <noise> (resolver en compile.ts)
3) Definir MaterialFactory:
   - createLiquidMaterial(preset)
4) Presets:
   - liquid: subtle / bold / noir / iridescent
5) Controls (opcional):
   - panel para editar uniforms con límites

## DoD
- Shader se compila con includes
- Cambiar preset no rompe render
- Uniforms actualizan sin stutter
