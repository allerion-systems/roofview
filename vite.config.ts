import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 5173);
const apiPort = Number(process.env.API_PORT || 4178);

export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.join(root, 'src') },
    dedupe: ['react', 'react-dom'],
  },
  root,
  build: {
    outDir: path.join(root, 'dist/public'),
    emptyOutDir: true,
  },
  server: {
    port,
    strictPort: false,
    host: '0.0.0.0',
    allowedHosts: true,
    proxy: { '/api': process.env.API_SERVER_ORIGIN || `http://localhost:${apiPort}` },
  },
  preview: { port, host: '0.0.0.0', allowedHosts: true },
});
