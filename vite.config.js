import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  plugins: [tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    rolldownOptions: {
      onLog(level, log, handler) {
        // The app runs wholly in the browser and does not use React Server Components.
        if (level === 'warn' && log.code === 'MODULE_LEVEL_DIRECTIVE' && /["']use client["']/.test(log.message)) return
        handler(level, log)
      }
    }
  },
  oxc: { jsx: { runtime: 'automatic' } }
})
