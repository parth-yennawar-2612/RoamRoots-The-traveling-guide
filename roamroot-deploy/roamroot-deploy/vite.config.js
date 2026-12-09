import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { createMailApiMiddleware } from './server/smtpMailer.mjs';

function roamrootMailApiPlugin() {
  const middleware = createMailApiMiddleware(process.cwd());
  return {
    name: 'roamroot-mail-api',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), roamrootMailApiPlugin()],
  server: {
    host: '::',
    port: 5173,
    strictPort: true,
  },
});
