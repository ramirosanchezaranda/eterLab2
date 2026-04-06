# Skill: Controls GUI (Panel de controles reutilizable)

## Objetivo
Sistema de controles UI unificado para todos los labs:
- Slider, color picker, toggle, select, button
- Folders colapsables para organizar
- Estilo consistente (dark theme, compacto)
- Sync automático con store/state
- Sin dependencias externas (o wrapper sobre lil-gui/tweakpane)

## Entradas
- Schema de controles por app
- Store/state a conectar
- Container DOM donde montar

## Salidas
- src/shared/ui/controls/
  - createPanel.ts (factory principal)
  - Slider.ts
  - ColorPicker.ts
  - Toggle.ts
  - Select.ts
  - Button.ts
  - Folder.ts
  - styles.css

## API Principal
```typescript
interface PanelOptions {
  title?: string
  collapsed?: boolean
  width?: number
  position?: 'left' | 'right'
}

interface ControlBinding<T> {
  value: T
  onChange: (value: T) => void
}

const panel = createPanel(container, { title: 'Settings' })

// Slider
panel.addSlider('Metalness', {
  value: 0.5,
  min: 0,
  max: 1,
  step: 0.01,
  onChange: (v) => material.metalness = v
})

// Color
panel.addColor('Color', {
  value: '#ff0044',
  onChange: (v) => material.color.set(v)
})

// Toggle
panel.addToggle('Wireframe', {
  value: false,
  onChange: (v) => material.wireframe = v
})

// Select
panel.addSelect('Preset', {
  value: 'chrome',
  options: ['chrome', 'plastic', 'gold'],
  onChange: (v) => applyPreset(v)
})

// Button
panel.addButton('Export PNG', {
  onClick: () => exportPNG(canvas)
})

// Folder
const folder = panel.addFolder('Advanced', { collapsed: true })
folder.addSlider('Roughness', { ... })
```

## Implementación Base

### Slider
```typescript
export function createSlider(
  container: HTMLElement,
  label: string,
  options: SliderOptions
): HTMLInputElement {
  const { value, min, max, step = 1, onChange } = options
  
  const wrapper = document.createElement('div')
  wrapper.className = 'ctrl-slider'
  
  const labelEl = document.createElement('label')
  const valueDisplay = document.createElement('span')
  valueDisplay.className = 'ctrl-value'
  valueDisplay.textContent = String(value)
  labelEl.append(label, valueDisplay)
  
  const input = document.createElement('input')
  input.type = 'range'
  input.min = String(min)
  input.max = String(max)
  input.step = String(step)
  input.value = String(value)
  
  input.addEventListener('input', () => {
    const v = parseFloat(input.value)
    valueDisplay.textContent = v.toFixed(step < 1 ? 2 : 0)
    onChange(v)
  })
  
  wrapper.append(labelEl, input)
  container.appendChild(wrapper)
  
  return input
}
```

### Color Picker
```typescript
export function createColorPicker(
  container: HTMLElement,
  label: string,
  options: ColorOptions
): HTMLInputElement {
  const { value, onChange } = options
  
  const wrapper = document.createElement('div')
  wrapper.className = 'ctrl-color'
  
  const labelEl = document.createElement('label')
  labelEl.textContent = label
  
  const input = document.createElement('input')
  input.type = 'color'
  input.value = value
  
  input.addEventListener('input', () => onChange(input.value))
  
  wrapper.append(labelEl, input)
  container.appendChild(wrapper)
  
  return input
}
```

### Folder
```typescript
export function createFolder(
  container: HTMLElement,
  title: string,
  options: FolderOptions = {}
): { element: HTMLElement; addSlider: typeof createSlider; ... } {
  const { collapsed = false } = options
  
  const wrapper = document.createElement('div')
  wrapper.className = 'ctrl-folder'
  
  const header = document.createElement('div')
  header.className = 'ctrl-folder-header'
  header.textContent = title
  
  const content = document.createElement('div')
  content.className = 'ctrl-folder-content'
  if (collapsed) content.style.display = 'none'
  
  header.onclick = () => {
    const isHidden = content.style.display === 'none'
    content.style.display = isHidden ? 'block' : 'none'
    wrapper.classList.toggle('collapsed', !isHidden)
  }
  
  wrapper.append(header, content)
  container.appendChild(wrapper)
  
  // Retornar API para agregar controles al folder
  return {
    element: wrapper,
    addSlider: (label, opts) => createSlider(content, label, opts),
    addColor: (label, opts) => createColorPicker(content, label, opts),
    addToggle: (label, opts) => createToggle(content, label, opts),
    addButton: (label, opts) => createButton(content, label, opts)
  }
}
```

