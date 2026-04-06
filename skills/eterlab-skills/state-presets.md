# Skill: State & Presets (localStorage + sync UI↔WebGL)

## Objetivo
Sistema robusto de estado y presets:
- guardar/cargar configuraciones en localStorage
- sync bidireccional UI controls ↔ estado ↔ WebGL uniforms
- presets predefinidos + custom del usuario
- undo/redo opcional
- migración de versiones de schema

## Entradas
- Schema de configuración por app (tipos, defaults, límites)
- Keys de localStorage existentes (NO cambiar si hay usuarios)

## Salidas
- src/shared/state/
  - createStore.ts (estado reactivo simple)
  - presets.ts (save/load/list/delete)
  - sync.ts (conectar UI + WebGL)
  - migrate.ts (versionar schemas)

## Schema de Store
```typescript
type StoreConfig<T> = {
  key: string              // localStorage key (INMUTABLE)
  version: number          // para migraciones
  defaults: T              // valores por defecto
  validate?: (data: unknown) => T | null
}

type Store<T> = {
  get: () => T
  set: (partial: Partial<T>) => void
  subscribe: (fn: (state: T) => void) => () => void
  save: () => void
  load: () => void
  reset: () => void
}
```

## Reglas críticas
- Keys de localStorage son SAGRADAS: nunca cambiar si ya hay datos de usuarios
- Siempre validar datos cargados (puede estar corrupto/viejo)
- Versionar schema: si cambia estructura, migrar automáticamente
- Guardar solo en interacción del usuario, no en cada frame
- Debounce en auto-save (300-500ms)

## Proceso
1) Definir schema tipado con defaults:
```typescript
const WEB3D_DEFAULTS = {
  metalness: 0.5,
  roughness: 0.3,
  color: '#ffffff',
  envIntensity: 1.0
} as const
```

2) Crear store:
```typescript
const store = createStore({
  key: 'web3d_preset_v2',  // NUNCA CAMBIAR
  version: 2,
  defaults: WEB3D_DEFAULTS,
  validate: validateWeb3dConfig
})
```

3) Sync con UI:
```typescript
// UI -> Store
slider.oninput = () => store.set({ metalness: slider.value })

// Store -> UI (inicial + cambios externos)
store.subscribe(state => {
  slider.value = state.metalness
})
```

4) Sync con WebGL:
```typescript
store.subscribe(state => {
  material.metalness = state.metalness
  material.color.set(state.color)
})
```

5) Presets predefinidos:
```typescript
const PRESETS = {
  chrome: { metalness: 1, roughness: 0, color: '#cccccc' },
  plastic: { metalness: 0, roughness: 0.5, color: '#ff0044' },
  gold: { metalness: 1, roughness: 0.3, color: '#ffd700' }
}

function applyPreset(name: string) {
  store.set(PRESETS[name])
}
```

6) Migración de versiones:
```typescript
function migrate(data: unknown, fromVersion: number): Config {
  if (fromVersion === 1) {
    // v1 tenía 'metal' en vez de 'metalness'
    return { ...defaults, metalness: data.metal ?? 0.5 }
  }
  return data as Config
}
```

## Patrón Undo/Redo (opcional)
```typescript
type History<T> = {
  past: T[]
  present: T
  future: T[]
}

function undo() {
  if (history.past.length === 0) return
  const prev = history.past.pop()
  history.future.unshift(history.present)
  history.present = prev
  store.set(prev)
}
```

## Anti-patrones
- Guardar en localStorage cada frame (perf + wear)
- Cambiar key de localStorage en refactor (rompe datos de usuarios)
- No validar datos cargados (crash si corrupto)
- Estado global mutable sin subscriptions (bugs de sync)
- Guardar referencias circulares (JSON.stringify falla)

## DoD
- Cargar app con datos previos: funciona sin errores
- Cambiar slider: estado + WebGL actualizan
- Cerrar y reabrir: valores persisten
- Datos corruptos en localStorage: carga defaults sin crash
- Schema viejo: migra automáticamente
