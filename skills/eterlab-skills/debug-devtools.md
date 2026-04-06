# Skill: Debug & DevTools (Spector.js, Stats, Shader Errors, Profiling)

## Objetivo
Toolkit de debugging profesional para desarrollo WebGL:
- FPS/Memory stats en pantalla
- Spector.js para inspeccionar draw calls
- Parser de errores de shader con líneas legibles
- Performance profiling
- Toggles de debug (wireframe, normals, UVs)
- Logging estructurado

## Entradas
- Renderer Three.js / WebGL context
- Configuración de qué herramientas activar

## Salidas
- src/shared/debug/
  - stats.ts (FPS/memory overlay)
  - shaderErrors.ts (parser de errores GLSL)
  - debugPanel.ts (toggles visuales)
  - profiler.ts (timing de operaciones)
  - logger.ts (logging estructurado)
- Integración condicional (solo en dev)

## Stats.js Overlay
```typescript
import Stats from 'stats.js'

interface StatsOptions {
  position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
  panels?: ('fps' | 'ms' | 'memory')[]
}

function createStats(options: StatsOptions = {}): Stats {
  const { position = 'top-left', panels = ['fps', 'ms'] } = options
  
  const stats = new Stats()
  
  // Configurar paneles visibles
  panels.forEach((panel, i) => {
    const panelIndex = { fps: 0, ms: 1, memory: 2 }[panel]
    if (i === 0) stats.showPanel(panelIndex)
  })
  
  // Posicionar
  const positions: Record<string, [string, string]> = {
    'top-left': ['0', '0'],
    'top-right': ['auto', '0'],
    'bottom-left': ['0', 'auto'],
    'bottom-right': ['auto', 'auto']
  }
  const [left, top] = positions[position]
  
  stats.dom.style.position = 'fixed'
  stats.dom.style.left = left === 'auto' ? '' : left
  stats.dom.style.right = left === 'auto' ? '0' : ''
  stats.dom.style.top = top === 'auto' ? '' : top
  stats.dom.style.bottom = top === 'auto' ? '0' : ''
  stats.dom.style.zIndex = '9999'
  
  document.body.appendChild(stats.dom)
  
  return stats
}

// Uso en render loop
const stats = createStats({ panels: ['fps', 'ms', 'memory'] })

function animate() {
  stats.begin()
  
  // ... render ...
  
  stats.end()
  requestAnimationFrame(animate)
}
```

## Custom Debug Overlay (sin dependencias)
```typescript
interface DebugInfo {
  fps: number
  drawCalls: number
  triangles: number
  textures: number
  geometries: number
  programs: number
}

class DebugOverlay {
  private element: HTMLElement
  private lastTime = performance.now()
  private frameCount = 0
  private fps = 0
  
  constructor(private renderer: THREE.WebGLRenderer) {
    this.element = this.createOverlay()
    document.body.appendChild(this.element)
  }
  
  private createOverlay(): HTMLElement {
    const el = document.createElement('div')
    el.id = 'debug-overlay'
    el.innerHTML = `
      <style>
        #debug-overlay {
          position: fixed;
          top: 10px;
          left: 10px;
          background: rgba(0,0,0,0.8);
          color: #0f0;
          font-family: monospace;
          font-size: 12px;
          padding: 8px 12px;
          border-radius: 4px;
          z-index: 9999;
          pointer-events: none;
        }
        #debug-overlay .row { 
          display: flex; 
          justify-content: space-between;
          gap: 2rem;
        }
        #debug-overlay .label { opacity: 0.7; }
        #debug-overlay .value { text-align: right; }
        #debug-overlay .warn { color: #ff0; }
        #debug-overlay .error { color: #f44; }
      </style>
      <div class="row"><span class="label">FPS</span><span class="value" id="dbg-fps">--</span></div>
      <div class="row"><span class="label">Draw Calls</span><span class="value" id="dbg-draws">--</span></div>
      <div class="row"><span class="label">Triangles</span><span class="value" id="dbg-tris">--</span></div>
      <div class="row"><span class="label">Textures</span><span class="value" id="dbg-tex">--</span></div>
      <div class="row"><span class="label">Geometries</span><span class="value" id="dbg-geo">--</span></div>
    `
    return el
  }
  
  update() {
    this.frameCount++
    const now = performance.now()
    
    if (now - this.lastTime >= 1000) {
      this.fps = this.frameCount
      this.frameCount = 0
      this.lastTime = now
      this.render()
    }
  }
  
  private render() {
    const info = this.renderer.info
    
    const fpsEl = this.element.querySelector('#dbg-fps')!
    fpsEl.textContent = String(this.fps)
    fpsEl.className = `value ${this.fps < 30 ? 'error' : this.fps < 55 ? 'warn' : ''}`
    
    const drawsEl = this.element.querySelector('#dbg-draws')!
    drawsEl.textContent = String(info.render.calls)
    drawsEl.className = `value ${info.render.calls > 200 ? 'warn' : ''}`
    
    this.element.querySelector('#dbg-tris')!.textContent = 
      this.formatNumber(info.render.triangles)
    this.element.querySelector('#dbg-tex')!.textContent = 
      String(info.memory.textures)
    this.element.querySelector('#dbg-geo')!.textContent = 
      String(info.memory.geometries)
  }
  
  private formatNumber(n: number): string {
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M'
    if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K'
    return String(n)
  }
  
  destroy() {
    this.element.remove()
  }
}
```

