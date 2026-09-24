# ETER Web 3D Editor

Editor 3D estilo Spline con sistema de calidad configurable.

## Instalación

```bash
npm install
npm run dev
```

## Sistema de Calidad

La app **inicia en calidad HIGH**. Con `Ctrl+1` se baja a LOW para iterar rápido.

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

Solo en desarrollo (`npm run dev`), en la consola del navegador:

```javascript
__ETER_DEBUG__.getQualityInfo()   // Configuración de calidad actual
__ETER_DEBUG__.quality            // Estado de calidad
__ETER_DEBUG__.renderer           // WebGLRenderer
__ETER_DEBUG__.composer           // EffectComposer
__ETER_DEBUG__.scene / .camera / .orbit / .transform
```

En el build de producción no se expone nada en `window`.

## Estructura del Proyecto

```
eterlab/
├── apps/
│   └── eter-web3d-editor/
│       └── src/
│           ├── core/           # Render, escena, materiales, calidad, geometría
│           │   ├── quality.ts          # Sistema de calidad centralizado
│           │   ├── render-quality.ts   # Aplica la calidad al renderer y al post
│           │   └── fx.ts               # Post-procesamiento
│           ├── tools/          # Interacción en el canvas: selección, placement, ribbon, teclado
│           ├── panels/         # Paneles del sidebar: agregar objetos, materiales, escena, presets
│           ├── io/             # Importar (GLB, imágenes, normal maps) y exportar (PNG, GLB, video)
│           ├── ui/             # Sliders y listas que se regeneran desde el estado
│           ├── editor.ts       # Tipo Editor compartido por tools/panels/io
│           └── main.ts         # Arranque: crea el núcleo y conecta todo
├── shared/                     # Código común a todas las apps (import desde @shared/...)
├── legacy/                     # HTML monolíticos originales (solo referencia)
├── index.html                      # Hub de apps
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Tips de Rendimiento

1. **Bajá a LOW** (`Ctrl+1`) para iterar rápido
2. **Sube a HIGH/ULTRA** solo para renders finales
3. **Evita Chromatic Aberration** - siempre arruina bordes
4. **Bloom muy sutil** (< 0.3) para no afectar siluetas
5. **Pixel Ratio 2.0x** es suficiente para la mayoría de pantallas

## Licencia

MIT
