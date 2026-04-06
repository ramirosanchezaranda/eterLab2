# Skill: Export & Recording (PNG/WebM/GIF/Sequence)

## Objetivo
Sistema de exportación profesional:
- PNG de alta resolución (1x, 2x, 4x)
- Video WebM con MediaRecorder
- GIF animado (opcional, pesado)
- Secuencia de frames (PNG sequence)
- Metadata en filename (timestamp, preset, resolución)

## Entradas
- Canvas WebGL (con preserveDrawingBuffer: true)
- Configuración: resolución, duración, fps, formato

## Salidas
- src/shared/export/
  - exportPNG.ts
  - VideoRecorder.ts (clase)
  - exportGIF.ts (opcional)
  - exportSequence.ts
  - filename.ts (naming convention)

## Configuración crítica del Renderer
```typescript
// OBLIGATORIO para export
const renderer = new THREE.WebGLRenderer({
  canvas,
  preserveDrawingBuffer: true,  // SIN ESTO NO FUNCIONA
  alpha: true
})
```

## Export PNG
```typescript
interface PNGOptions {
  scale?: number      // 1, 2, 4 (multiplica resolución)
  filename?: string
  format?: 'png' | 'jpeg' | 'webp'
  quality?: number    // 0-1 para jpeg/webp
}

export function exportPNG(
  canvas: HTMLCanvasElement,
  options: PNGOptions = {}
): void {
  const { scale = 1, filename, format = 'png', quality = 0.92 } = options
  
  let sourceCanvas = canvas
  
  // Si scale > 1, renderizar a resolución mayor
  if (scale > 1) {
    sourceCanvas = createScaledCanvas(canvas, scale)
  }
  
  const mimeType = `image/${format}`
  const dataURL = sourceCanvas.toDataURL(mimeType, quality)
  
  const link = document.createElement('a')
  link.download = filename || generateFilename(format)
  link.href = dataURL
  link.click()
}

function generateFilename(ext: string): string {
  const timestamp = new Date().toISOString().slice(0, 19).replace(/[:.]/g, '-')
  return `eterlab-${timestamp}.${ext}`
}
```

## Video Recording (WebM)
```typescript
interface RecordOptions {
  fps?: number        // 30 o 60
  duration?: number   // segundos (0 = manual stop)
  videoBitsPerSecond?: number
}

export class VideoRecorder {
  private mediaRecorder: MediaRecorder | null = null
  private chunks: Blob[] = []
  private isRecording = false
  
  constructor(
    private canvas: HTMLCanvasElement,
    private options: RecordOptions = {}
  ) {}
  
  start(): void {
    const { fps = 30, videoBitsPerSecond = 5_000_000 } = this.options
    
    const stream = this.canvas.captureStream(fps)
    
    this.mediaRecorder = new MediaRecorder(stream, {
      mimeType: 'video/webm;codecs=vp9',
      videoBitsPerSecond
    })
    
    this.chunks = []
    
    this.mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) this.chunks.push(e.data)
    }
    
    this.mediaRecorder.onstop = () => this.save()
    
    this.mediaRecorder.start()
    this.isRecording = true
    
    // Auto-stop si hay duración
    if (this.options.duration) {
      setTimeout(() => this.stop(), this.options.duration * 1000)
    }
  }
  
  stop(): void {
    if (this.mediaRecorder && this.isRecording) {
      this.mediaRecorder.stop()
      this.isRecording = false
    }
  }
  
  private save(): void {
    const blob = new Blob(this.chunks, { type: 'video/webm' })
    const url = URL.createObjectURL(blob)
    
    const link = document.createElement('a')
    link.download = generateFilename('webm')
    link.href = url
    link.click()
    
    URL.revokeObjectURL(url)
  }
  
  get recording(): boolean {
    return this.isRecording
  }
}
```

## Export Sequence (para post-pro)
```typescript
interface SequenceOptions {
  frames: number
  fps: number
  format?: 'png' | 'jpeg'
  onProgress?: (current: number, total: number) => void
}

export async function exportSequence(
  canvas: HTMLCanvasElement,
  tick: (frame: number) => void,
  options: SequenceOptions
): Promise<void> {
  const { frames, fps, format = 'png', onProgress } = options
  const frameDuration = 1000 / fps
  
  for (let i = 0; i < frames; i++) {
    // Avanzar simulación
    tick(i)
    
    // Esperar render
    await new Promise(r => requestAnimationFrame(r))
    
    // Capturar
    const dataURL = canvas.toDataURL(`image/${format}`)
    
    // Descargar frame
    const link = document.createElement('a')
    link.download = `frame-${String(i).padStart(4, '0')}.${format}`
    link.href = dataURL
    link.click()
    
    onProgress?.(i + 1, frames)
    
    // Pequeña pausa para no saturar
    await new Promise(r => setTimeout(r, 50))
  }
}
```

## UI de Recording
```typescript
// Patrón de botón toggle
let recorder: VideoRecorder | null = null

recordBtn.onclick = () => {
  if (!recorder || !recorder.recording) {
    recorder = new VideoRecorder(canvas, { fps: 30 })
    recorder.start()
    recordBtn.textContent = '⏹ Stop'
    recordBtn.classList.add('recording')
  } else {
    recorder.stop()
    recordBtn.textContent = '⏺ Record'
    recordBtn.classList.remove('recording')
  }
}
```

## Reglas críticas
- `preserveDrawingBuffer: true` es OBLIGATORIO (si no, canvas en blanco)
- MediaRecorder soporta: video/webm, video/webm;codecs=vp9
- No todos los browsers soportan todos los codecs: verificar
- En mobile: limitar resolución y duración
- Limpiar URLs con revokeObjectURL para evitar memory leaks

## Browser Support
```typescript
function canRecord(): boolean {
  return 'MediaRecorder' in window && 
         MediaRecorder.isTypeSupported('video/webm')
}

function getBestCodec(): string {
  if (MediaRecorder.isTypeSupported('video/webm;codecs=vp9')) {
    return 'video/webm;codecs=vp9'
  }
  if (MediaRecorder.isTypeSupported('video/webm;codecs=vp8')) {
    return 'video/webm;codecs=vp8'
  }
  return 'video/webm'
}
```

## Anti-patrones
- Olvidar preserveDrawingBuffer (export da imagen negra/transparente)
- No revocar object URLs (memory leak)
- Grabar a 60fps en mobile (lag/crash)
- No mostrar feedback de grabación al usuario
- Export 4K sin advertir (puede tardar/crashear)

## DoD
- PNG export: imagen idéntica a lo que se ve en pantalla
- PNG 2x: doble resolución, misma calidad
- Video: graba smooth sin drops de frames
- Stop video: descarga WebM reproducible
- Mobile: funciona con limitaciones razonables
- Browser sin soporte: botón deshabilitado con tooltip
