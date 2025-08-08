import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    include: [
      'three',
      'three/examples/jsm/controls/OrbitControls',
      'three-ik',
    ],
    force: true, // ensure deps are re-optimized to avoid Outdated Optimize Dep 504
  },
})
