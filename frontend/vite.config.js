import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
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
          if (id.includes('geoCoordinates') || id.includes('geoData')) return 'geo-data';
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
});
