import { resolve } from 'node:path';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const port = Number(process.env.VITE_CLIENT_PORT || env.VITE_CLIENT_PORT || 5173);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('VITE_CLIENT_PORT inválida.');
  return {
    server: { host: '127.0.0.1', port, strictPort: true },
    preview: { host: '127.0.0.1', port, strictPort: true },
    build: {
      rollupOptions: {
        input: {
          main: resolve(import.meta.dirname, 'index.html'),
          play: resolve(import.meta.dirname, 'play.html'),
        },
      },
    },
  };
});
