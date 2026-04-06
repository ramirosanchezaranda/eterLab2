# Skill: Assets Pipeline (Modelos 3D, Texturas, Optimización)

## Objetivo
Pipeline robusto para cargar y optimizar assets 3D:
- Modelos: GLTF/GLB con Draco compression
- Texturas: WebP/KTX2, mipmaps, lazy loading
- Caching y preloading inteligente
- Progress feedback al usuario
- Fallbacks para assets pesados/fallidos

## Entradas
- Assets originales (GLTF, GLB, OBJ, FBX, texturas)
- Configuración de calidad por dispositivo

## Salidas
- src/shared/assets/
  - AssetLoader.ts (clase principal)
  - TextureLoader.ts
  - ModelLoader.ts
  - cache.ts
  - optimize.ts (scripts de build)
- public/assets/ (assets optimizados)

## Estructura de Assets
```
public/
  assets/
    models/
      {name}/
        model.glb          # Draco compressed
        model-low.glb      # LOD para mobile
    textures/
      {name}/
        diffuse.webp       # 1024px web
        diffuse-2k.webp    # 2048px desktop
        normal.webp
    hdri/
      studio.hdr
      studio-low.webp      # Fallback sin HDR
```

## Asset Loader Principal
```typescript
interface LoaderOptions {
  basePath?: string
  quality?: 'low' | 'medium' | 'high'
  onProgress?: (progress: number, item: string) => void
  onError?: (error: Error, item: string) => void
}

interface AssetManifest {
  models: Record<string, ModelAsset>
  textures: Record<string, TextureAsset>
  hdri?: string
}

class AssetLoader {
  private cache = new Map<string, any>()
  private gltfLoader: GLTFLoader
  private textureLoader: THREE.TextureLoader
  private dracoLoader: DRACOLoader
  private rgbeLoader: RGBELoader
  
  constructor(private options: LoaderOptions = {}) {
    this.gltfLoader = new GLTFLoader()
    this.textureLoader = new THREE.TextureLoader()
    
    // Draco decoder (WASM)
    this.dracoLoader = new DRACOLoader()
    this.dracoLoader.setDecoderPath('/draco/')
    this.gltfLoader.setDRACOLoader(this.dracoLoader)
    
    // HDR loader
    this.rgbeLoader = new RGBELoader()
  }
  
  async loadManifest(manifest: AssetManifest): Promise<LoadedAssets> {
    const total = Object.keys(manifest.models).length + 
                  Object.keys(manifest.textures).length +
                  (manifest.hdri ? 1 : 0)
    let loaded = 0
    
    const report = (item: string) => {
      loaded++
      this.options.onProgress?.(loaded / total, item)
    }
    
    const results: LoadedAssets = {
      models: {},
      textures: {},
      hdri: null
    }
    
    // Cargar en paralelo con límite de concurrencia
    const modelPromises = Object.entries(manifest.models).map(
      async ([name, config]) => {
        results.models[name] = await this.loadModel(config)
        report(name)
      }
    )
    
    const texturePromises = Object.entries(manifest.textures).map(
      async ([name, config]) => {
        results.textures[name] = await this.loadTexture(config)
        report(name)
      }
    )
    
    if (manifest.hdri) {
      results.hdri = await this.loadHDRI(manifest.hdri)
      report('hdri')
    }
    
    await Promise.all([...modelPromises, ...texturePromises])
    
    return results
  }
  
  async loadModel(config: ModelAsset): Promise<THREE.Group> {
    const quality = this.options.quality ?? 'medium'
    const path = quality === 'low' && config.lowPath 
      ? config.lowPath 
      : config.path
    
    // Check cache
    if (this.cache.has(path)) {
      return this.cache.get(path).clone()
    }
    
    try {
      const gltf = await this.gltfLoader.loadAsync(path)
      this.cache.set(path, gltf.scene)
      return gltf.scene.clone()
    } catch (error) {
      this.options.onError?.(error as Error, path)
      return new THREE.Group() // Empty fallback
    }
  }
  
  async loadTexture(config: TextureAsset): Promise<THREE.Texture> {
    const quality = this.options.quality ?? 'medium'
    const path = quality === 'high' && config.highPath
      ? config.highPath
      : config.path
    
    if (this.cache.has(path)) {
      return this.cache.get(path)
    }
    
    try {
      const texture = await this.textureLoader.loadAsync(path)
      texture.colorSpace = config.colorSpace ?? THREE.SRGBColorSpace
      texture.flipY = config.flipY ?? true
      
      if (config.repeat) {
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping
        texture.repeat.set(config.repeat[0], config.repeat[1])
      }
      
      this.cache.set(path, texture)
      return texture
    } catch (error) {
      this.options.onError?.(error as Error, path)
      return this.createFallbackTexture()
    }
  }
  
  async loadHDRI(path: string): Promise<THREE.Texture> {
    try {
      const texture = await this.rgbeLoader.loadAsync(path)
      texture.mapping = THREE.EquirectangularReflectionMapping
      return texture
    } catch (error) {
      this.options.onError?.(error as Error, path)
      // Fallback: color sólido como environment
      return this.createFallbackHDRI()
    }
  }
  
  private createFallbackTexture(): THREE.Texture {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 64
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#ff00ff' // Magenta = error visible
    ctx.fillRect(0, 0, 64, 64)
    return new THREE.CanvasTexture(canvas)
  }
  
  private createFallbackHDRI(): THREE.Texture {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 128
    const ctx = canvas.getContext('2d')!
    const gradient = ctx.createLinearGradient(0, 0, 0, 128)
    gradient.addColorStop(0, '#1a1a2e')
    gradient.addColorStop(1, '#16213e')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 256, 128)
    const texture = new THREE.CanvasTexture(canvas)
    texture.mapping = THREE.EquirectangularReflectionMapping
    return texture
  }
  
  dispose(): void {
    for (const [, asset] of this.cache) {
      if (asset.dispose) asset.dispose()
      if (asset.geometry) asset.geometry.dispose()
      if (asset.material) {
        if (Array.isArray(asset.material)) {
          asset.material.forEach((m: THREE.Material) => m.dispose())
        } else {
          asset.material.dispose()
        }
      }
    }
    this.cache.clear()
    this.dracoLoader.dispose()
  }
}
```

