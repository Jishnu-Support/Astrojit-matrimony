import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const mobileDir = path.resolve(__dirname, '..');
const assetsDir = path.join(mobileDir, 'assets');
const emblemPath = path.resolve(mobileDir, '..', 'frontend', 'public', 'astrojit-emblem.png');

fs.mkdirSync(assetsDir, { recursive: true });

if (!fs.existsSync(emblemPath)) {
  throw new Error(`Astrojit emblem not found at ${emblemPath}`);
}

const MAROON = { r: 122, g: 26, b: 34, alpha: 1 }; // #7A1A22
const DARK_MAROON = { r: 90, g: 17, b: 24, alpha: 1 }; // #5A1118

console.log('[Astrojit Mobile] Generating branded app icons & splash assets from astrojit-emblem.png...');

// 1. icon-only.png (1024x1024) — maroon background with centered emblem
const iconEmblem = await sharp(emblemPath)
  .resize(740, 740, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toBuffer();

await sharp({
  create: { width: 1024, height: 1024, channels: 4, background: MAROON },
})
  .composite([{ input: iconEmblem, gravity: 'center' }])
  .png()
  .toFile(path.join(assetsDir, 'icon-only.png'));

// 2. icon-foreground.png (1024x1024) — transparent background with safe-zone centered emblem (66% safe zone)
const fgEmblem = await sharp(emblemPath)
  .resize(620, 620, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toBuffer();

await sharp({
  create: { width: 1024, height: 1024, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
})
  .composite([{ input: fgEmblem, gravity: 'center' }])
  .png()
  .toFile(path.join(assetsDir, 'icon-foreground.png'));

// 3. icon-background.png (1024x1024) — solid maroon
await sharp({
  create: { width: 1024, height: 1024, channels: 4, background: MAROON },
})
  .png()
  .toFile(path.join(assetsDir, 'icon-background.png'));

// 4. splash.png (2732x2732) — maroon with centered emblem and subtle gold border ring
const splashEmblem = await sharp(emblemPath)
  .resize(760, 760, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toBuffer();

const splashTitleSvg = Buffer.from(`
  <svg width="2732" height="2732" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="glow" cx="50%" cy="46%" r="36%">
        <stop offset="0%" stop-color="#D9A94E" stop-opacity="0.22" />
        <stop offset="100%" stop-color="#7A1A22" stop-opacity="0" />
      </radialGradient>
    </defs>
    <rect width="2732" height="2732" fill="url(#glow)" />
    <text x="1366" y="1820" text-anchor="middle" fill="#F6E2B3" font-family="Georgia, serif" font-size="112" font-weight="700" letter-spacing="18">ASTROJIT</text>
    <text x="1366" y="1915" text-anchor="middle" fill="#E8C97E" font-family="sans-serif" font-size="40" font-weight="600" letter-spacing="8">VEDIC ASTROLOGY PLATFORM</text>
  </svg>
`);

await sharp({
  create: { width: 2732, height: 2732, channels: 4, background: MAROON },
})
  .composite([
    { input: splashTitleSvg, top: 0, left: 0 },
    { input: splashEmblem, top: 880, left: 986 },
  ])
  .png()
  .toFile(path.join(assetsDir, 'splash.png'));

await sharp({
  create: { width: 2732, height: 2732, channels: 4, background: DARK_MAROON },
})
  .composite([
    { input: splashTitleSvg, top: 0, left: 0 },
    { input: splashEmblem, top: 880, left: 986 },
  ])
  .png()
  .toFile(path.join(assetsDir, 'splash-dark.png'));

console.log('[Astrojit Mobile] Assets prepared in mobile/assets/');