## Shader Error Parser
```typescript
interface ShaderError {
  type: 'vertex' | 'fragment'
  line: number
  message: string
  code: string      // línea de código con error
  context: string[] // líneas cercanas
}

function parseShaderError(
  log: string, 
  source: string,
  type: 'vertex' | 'fragment'
): ShaderError[] {
  const lines = source.split('\n')
  const errors: ShaderError[] = []
  
  // Formato típico: "ERROR: 0:42: 'variable' : undeclared identifier"
  const regex = /ERROR:\s*\d+:(\d+):\s*(.+)/g
  let match
  
  while ((match = regex.exec(log)) !== null) {
    const lineNum = parseInt(match[1], 10)
    const message = match[2].trim()
    
    // Contexto: 2 líneas antes y después
    const start = Math.max(0, lineNum - 3)
    const end = Math.min(lines.length, lineNum + 2)
    const context = lines.slice(start, end).map((line, i) => {
      const num = start + i + 1
      const marker = num === lineNum ? '>> ' : '   '
      return `${marker}${num.toString().padStart(3)}: ${line}`
    })
    
    errors.push({
      type,
      line: lineNum,
      message,
      code: lines[lineNum - 1] || '',
      context
    })
  }
  
  return errors
}

function formatShaderErrors(errors: ShaderError[]): string {
  return errors.map(e => `
╔═══ ${e.type.toUpperCase()} SHADER ERROR ═══
║ Line ${e.line}: ${e.message}
╟───────────────────────────
${e.context.join('\n')}
╚═══════════════════════════
`).join('\n')
}

// Uso con Three.js
function compileShaderSafe(
  renderer: THREE.WebGLRenderer,
  material: THREE.ShaderMaterial
): boolean {
  // Forzar compilación
  renderer.compile(new THREE.Scene().add(new THREE.Mesh(
    new THREE.PlaneGeometry(),
    material
  )), new THREE.PerspectiveCamera())
  
  const gl = renderer.getContext()
  const program = renderer.properties.get(material).program
  
  if (!program) return false
  
  const vertexShader = program.vertexShader
  const fragmentShader = program.fragmentShader
  
  const vertexLog = gl.getShaderInfoLog(vertexShader)
  const fragmentLog = gl.getShaderInfoLog(fragmentShader)
  
  if (vertexLog) {
    const errors = parseShaderError(vertexLog, material.vertexShader, 'vertex')
    console.error(formatShaderErrors(errors))
    return false
  }
  
  if (fragmentLog) {
    const errors = parseShaderError(fragmentLog, material.fragmentShader, 'fragment')
    console.error(formatShaderErrors(errors))
    return false
  }
  
  return true
}
```

