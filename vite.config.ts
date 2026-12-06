import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/',
  plugins: [react()],
  optimizeDeps: {
    exclude: ['@dimforge/rapier3d-compat'],
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'zustand', 'lucide-react'],
          'three-core': ['three'],
          'r3f-ecosystem': ['@react-three/fiber', '@react-three/drei', '@react-three/postprocessing', 'postprocessing'],
          'rapier-physics': ['@react-three/rapier'],
          'audio-engine': ['howler'],
        },
      },
    },
  },
});
