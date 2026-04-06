# Skill: Visual Regression para Labs (screenshots WebGL/UI)

## Objetivo
Tests visuales para detectar cambios en shaders/UI:
- screenshots deterministas
- baseline + diff
- report HTML

## Reglas para determinismo
- viewport fijo + DPR fijo
- animaciones pausadas o time fixed
- seed fijo
- esperar 2 frames tras load

## Proceso
1) Crear harness /__test-labs?slug=...
2) Playwright:
   - captura por lab
   - compara y genera diff
3) Script update baselines

## DoD
- cambios de shader detectados
- baseline actualizable por comando
- report accesible en CI/local