## Debug Panel (Toggles)
```typescript
interface DebugToggles {
  wireframe: boolean
  normals: boolean
  uvs: boolean
  boundingBoxes: boolean
  axes: boolean
  grid: boolean
}

class DebugPanel {
  private panel: HTMLElement
  private toggles: DebugToggles = {
    wireframe: false,
    normals: false,
    uvs: false,
    boundingBoxes: false,
    axes: false,
    grid: false
  }
  
  constructor(
    private scene: THREE.Scene,
    private onChange: (toggles: DebugToggles) => void
  ) {
    this.panel = this.createPanel()
    this.bindKeyboard()
  }
  
  private createPanel(): HTMLElement {
    const panel = document.createElement('div')
    panel.id = 'debug-panel'
    panel.innerHTML = `
      <style>
        #debug-panel {
          position: fixed;
          top: 10px;
          right: 10px;
          background: rgba(0,0,0,0.85);
          padding: 12px;
          border-radius: 8px;
          font-family: monospace;
          font-size: 12px;
          color: #fff;
          z-index: 9998;
        }
        #debug-panel h4 { margin: 0 0 8px; color: #888; }
        #debug-panel label {
          display: flex;
          align-items: center;
          gap: 8px;
          margin: 4px 0;
          cursor: pointer;
        }
        #debug-panel input { accent-color: #0f0; }
        #debug-panel .key { 
          background: #333; 
          padding: 2px 6px; 
          border-radius: 3px;
          font-size: 10px;
        }
      </style>
      <h4>Debug [D]</h4>
      <label><input type="checkbox" data-toggle="wireframe"> Wireframe <span class="key">W</span></label>
      <label><input type="checkbox" data-toggle="normals"> Normals <span class="key">N</span></label>
      <label><input type="checkbox" data-toggle="boundingBoxes"> Bounds <span class="key">B</span></label>
      <label><input type="checkbox" data-toggle="axes"> Axes <span class="key">A</span></label>
      <label><input type="checkbox" data-toggle="grid"> Grid <span class="key">G</span></label>
    `
    
    panel.querySelectorAll('input').forEach(input => {
      const key = input.dataset.toggle as keyof DebugToggles
      input.addEventListener('change', () => {
        this.toggles[key] = (input as HTMLInputElement).checked
        this.onChange(this.toggles)
      })
    })
    
    document.body.appendChild(panel)
    return panel
  }
  
  private bindKeyboard() {
    const keyMap: Record<string, keyof DebugToggles> = {
      'w': 'wireframe',
      'n': 'normals',
      'b': 'boundingBoxes',
      'a': 'axes',
      'g': 'grid'
    }
    
    window.addEventListener('keydown', (e) => {
      // Solo si no está en input
      if ((e.target as HTMLElement).tagName === 'INPUT') return
      
      const toggle = keyMap[e.key.toLowerCase()]
      if (toggle) {
        this.toggles[toggle] = !this.toggles[toggle]
        this.updateUI()
        this.onChange(this.toggles)
      }
      
      // D = toggle panel visibility
      if (e.key.toLowerCase() === 'd') {
        this.panel.style.display = 
          this.panel.style.display === 'none' ? 'block' : 'none'
      }
    })
  }
  
  private updateUI() {
    this.panel.querySelectorAll('input').forEach(input => {
      const key = input.dataset.toggle as keyof DebugToggles
      ;(input as HTMLInputElement).checked = this.toggles[key]
    })
  }
}

// Aplicar toggles a la escena
function applyDebugToggles(scene: THREE.Scene, toggles: DebugToggles) {
  scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (obj.material instanceof THREE.Material) {
        obj.material.wireframe = toggles.wireframe
      }
    }
  })
  
  // Helpers
  let axesHelper = scene.getObjectByName('debug-axes')
  if (toggles.axes && !axesHelper) {
    axesHelper = new THREE.AxesHelper(5)
    axesHelper.name = 'debug-axes'
    scene.add(axesHelper)
  } else if (!toggles.axes && axesHelper) {
    scene.remove(axesHelper)
  }
  
  let gridHelper = scene.getObjectByName('debug-grid')
  if (toggles.grid && !gridHelper) {
    gridHelper = new THREE.GridHelper(10, 10)
    gridHelper.name = 'debug-grid'
    scene.add(gridHelper)
  } else if (!toggles.grid && gridHelper) {
    scene.remove(gridHelper)
  }
}
```

