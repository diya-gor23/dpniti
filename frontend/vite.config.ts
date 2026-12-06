import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const sharedLibraries = [
  '/node_modules/react/',
  '/node_modules/react-dom/',
  '/node_modules/react-router/',
  '/node_modules/react-router-dom/',
  '/node_modules/@remix-run/router/',
  '/node_modules/@tanstack/react-query/',
  '/node_modules/zustand/',
  '/node_modules/scheduler/',
];

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalizedId = id.replace(/\\/g, '/');
          if (sharedLibraries.some((library) => normalizedId.includes(library))) return 'vendor';
          if (normalizedId.includes('/features/directory/')) return 'directory';
          if (normalizedId.includes('/features/tools/')) return 'tools';
        },
      },
    },
  },
  server: {
    proxy: {
      '/api': 'http://localhost:5000',
      '/chat': 'http://localhost:5001',
      '/feedback': 'http://localhost:5001',
      '/transcribe': 'http://localhost:5001',
    },
  },
});
