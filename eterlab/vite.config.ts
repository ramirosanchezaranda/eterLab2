import { defineConfig } from 'vite'
import path from 'path'

// Multi-page build: un solo proyecto Vite, múltiples apps en /apps.
// Los HTML monolíticos originales viven en /legacy (accesibles en dev, fuera del build).
const R = (p: string) => path.resolve(__dirname, p);

export default defineConfig({
  root: R('.'),
  publicDir: R('public'),
  resolve: {
    alias: {
      '@shared': R('shared'),
    },
  },
  build: {
    outDir: R('dist'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        home: R('index.html'),
        web3d: R('apps/eter-web3d-editor/index.html'),
        liquid: R('apps/eter-liquid-generator/index.html'),
        draw: R('apps/eter-draw-lab/index.html'),
        tdNodes: R('apps/eter-td-nodes/index.html'),
        typografy: R('apps/eter-typografy/index.html'),
        twoDesign: R('apps/eter-2design/index.html'),
      },
      output: {
        manualChunks: {
          three: ['three'],
        },
      },
    },
    esbuild: {
      drop: ['debugger'],
      pure: ['console.log'],
    },
  },
  server: {
    port: 3000,
    open: '/index.html',
  },
})
