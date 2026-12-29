import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Fixes a Temporal Dead Zone (TDZ) bug in shared NumerologyView.jsx where
 * `activeSubAllowed` references `subTab` two lines before `useState('correction')` declares it.
 * Handled strictly in mobile/ build pipeline so frontend/ remains 100% untouched.
 */
function fixNumerologyTdzPlugin() {
  return {
    name: 'fix-numerology-tdz',
    transform(code, id) {
      if (id.replace(/\\/g, '/').endsWith('NumerologyView.jsx')) {
        const patched = code.replace(
          /const activeSubAllowed\s*=\s*!hasSubFeatureAccess\s*\|\|\s*hasSubFeatureAccess\(`numerology\.\$\{subTab\}`\);\s*\r?\n\s*const \[subTab,\s*setSubTab\]\s*=\s*useState\('correction'\);/,
          "const [subTab, setSubTab] = useState('correction');\n  const activeSubAllowed = !hasSubFeatureAccess || hasSubFeatureAccess(`numerology.${subTab}`);"
        );
        if (patched !== code) {
          return { code: patched, map: null };
        }
      }
      return null;
    },
  };
}

export default defineConfig({
  root: path.resolve(__dirname, 'app'),
  publicDir: path.resolve(__dirname, '../frontend/public'),
  plugins: [fixNumerologyTdzPlugin(), react(), tailwindcss()],
  resolve: {
    alias: {
      '@shared': path.resolve(__dirname, '../frontend/src'),
      '@mobile': path.resolve(__dirname, 'app/src'),
    },
    dedupe: ['react', 'react-dom'],
  },
  build: {
    outDir: path.resolve(__dirname, 'www'),
    emptyOutDir: true,
    // Let Rolldown compute cycle-free chunks automatically (prevents TDZ "Cannot access 'y' before initialization")
  },
  server: {
    port: 3009,
    fs: {
      allow: [path.resolve(__dirname, '..')],
    },
  },
});
