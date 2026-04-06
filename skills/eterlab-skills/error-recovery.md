# Skill: Error Recovery (WebGL Context Lost, Fallbacks, Resilience)

## Objetivo
Sistema robusto de manejo de errores y recuperación:
- WebGL context lost/restored
- Fallbacks graceful (no-WebGL, no-WebGL2, mobile)
- Error boundaries para UI
- Retry logic para assets/network
- User feedback claro sin exponer detalles técnicos

## Entradas
- Canvas y renderer WebGL
- Configuración de fallbacks por feature
- Callbacks de error/recovery

## Salidas
- src/shared/errors/
  - WebGLRecovery.ts
  - ErrorBoundary.ts (React) o errorHandler.ts (Vanilla)
  - fallbacks.ts
  - retry.ts
  - notify.ts (user feedback)

## WebGL Context Lost Recovery
```typescript
interface RecoveryOptions {
  canvas: HTMLCanvasElement
  onLost?: () => void
  onRestored?: () => void
  onFatalError?: (error: Error) => void
  maxRetries?: number
}

class WebGLRecovery {
  private retryCount = 0
  private isLost = false
  
  constructor(private options: RecoveryOptions) {
    this.bindEvents()
  }
  
  private bindEvents() {
    const { canvas } = this.options
    
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault() // CRÍTICO: permite recovery
      this.handleContextLost()
    })
    
    canvas.addEventListener('webglcontextrestored', () => {
      this.handleContextRestored()
    })
  }
  
  private handleContextLost() {
    console.warn('WebGL context lost')
    this.isLost = true
    this.options.onLost?.()
    
    // Pausar render loop
    // Mostrar UI de "reconectando..."
  }
  
  private handleContextRestored() {
    console.log('WebGL context restored')
    this.isLost = false
    this.retryCount = 0
    this.options.onRestored?.()
    
    // Re-inicializar renderer, recargar texturas, geometrías
  }
  
  // Forzar pérdida para testing
  simulateLoss() {
    const ext = this.getContext()?.getExtension('WEBGL_lose_context')
    ext?.loseContext()
    
    // Auto-restore después de 2s (para testing)
    setTimeout(() => ext?.restoreContext(), 2000)
  }
  
  private getContext(): WebGLRenderingContext | null {
    return this.options.canvas.getContext('webgl') || 
           this.options.canvas.getContext('webgl2')
  }
  
  get contextLost(): boolean {
    return this.isLost
  }
}
```

## Detección de Capacidades
```typescript
interface WebGLCapabilities {
  webgl: boolean
  webgl2: boolean
  maxTextureSize: number
  maxRenderbufferSize: number
  floatTextures: boolean
  depthTexture: boolean
  anisotropy: number
  isMobile: boolean
  isLowEnd: boolean
}

function detectCapabilities(): WebGLCapabilities {
  const canvas = document.createElement('canvas')
  const gl2 = canvas.getContext('webgl2')
  const gl = gl2 || canvas.getContext('webgl')
  
  if (!gl) {
    return {
      webgl: false,
      webgl2: false,
      maxTextureSize: 0,
      maxRenderbufferSize: 0,
      floatTextures: false,
      depthTexture: false,
      anisotropy: 0,
      isMobile: /Mobi|Android/i.test(navigator.userAgent),
      isLowEnd: true
    }
  }
  
  const debugInfo = gl.getExtension('WEBGL_debug_renderer_info')
  const renderer = debugInfo 
    ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)
    : 'unknown'
  
  // Detectar GPUs low-end
  const isLowEnd = /Mali|Adreno 3|Intel HD 4|SwiftShader/i.test(renderer)
  
  const anisotropyExt = gl.getExtension('EXT_texture_filter_anisotropic')
  
  return {
    webgl: true,
    webgl2: !!gl2,
    maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE),
    maxRenderbufferSize: gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),
    floatTextures: !!gl.getExtension('OES_texture_float'),
    depthTexture: !!gl.getExtension('WEBGL_depth_texture'),
    anisotropy: anisotropyExt 
      ? gl.getParameter(anisotropyExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT)
      : 0,
    isMobile: /Mobi|Android/i.test(navigator.userAgent),
    isLowEnd
  }
}
```

