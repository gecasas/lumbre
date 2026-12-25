import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  clearScreen: false,
  server: { port: 1420, strictPort: true, watch: { ignored: ['**/src-tauri/**'] } },
  build: { target: 'es2022', outDir: mode === 'medir' ? 'dist-medir' : 'dist' },
  test: { css: true, include: ['src/**/*.test.ts'], environment: 'node' },
}))
