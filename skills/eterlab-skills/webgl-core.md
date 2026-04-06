# Skill: WebGL Core (Three.js/R3F agnóstico y reusable)

## Objetivo
Crear un core WebGL reusable para todas las apps:
- renderer + scene + camera + loop
- resize/dpr cap
- resource manager (dispose)
- input (pointer) + time + perf metrics
- fallback no-webgl y reduced motion

## Entradas
- Canvas container
- Config por app (camera preset, tone mapping, post, etc.)

## Salidas
- src/webgl/renderer/createRenderer.ts
- src/webgl/runtime/createRuntime.ts (loop + events)
- src/webgl/resources/ResourceTracker.ts (dispose)
- presets: camera, lights, env

## Reglas críticas
- dpr cap: clamp(devicePixelRatio, 1..2) (mobile menor)
- pausar RAF si tab hidden
- limpiar todo en destroy (renderer, geometries, textures, listeners)

## Proceso
1) createRenderer({ canvas, alpha, antialias, powerPreference })
2) createRuntime({ renderer, scene, camera })
   - tick(delta) -> app hook
   - resize()
   - pause/resume
3) ResourceTracker:
   - track(mesh/material/texture)
   - disposeAll()
4) Input:
   - pointer pos/velocity
   - wheel/scroll normalized
5) Perf:
   - FPS simple y threshold para degradar (bajar dpr o desactivar post)

## DoD
- Correr 2 apps seguidas sin leaks ni “WebGL context lost”
- Cambio de route: destroy libera recursos
- Reduced motion baja intensidad o pausa anims
