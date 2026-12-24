import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `vite build --mode demo` genera un único .html que se abre con doble clic.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), tailwindcss(), ...(mode === 'demo' ? [viteSingleFile()] : [])],
  build: {
    outDir: mode === 'demo' ? 'demo' : 'dist',
    ...(mode !== 'demo' && {
      rollupOptions: {
        output: {
          // Separa las librerías grandes en chunks estables para que el navegador las cachee entre deploys.
          manualChunks(id) {
            if (!id.includes('node_modules')) return
            if (id.includes('@supabase')) return 'vendor-supabase'
            if (id.includes('three')) return 'vendor-three'
            if (id.includes('react-dom') || id.includes('react-router') || /[/\\]react[/\\]/.test(id)) return 'vendor-react'
          },
        },
      },
    }),
  },
}))
