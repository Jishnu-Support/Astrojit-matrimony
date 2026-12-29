import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const APP_BUILD_ID = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

function emitBuildVersionPlugin() {
  return {
    name: 'astrojit-emit-version-json',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({
          buildId: APP_BUILD_ID,
          builtAt: new Date().toISOString(),
        }),
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [react(), tailwindcss(), emitBuildVersionPlugin()],
  define: {
    __APP_BUILD_ID__: JSON.stringify(command === 'build' ? APP_BUILD_ID : 'dev'),
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react-dom') || id.includes('/react/') || id.includes('\\react\\')) return 'vendor-react';
            if (id.includes('lucide-react')) return 'vendor-icons';
            if (id.includes('framer-motion') || id.includes('motion-dom') || id.includes('motion-utils')) return 'vendor-motion';
            if (id.includes('gsap') || id.includes('lenis')) return 'vendor-scroll';
            if (id.includes('/three/') || id.includes('\\three\\')) return 'vendor-three';
            if (id.includes('astronomy-engine')) return 'vendor-astro';
            if (id.includes('jspdf') || id.includes('html2canvas') || id.includes('pdfjs')) return 'vendor-pdf';
            return 'vendor-misc';
          }
          if (id.includes('geoCoordinates') || id.includes('geoCoreSeed') || id.includes('geoData')) return 'geo-data';
          if (id.includes('thirukanithaEngine')) return 'astro-engine';
        },
      },
    },
  },
  server: {
    port: 3005,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
}));
