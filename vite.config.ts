import path from 'path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import tsconfigPaths from 'vite-tsconfig-paths';
import { pageFiles } from './scripts/page_files';

export default defineConfig({
  plugins: [react(), tailwindcss(), tsconfigPaths(), pageFiles()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  base: '/',
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // This will create a separate 'vendor.js' for these libraries
          vendor: ['react', 'react-dom', 'react-router-dom', 'motion'],
        },
      },
    },
  },
});