## Progress UI
```typescript
function createLoadingUI(container: HTMLElement) {
  const overlay = document.createElement('div')
  overlay.className = 'loading-overlay'
  overlay.innerHTML = `
    <div class="loading-content">
      <div class="loading-bar">
        <div class="loading-fill"></div>
      </div>
      <div class="loading-text">Loading...</div>
    </div>
  `
  container.appendChild(overlay)
  
  const fill = overlay.querySelector('.loading-fill') as HTMLElement
  const text = overlay.querySelector('.loading-text') as HTMLElement
  
  return {
    update(progress: number, item: string) {
      fill.style.width = `${progress * 100}%`
      text.textContent = `Loading ${item}...`
    },
    complete() {
      overlay.classList.add('fade-out')
      setTimeout(() => overlay.remove(), 300)
    },
    error(message: string) {
      text.textContent = message
      fill.style.background = '#ff4444'
    }
  }
}

// Uso
const loader = new AssetLoader({
  quality: isMobile() ? 'low' : 'high',
  onProgress: (p, item) => loadingUI.update(p, item),
  onError: (err, item) => console.error(`Failed: ${item}`, err)
})
```

## Optimización de Assets (Build Scripts)

### Comprimir Modelos con Draco
```bash
# Instalar gltf-pipeline
npm install -g gltf-pipeline

# Comprimir GLB
gltf-pipeline -i model.glb -o model-draco.glb --draco.compressionLevel 10

# Script para batch
for file in *.glb; do
  gltf-pipeline -i "$file" -o "${file%.glb}-draco.glb" --draco.compressionLevel 7
done
```

