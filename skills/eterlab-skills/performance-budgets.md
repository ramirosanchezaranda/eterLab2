# Skill: Performance Budgets (WebGL + UI)

## Objetivo
Presupuestos de performance y degradación automática:
- cap DPR, cap FPS, cap draw calls
- toggle “effects off”
- perfiles: desktop / laptop / mobile
- evitar cuelgues (contexto, post, texturas)

## Presupuestos sugeridos
- DPR: 1..2 desktop, 1..1.5 mobile
- Draw calls: < 150 (hero), < 80 (background)
- Texturas: <= 2K para hero (salvo necesidad)
- Post: off por default en mobile

## Proceso
1) Medir FPS y decidir degradación:
   - bajar DPR
   - desactivar post
   - reducir samples/iterations en shader
2) Pausar RAF en hidden tab
3) Evitar re-render React por frame (store selectors)
4) Logs de perf en dev

## DoD
- no stutter obvio en navegación
- no freeze al cambiar apps
- toggle “low power mode” funciona
