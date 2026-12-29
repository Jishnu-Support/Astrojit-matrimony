import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const mobileDir = path.resolve(__dirname, '..');
const sourceLogo = path.join(mobileDir, 'assets', 'astrojit-app-logo.jpg');
const resDir = path.join(mobileDir, 'android', 'app', 'src', 'main', 'res');
const storeDir = path.join(mobileDir, 'play-store-assets');

if (!fs.existsSync(sourceLogo)) {
  throw new Error(`New Astrojit logo not found at ${sourceLogo}`);
}

const WHITE = { r: 255, g: 255, b: 255, alpha: 1 };
const TRANSPARENT = { r: 255, g: 255, b: 255, alpha: 0 };

const DENSITIES = [
  { name: 'mipmap-ldpi', legacy: 36, adaptive: 81 },
  { name: 'mipmap-mdpi', legacy: 48, adaptive: 108 },
  { name: 'mipmap-hdpi', legacy: 72, adaptive: 162 },
  { name: 'mipmap-xhdpi', legacy: 96, adaptive: 216 },
  { name: 'mipmap-xxhdpi', legacy: 144, adaptive: 324 },
  { name: 'mipmap-xxxhdpi', legacy: 192, adaptive: 432 },
];

async function makeCircularLogo(size) {
  const r = size / 2;
  const mask = Buffer.from(
    `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg"><circle cx="${r}" cy="${r}" r="${r}" fill="#fff"/></svg>`
  );
  return sharp(sourceLogo)
    .resize(size, size, { fit: 'cover' })
    .composite([{ input: mask, blend: 'dest-in' }])
    .png()
    .toBuffer();
}

for (const d of DENSITIES) {
  const dir = path.join(resDir, d.name);
  fs.mkdirSync(dir, { recursive: true });

  // 1. Legacy square icon (crisp white bg + 92% circular badge)
  const legacyBadgeSize = Math.round(d.legacy * 0.92);
  const legacyBadge = await makeCircularLogo(legacyBadgeSize);
  await sharp({ create: { width: d.legacy, height: d.legacy, channels: 4, background: WHITE } })
    .composite([{ input: legacyBadge, gravity: 'center' }])
    .png()
    .toFile(path.join(dir, 'ic_launcher.png'));

  // 2. Legacy round icon (edge-to-edge circular badge)
  const roundBadge = await makeCircularLogo(d.legacy);
  await sharp(roundBadge)
    .png()
    .toFile(path.join(dir, 'ic_launcher_round.png'));

  // 3. Adaptive background (clean white)
  await sharp({ create: { width: d.adaptive, height: d.adaptive, channels: 4, background: WHITE } })
    .png()
    .toFile(path.join(dir, 'ic_launcher_background.png'));

  // 4. Adaptive foreground (68% safe zone so the full navy/gold ring is never clipped on any Android launcher)
  const fgSize = Math.round(d.adaptive * 0.68);
  const fgBadge = await makeCircularLogo(fgSize);
  await sharp({ create: { width: d.adaptive, height: d.adaptive, channels: 4, background: TRANSPARENT } })
    .composite([{ input: fgBadge, gravity: 'center' }])
    .png()
    .toFile(path.join(dir, 'ic_launcher_foreground.png'));
}

// 5. Update mobile/assets/icon-*.png & Play Store 512x512 icon
const storeBadge = await makeCircularLogo(480);
fs.mkdirSync(storeDir, { recursive: true });
await sharp({ create: { width: 512, height: 512, channels: 4, background: WHITE } })
  .composite([{ input: storeBadge, gravity: 'center' }])
  .png()
  .toFile(path.join(storeDir, 'app-icon-512x512.png'));

const masterBadge = await makeCircularLogo(960);
await sharp({ create: { width: 1024, height: 1024, channels: 4, background: WHITE } })
  .composite([{ input: masterBadge, gravity: 'center' }])
  .png()
  .toFile(path.join(mobileDir, 'assets', 'icon-only.png'));

console.log('[Astrojit Icon] Updated all Android mipmap launcher icons & Play Store 512x512 icon!');