### Optimizar Texturas
```bash
# WebP conversion
for file in *.png; do
  cwebp -q 85 "$file" -o "${file%.png}.webp"
done

# Resize para mobile
convert input.png -resize 1024x1024 output-1k.png

# KTX2 (GPU compressed) - requiere toktx
toktx --genmipmap --bcmp output.ktx2 input.png
```

### Script de Optimización
```typescript
// scripts/optimize-assets.ts
import { exec } from 'child_process'
import { glob } from 'glob'
import path from 'path'

async function optimizeModels() {
  const models = await glob('assets-raw/models/**/*.glb')
  
  for (const model of models) {
    const output = model.replace('assets-raw', 'public/assets')
                        .replace('.glb', '-draco.glb')
    
    await execAsync(
      `gltf-pipeline -i "${model}" -o "${output}" --draco.compressionLevel 7`
    )
    console.log(`✓ ${path.basename(model)}`)
  }
}

async function optimizeTextures() {
  const textures = await glob('assets-raw/textures/**/*.png')
  
  for (const texture of textures) {
    const output = texture.replace('assets-raw', 'public/assets')
                          .replace('.png', '.webp')
    
    await execAsync(`cwebp -q 85 "${texture}" -o "${output}"`)
    console.log(`✓ ${path.basename(texture)}`)
  }
}
```

## Lazy Loading por Ruta
```typescript
// Solo cargar assets cuando se navega a la app
const APP_ASSETS: Record<string, AssetManifest> = {
  'web3d-editor': {
    models: {
      default: { path: '/assets/models/cube.glb' }
    },
    textures: {
      matcap: { path: '/assets/textures/matcap-gold.webp' }
    },
    hdri: '/assets/hdri/studio.hdr'
  },
  'liquid': {
    models: {},
    textures: {
      noise: { path: '/assets/textures/noise.webp', colorSpace: 'linear' }
    }
  }
}

async function initApp(slug: string) {
  const manifest = APP_ASSETS[slug]
  if (!manifest) return {}
  
  const loader = new AssetLoader({ quality: getQuality() })
  return loader.loadManifest(manifest)
}
```

## Preloading Inteligente
```typescript
// Precargar assets de la próxima app probable
function preloadNextApp(currentSlug: string) {
  const nextApps = getRelatedApps(currentSlug)
  
  // Preload con baja prioridad (requestIdleCallback)
  requestIdleCallback(() => {
    for (const slug of nextApps.slice(0, 2)) {
      const manifest = APP_ASSETS[slug]
      if (manifest) {
        // Solo texturas livianas
        Object.values(manifest.textures).forEach(t => {
          const img = new Image()
          img.src = t.path
        })
      }
    }
  })
}
```

## Reglas Críticas
- Draco decoder WASM debe estar en /public/draco/
- Texturas > 2K solo para desktop con quality='high'
- Siempre tener fallback si asset falla
- Dispose de assets al cambiar de app (memory leaks)
- No cargar HDRI en mobile (usar fallback gradient)

## Tamaños Recomendados
| Asset | Mobile | Desktop |
|-------|--------|---------|
| Modelo GLB | < 500KB | < 2MB |
| Textura | 512-1024px | 1024-2048px |
| HDRI | Fallback gradient | 1K HDR |
| Total por app | < 2MB | < 8MB |

## Anti-patrones
- Cargar assets sin mostrar progreso
- GLB sin Draco compression (10x más pesado)
- Texturas PNG cuando WebP funciona
- No cachear assets ya cargados
- HDRI pesados en mobile (crash)
- Cargar todos los assets al inicio

## DoD
- Modelos cargan con Draco decoder
- Progress bar muestra avance real
- Asset fallido: fallback visible (magenta o placeholder)
- Mobile carga versión low quality
- Cambio de app: dispose correcto
- Tiempo de carga < 3s en 3G para app promedio