## Fallback System
```typescript
type FallbackLevel = 'full' | 'reduced' | 'static' | 'none'

interface FallbackConfig {
  checkCapabilities: () => WebGLCapabilities
  levels: {
    full: () => void      // WebGL2 + todo activado
    reduced: () => void   // WebGL1, sin post-processing
    static: () => void    // Imagen estática
    none: () => void      // Mensaje de error
  }
}

function initWithFallback(config: FallbackConfig): FallbackLevel {
  const caps = config.checkCapabilities()
  
  if (!caps.webgl) {
    config.levels.none()
    return 'none'
  }
  
  if (caps.isLowEnd || !caps.webgl2) {
    try {
      config.levels.reduced()
      return 'reduced'
    } catch {
      config.levels.static()
      return 'static'
    }
  }
  
  try {
    config.levels.full()
    return 'full'
  } catch (error) {
    console.error('Full mode failed, trying reduced:', error)
    try {
      config.levels.reduced()
      return 'reduced'
    } catch {
      config.levels.static()
      return 'static'
    }
  }
}

// Uso
const level = initWithFallback({
  checkCapabilities: detectCapabilities,
  levels: {
    full: () => initFullExperience(),
    reduced: () => initReducedExperience(),
    static: () => showStaticFallback(),
    none: () => showNoWebGLMessage()
  }
})
```

## Static Fallback
```typescript
function showStaticFallback(container: HTMLElement, imageSrc: string) {
  container.innerHTML = `
    <div class="static-fallback">
      <img src="${imageSrc}" alt="Preview" />
      <p class="fallback-message">
        Interactive version requires WebGL.
        <a href="https://get.webgl.org/" target="_blank">Learn more</a>
      </p>
    </div>
  `
}

function showNoWebGLMessage(container: HTMLElement) {
  container.innerHTML = `
    <div class="no-webgl">
      <h2>WebGL Not Available</h2>
      <p>This experience requires WebGL, which isn't available in your browser.</p>
      <p>Try:</p>
      <ul>
        <li>Updating your browser</li>
        <li>Enabling hardware acceleration</li>
        <li>Using Chrome, Firefox, or Edge</li>
      </ul>
    </div>
  `
}
```

## Retry Logic para Network/Assets
```typescript
interface RetryOptions {
  maxRetries?: number
  baseDelay?: number      // ms
  maxDelay?: number       // ms
  backoffFactor?: number  // exponential backoff
  shouldRetry?: (error: Error, attempt: number) => boolean
}

async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const {
    maxRetries = 3,
    baseDelay = 1000,
    maxDelay = 10000,
    backoffFactor = 2,
    shouldRetry = () => true
  } = options
  
  let lastError: Error
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error as Error
      
      if (attempt === maxRetries || !shouldRetry(lastError, attempt)) {
        throw lastError
      }
      
      const delay = Math.min(
        baseDelay * Math.pow(backoffFactor, attempt),
        maxDelay
      )
      
      console.warn(`Attempt ${attempt + 1} failed, retrying in ${delay}ms...`)
      await new Promise(r => setTimeout(r, delay))
    }
  }
  
  throw lastError!
}

// Uso
const texture = await withRetry(
  () => textureLoader.loadAsync('/assets/texture.webp'),
  {
    maxRetries: 3,
    shouldRetry: (error) => {
      // No reintentar 404
      return !error.message.includes('404')
    }
  }
)
```

## Error Boundary (React)
```typescript
interface ErrorBoundaryProps {
  fallback: React.ReactNode
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void
  children: React.ReactNode
}

class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  { hasError: boolean; error: Error | null }
> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo)
    this.props.onError?.(error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}

// Uso
<ErrorBoundary 
  fallback={<StaticFallback />}
  onError={(e) => trackError(e)}
>
  <WebGLApp />
</ErrorBoundary>
```

