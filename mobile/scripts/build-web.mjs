import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { build as esbuild } from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const mobileDir = path.resolve(__dirname, '..');
const wwwDir = path.join(mobileDir, 'www');

function loadEnvFile(filePath) {
  const vars = {};
  if (!fs.existsSync(filePath)) return vars;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
    vars[key] = val;
  }
  return vars;
}

const envVars = {
  ...loadEnvFile(path.join(mobileDir, '.env')),
  ...loadEnvFile(path.join(mobileDir, '.env.local')),
};

const apiBase = process.env.VITE_API_BASE || envVars.VITE_API_BASE || 'https://api.astrojit.co.in/api';

console.log(`[Astrojit Mobile] Building dedicated AstroSage-style native UI into mobile/www...`);
console.log(`[Astrojit Mobile] Target Backend API: ${apiBase}`);

// 1. Build dedicated mobile app (mobile/app -> mobile/www) without touching ../frontend/
execSync(`npx vite build`, {
  cwd: mobileDir,
  stdio: 'inherit',
  env: {
    ...process.env,
    VITE_API_BASE: apiBase,
  },
});

// 2. Bundle mobile native bridge into mobile/www/mobile-bridge.js
console.log(`[Astrojit Mobile] Bundling native Capacitor bridge...`);
await esbuild({
  entryPoints: [path.join(mobileDir, 'src', 'mobileBridge.js')],
  bundle: true,
  format: 'esm',
  minify: true,
  target: ['es2020'],
  outfile: path.join(wwwDir, 'mobile-bridge.js'),
  define: {
    __ASTROJIT_API_BASE__: JSON.stringify(apiBase),
  },
});

// 3. Copy mobile-native.css into mobile/www/
fs.copyFileSync(
  path.join(mobileDir, 'src', 'mobile-native.css'),
  path.join(wwwDir, 'mobile-native.css')
);

// 4. Inject native bridge & CSS into mobile/www/index.html
const indexPath = path.join(wwwDir, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');

const mobileInject = [
  '    <link rel="stylesheet" href="/mobile-native.css" />',
  '    <script type="module" src="/mobile-bridge.js"></script>',
  '  </head>',
].join('\n');

if (!html.includes('mobile-bridge.js')) {
  html = html.replace('</head>', mobileInject);
}

fs.writeFileSync(indexPath, html, 'utf8');
console.log(`[Astrojit Mobile] Native mobile app bundle ready in ${wwwDir}`);
