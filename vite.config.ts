import { defineConfig } from 'vite';

export default defineConfig({
  resolve: {
    dedupe: ['three']
  },
  optimizeDeps: {
    include: ['three']
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three']
        }
      }
    }
  }
});
