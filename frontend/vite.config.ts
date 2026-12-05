import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const frontendRoot = fileURLToPath(new URL('.', import.meta.url));
const projectRoot = resolve(frontendRoot, '..');

function serveExistingAssets(): Plugin {
  const facultySource = readFileSync(resolve(frontendRoot, 'faculty-data.js'), 'utf8');
  const start = facultySource.indexOf('[');
  const end = facultySource.lastIndexOf(']') + 1;
  const facultyJson = JSON.stringify(JSON.parse(facultySource.slice(start, end)));

  return {
    name: 'dpniti-public-assets',
    configureServer(server) {
      const appRoutes = new Set([
        '/about-us.html',
        '/contact-us.html',
        '/dashboard.html',
        '/extract-pdf-page.html',
        '/faculty-detail.html',
        '/faculty.html',
        '/profile.html',
        '/students.html',
        '/timetable-viewer.html',
        '/login',
        '/login/index.html',
      ]);
      server.middlewares.use((request, _response, next) => {
        const [pathname, query] = (request.url || '').split('?');
        if (appRoutes.has(pathname)) request.url = `/index.html${query ? `?${query}` : ''}`;
        next();
      });
      server.middlewares.use('/faculty-data.json', (_request, response) => {
        response.setHeader('Content-Type', 'application/json; charset=utf-8');
        response.end(facultyJson);
      });
    },
    closeBundle() {
      const output = resolve(frontendRoot, 'dist');
      mkdirSync(output, { recursive: true });
      writeFileSync(resolve(output, 'faculty-data.json'), facultyJson);
      for (const directory of ['images', 'documents']) {
        const source = resolve(frontendRoot, directory);
        if (existsSync(source)) cpSync(source, resolve(output, directory), { recursive: true });
      }
    },
  };
}

export default defineConfig({
  root: frontendRoot,
  plugins: [react(), tailwindcss(), serveExistingAssets()],
  build: {
    outDir: resolve(frontendRoot, 'dist'),
    emptyOutDir: true,
    sourcemap: false,
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
  },
});