## Error Handler (Vanilla)
```typescript
interface GlobalErrorHandler {
  onError: (error: Error, context?: string) => void
  onUnhandledRejection: (reason: any) => void
}

function setupGlobalErrorHandler(handler: GlobalErrorHandler) {
  window.onerror = (message, source, line, col, error) => {
    handler.onError(
      error || new Error(String(message)),
      `${source}:${line}:${col}`
    )
    return true // Prevent default
  }
  
  window.onunhandledrejection = (event) => {
    handler.onUnhandledRejection(event.reason)
    event.preventDefault()
  }
}

// Uso
setupGlobalErrorHandler({
  onError: (error, context) => {
    console.error(`Error at ${context}:`, error)
    showUserNotification('Something went wrong. Refreshing may help.')
  },
  onUnhandledRejection: (reason) => {
    console.error('Unhandled promise rejection:', reason)
  }
})
```

## User Notification
```typescript
type NotificationType = 'error' | 'warning' | 'info'

function notify(
  message: string, 
  type: NotificationType = 'error',
  duration = 5000
) {
  const toast = document.createElement('div')
  toast.className = `toast toast-${type}`
  toast.textContent = message
  
  // Icono según tipo
  const icons = { error: '⚠️', warning: '⚡', info: 'ℹ️' }
  toast.insertAdjacentHTML('afterbegin', `<span>${icons[type]}</span> `)
  
  document.body.appendChild(toast)
  
  // Animate in
  requestAnimationFrame(() => toast.classList.add('visible'))
  
  // Auto dismiss
  setTimeout(() => {
    toast.classList.remove('visible')
    setTimeout(() => toast.remove(), 300)
  }, duration)
}

// Mensajes user-friendly (no técnicos)
const USER_MESSAGES = {
  contextLost: 'Graphics temporarily unavailable. Reconnecting...',
  assetFailed: 'Some content couldn\'t load. Try refreshing.',
  noWebGL: 'Your browser doesn\'t support 3D graphics.',
  lowMemory: 'Running low on memory. Some effects disabled.',
  networkError: 'Connection issue. Check your internet.'
}
```

## CSS para Notificaciones
```css
.toast {
  position: fixed;
  bottom: 1rem;
  left: 50%;
  transform: translateX(-50%) translateY(100%);
  padding: 0.75rem 1.5rem;
  background: rgba(0, 0, 0, 0.9);
  color: white;
  border-radius: 8px;
  font-size: 14px;
  opacity: 0;
  transition: transform 0.3s, opacity 0.3s;
  z-index: 9999;
}

.toast.visible {
  transform: translateX(-50%) translateY(0);
  opacity: 1;
}

.toast-error { border-left: 3px solid #ff4444; }
.toast-warning { border-left: 3px solid #ffaa00; }
.toast-info { border-left: 3px solid #4488ff; }
```

## Reglas Críticas
- SIEMPRE `e.preventDefault()` en webglcontextlost (permite recovery)
- Nunca exponer stack traces al usuario
- Fallback debe ser visualmente aceptable, no placeholder feo
- Retry solo para errores transitorios (no 404, no auth)
- Context restored requiere re-crear geometrías y texturas

## Testing de Errores
```typescript
// Simular context lost
function testContextLoss(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2')
  const ext = gl?.getExtension('WEBGL_lose_context')
  
  console.log('Simulating context loss...')
  ext?.loseContext()
  
  setTimeout(() => {
    console.log('Restoring context...')
    ext?.restoreContext()
  }, 3000)
}

// Simular error de carga
async function testAssetError() {
  try {
    await loadTexture('/nonexistent.png')
  } catch (e) {
    console.log('Error handled correctly:', e)
  }
}
```

## Anti-patrones
- No escuchar webglcontextlost (app crashea irrecuperable)
- Mostrar "Error: cannot read property X of undefined" al usuario
- Retry infinito (DoS a tu propio servidor)
- Fallback que rompe el layout
- Ignorar errores silenciosamente (debugging imposible)

## DoD
- Context lost: muestra mensaje, intenta recovery
- Context restored: app funciona sin refresh
- Asset falla: fallback visual + mensaje amigable
- No WebGL: mensaje claro con opciones
- Errores JS: no crashean toda la app
- Mobile low-end: modo reducido funciona
