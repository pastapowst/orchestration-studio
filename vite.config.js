import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base must match the repo name so GitHub Pages finds the built files
export default defineConfig({
  base: '/orchestration-studio/',
  plugins: [react()],
})