## Estilos Base
```css
.ctrl-panel {
  position: fixed;
  top: 1rem;
  right: 1rem;
  width: 260px;
  background: rgba(0, 0, 0, 0.85);
  border-radius: 8px;
  padding: 0.75rem;
  font-family: system-ui, sans-serif;
  font-size: 12px;
  color: #fff;
  backdrop-filter: blur(10px);
  z-index: 1000;
}

.ctrl-panel-title {
  font-weight: 600;
  margin-bottom: 0.75rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid rgba(255,255,255,0.1);
}

.ctrl-slider,
.ctrl-color,
.ctrl-toggle,
.ctrl-select {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
}

.ctrl-slider input[type="range"] {
  width: 120px;
  accent-color: #00ff88;
}

.ctrl-value {
  font-variant-numeric: tabular-nums;
  min-width: 3ch;
  text-align: right;
  margin-left: 0.5rem;
  opacity: 0.7;
}

.ctrl-color input[type="color"] {
  width: 32px;
  height: 24px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.ctrl-button {
  width: 100%;
  padding: 0.5rem;
  margin-top: 0.25rem;
  background: rgba(255,255,255,0.1);
  border: none;
  border-radius: 4px;
  color: #fff;
  cursor: pointer;
  transition: background 0.15s;
}

.ctrl-button:hover {
  background: rgba(255,255,255,0.2);
}

.ctrl-folder-header {
  cursor: pointer;
  padding: 0.5rem 0;
  border-bottom: 1px solid rgba(255,255,255,0.1);
  user-select: none;
}

.ctrl-folder-header::before {
  content: '▼';
  margin-right: 0.5rem;
  font-size: 0.7em;
}

.ctrl-folder.collapsed .ctrl-folder-header::before {
  content: '▶';
}
```

## Integración con Store
```typescript
// Patrón: conectar panel con store
function connectPanelToStore<T extends Record<string, any>>(
  panel: Panel,
  store: Store<T>,
  schema: ControlSchema<T>
) {
  const state = store.get()
  const inputs: Map<keyof T, HTMLInputElement> = new Map()
  
  // Crear controles
  for (const [key, config] of Object.entries(schema)) {
    const input = panel.addSlider(config.label, {
      ...config,
      value: state[key],
      onChange: (v) => store.set({ [key]: v } as Partial<T>)
    })
    inputs.set(key as keyof T, input)
  }
  
  // Sync inverso: store -> UI
  store.subscribe((newState) => {
    for (const [key, input] of inputs) {
      if (input.value !== String(newState[key])) {
        input.value = String(newState[key])
      }
    }
  })
}
```

## Alternativa: Wrapper sobre lil-gui
```typescript
// Si preferís una lib probada
import GUI from 'lil-gui'

export function createLilGuiPanel(
  state: Record<string, any>,
  onChange: (key: string, value: any) => void
): GUI {
  const gui = new GUI({ title: 'Settings' })
  
  for (const [key, value] of Object.entries(state)) {
    gui.add(state, key)
       .onChange((v: any) => onChange(key, v))
  }
  
  return gui
}
```

## Reglas críticas
- Touch targets mínimo 44px en mobile
- Keyboard accessible (tab + arrow keys en sliders)
- No bloquear el canvas (position fixed, pointer-events)
- Debounce en onChange para sliders (evitar spam)
- Valores numéricos con tabular-nums (no salte el layout)

## Mobile Considerations
```typescript
// Colapsar panel en mobile
if (window.innerWidth < 768) {
  panel.collapse()
  // O mover a bottom sheet
}

// Touch-friendly
input.addEventListener('touchstart', (e) => {
  e.stopPropagation() // No interferir con canvas
})
```

## Anti-patrones
- onChange en cada pixel de drag (sin debounce)
- Panel que tapa toda la pantalla en mobile
- Inputs sin labels (accesibilidad)
- Colores sin contraste suficiente
- Z-index wars con otros elementos

## DoD
- Panel renderiza con todos los controles
- Slider: arrastra smooth, muestra valor
- Color: abre picker nativo, actualiza en tiempo real
- Toggle: click cambia estado visible
- Folder: colapsa/expande
- Mobile: usable con touch
- Keyboard: navegable con Tab