## Performance Profiler
```typescript
class Profiler {
  private marks: Map<string, number> = new Map()
  private measurements: Map<string, number[]> = new Map()
  
  start(label: string) {
    this.marks.set(label, performance.now())
  }
  
  end(label: string): number {
    const start = this.marks.get(label)
    if (!start) return 0
    
    const duration = performance.now() - start
    
    if (!this.measurements.has(label)) {
      this.measurements.set(label, [])
    }
    
    const samples = this.measurements.get(label)!
    samples.push(duration)
    
    // Mantener últimas 60 muestras
    if (samples.length > 60) samples.shift()
    
    return duration
  }
  
  getAverage(label: string): number {
    const samples = this.measurements.get(label)
    if (!samples || samples.length === 0) return 0
    return samples.reduce((a, b) => a + b) / samples.length
  }
  
  report(): Record<string, { avg: number; max: number; min: number }> {
    const report: Record<string, any> = {}
    
    for (const [label, samples] of this.measurements) {
      report[label] = {
        avg: this.getAverage(label).toFixed(2) + 'ms',
        max: Math.max(...samples).toFixed(2) + 'ms',
        min: Math.min(...samples).toFixed(2) + 'ms'
      }
    }
    
    return report
  }
  
  log() {
    console.table(this.report())
  }
}

// Uso
const profiler = new Profiler()

function animate() {
  profiler.start('frame')
  
  profiler.start('physics')
  updatePhysics()
  profiler.end('physics')
  
  profiler.start('render')
  renderer.render(scene, camera)
  profiler.end('render')
  
  profiler.end('frame')
  
  // Log cada 5 segundos
  if (Math.random() < 0.003) profiler.log()
  
  requestAnimationFrame(animate)
}
```

## Spector.js Integration
```typescript
// Solo en dev
async function initSpector() {
  if (import.meta.env.PROD) return null
  
  const { default: SPECTOR } = await import('spectorjs')
  const spector = new SPECTOR.Spector()
  
  // Captura automática al presionar F12
  window.addEventListener('keydown', (e) => {
    if (e.key === 'F12' && e.shiftKey) {
      e.preventDefault()
      spector.captureNextFrame(document.querySelector('canvas'))
    }
  })
  
  console.log('Spector.js ready. Press Shift+F12 to capture frame.')
  
  return spector
}
```

## Conditional Debug (solo dev)
```typescript
// src/shared/debug/index.ts
export async function initDebugTools(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene
) {
  // Solo en desarrollo
  if (import.meta.env.PROD) {
    return { stats: null, overlay: null, panel: null }
  }
  
  const [Stats] = await Promise.all([
    import('stats.js').then(m => m.default)
  ])
  
  const stats = new Stats()
  stats.showPanel(0)
  document.body.appendChild(stats.dom)
  
  const overlay = new DebugOverlay(renderer)
  const panel = new DebugPanel(scene, (t) => applyDebugToggles(scene, t))
  
  // Spector (opcional)
  initSpector()
  
  return { stats, overlay, panel }
}

// Uso
const debug = await initDebugTools(renderer, scene)

function animate() {
  debug.stats?.begin()
  
  // ... render ...
  
  debug.stats?.end()
  debug.overlay?.update()
}
```

## Structured Logging
```typescript
type LogLevel = 'debug' | 'info' | 'warn' | 'error'

const logger = {
  _level: 'debug' as LogLevel,
  
  setLevel(level: LogLevel) {
    this._level = level
  },
  
  debug(...args: any[]) {
    if (import.meta.env.DEV) {
      console.debug('[DEBUG]', ...args)
    }
  },
  
  info(...args: any[]) {
    console.info('[INFO]', ...args)
  },
  
  warn(...args: any[]) {
    console.warn('[WARN]', ...args)
  },
  
  error(...args: any[]) {
    console.error('[ERROR]', ...args)
  },
  
  group(label: string) {
    console.group(label)
  },
  
  groupEnd() {
    console.groupEnd()
  },
  
  // Performance mark
  time(label: string) {
    console.time(label)
  },
  
  timeEnd(label: string) {
    console.timeEnd(label)
  }
}

export { logger }
```

## Anti-patrones
- Dejar stats.js en producción (overhead)
- console.log en render loop (destroza performance)
- Debug panel sin keyboard shortcuts
- No parsear errores de shader (ilegibles)
- Profiler que mide su propio overhead

## DoD
- FPS overlay visible en dev, oculto en prod
- Shader error muestra línea exacta con contexto
- Debug toggles funcionan con teclado
- Profiler identifica bottlenecks
- Shift+F12 captura frame con Spector
- Build producción: 0 código de debug
