# ETER Web 3D Editor

Editor 3D estilo Spline con sistema de calidad configurable.

## Instalación

```bash
npm install
npm run dev
```

## Sistema de Calidad

La app **inicia en calidad LOW** para carga rápida. El usuario puede subir la calidad según necesite.

### Presets de Calidad

| Preset | Pixel Ratio | Sphere Segments | Metaball Resolution | Uso |
|--------|-------------|-----------------|---------------------|-----|
| **LOW** | 1.0x | 16 | 40 | Carga rápida, desarrollo |
| **MEDIUM** | 1.5x | 32 | 80 | Balance rendimiento/calidad |
| **HIGH** | 2.0x | 64 | 120 | Alta calidad |
| **ULTRA** | 4.0x | 128 | 180 | Máxima calidad (lento) |

### Atajos de Teclado

- `Ctrl+1` - Calidad LOW
- `Ctrl+2` - Calidad MEDIUM
- `Ctrl+3` - Calidad HIGH
- `Ctrl+4` - Calidad ULTRA

### Aspectos de Calidad

#### 1. FORMA (Geometry)

Controla la resolución de la malla (tessellation):

- **Sphere/Plane Segments**: Mayor = curvas más suaves, menos faceting
- **Metaball Resolution**: Mayor = isosuperficie más suave, menos artifacts de triangulación
- **Metaball Isolation**: Controla suavidad de la superficie

> ⚠️ Los cambios de geometría afectan solo a **nuevos objetos**. Los objetos existentes mantienen su resolución.

#### 2. BORDES (Render)

Controla el anti-aliasing y post-procesamiento:

- **Pixel Ratio**: Mayor = bordes más nítidos (menos aliasing de silueta)
- **FXAA**: Anti-aliasing de post-proceso
- **Bloom**: Suavizado de brillos (mantener muy sutil para bordes limpios)
- **Chromatic Aberration**: ⚠️ **ARRUINA BORDES** - desactivado por defecto

### Consola de Debug

En la consola del navegador:

```javascript
// Ver configuración actual
getQualityInfo()

// Acceso directo a objetos
window.quality      // Estado de calidad
window.renderer     // WebGLRenderer
window.composer     // EffectComposer
```

## Estructura del Proyecto

```
eterlab/
├── apps/
│   └── eter-web3d-editor/
│       └── src/
│           ├── core/
│           │   ├── quality.ts      # Sistema de calidad centralizado
│           │   ├── metaballs.ts    # Usa quality.metaballResolution
│           │   ├── primitives.ts   # Usa quality.sphereSegments
│           │   └── fx.ts           # Post-procesamiento
│           ├── ui/
│           │   └── render.ts       # UI de calidad
│           └── main.ts             # Entry point
├── index.html                      # Hub de apps
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Tips de Rendimiento

1. **Empieza en LOW** para iterar rápido
2. **Sube a HIGH/ULTRA** solo para renders finales
3. **Evita Chromatic Aberration** - siempre arruina bordes
4. **Bloom muy sutil** (< 0.3) para no afectar siluetas
5. **Pixel Ratio 2.0x** es suficiente para la mayoría de pantallas

## Licencia

MIT
