import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE_PATH || '/',
  build: {
    // Diagnostic maps are temporary and removed before the Pages artifact is assembled.
    sourcemap: process.env.VITE_DIAGNOSTIC_SOURCEMAPS === 'true' ? 'hidden' : false,
    chunkSizeWarningLimit: 650,
  },
});
