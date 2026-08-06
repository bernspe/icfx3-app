/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'node:path'

export default defineConfig({
  plugins: [tailwindcss(), vue()],
  resolve: {
    alias: {
      '@icfx3': resolve(__dirname, '../icfx3/src'),
      '@data':  resolve(__dirname, '../qbuilder3/data'),
    },
  },
  test: {
    environment: 'node',
  },
  server: {
    proxy: {
      // Forward /php/ to local PHP server (prod: same-origin, no proxy needed)
      '/php': 'http://localhost:8080/public',
    },
  },
})
