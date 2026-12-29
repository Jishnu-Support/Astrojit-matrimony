import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const mobileRoot = path.resolve(__dirname, '..');
const publicDir = path.resolve(mobileRoot, '../frontend/public');
const outDir = path.resolve(mobileRoot, 'play-store-assets');

fs.mkdirSync(outDir, { recursive: true });

const emblemPath = path.join(publicDir, 'astrojit-emblem.png');

// Helper: cleanly resize emblem and clip out the tiny stray corner artifact in source PNG
async function getCleanEmblem(size) {
  const r = Math.floor(size / 2) - 2;
  const circleMask = Buffer.from(
    `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="#fff"/></svg>`
  );
  return sharp(emblemPath)
    .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .composite([{ input: circleMask, blend: 'dest-in' }])
    .png()
    .toBuffer();
}

// 1. 512x512 Google Play High-Res App Icon (32-bit PNG, exact 512x512)
async function buildAppIcon() {
  const bgSvg = Buffer.from(`
    <svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="maroonGlow" cx="50%" cy="42%" r="65%">
          <stop offset="0%" stop-color="#9A242E"/>
          <stop offset="55%" stop-color="#7A1A22"/>
          <stop offset="100%" stop-color="#4A0D12"/>
        </radialGradient>
        <linearGradient id="goldRing" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#F6E2B3"/>
          <stop offset="50%" stop-color="#D9A94E"/>
          <stop offset="100%" stop-color="#B07D2B"/>
        </linearGradient>
      </defs>
      <rect width="512" height="512" fill="url(#maroonGlow)"/>
      <circle cx="256" cy="256" r="228" fill="none" stroke="url(#goldRing)" stroke-width="5" opacity="0.55"/>
      <circle cx="256" cy="256" r="214" fill="none" stroke="url(#goldRing)" stroke-width="1.5" stroke-dasharray="6 6" opacity="0.45"/>
    </svg>
  `);

  const emblemBuf = await getCleanEmblem(384);

  const outPath = path.join(outDir, 'app-icon-512x512.png');
  await sharp(bgSvg)
    .composite([{ input: emblemBuf, gravity: 'center' }])
    .png()
    .toFile(outPath);

  console.log(`[Astrojit Store Assets] Generated ${outPath}`);
}

// 2. 1024x500 Google Play Feature Graphic Banner
async function buildFeatureGraphic() {
  const bannerSvg = Buffer.from(`
    <svg width="1024" height="500" viewBox="0 0 1024 500" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#5A1016"/>
          <stop offset="48%" stop-color="#7A1A22"/>
          <stop offset="100%" stop-color="#3E090E"/>
        </linearGradient>
        <radialGradient id="sunHalo" cx="22%" cy="50%" r="36%">
          <stop offset="0%" stop-color="#F6D082" stop-opacity="0.34"/>
          <stop offset="60%" stop-color="#D9A94E" stop-opacity="0.10"/>
          <stop offset="100%" stop-color="#7A1A22" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="goldText" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#FFF2CC"/>
          <stop offset="50%" stop-color="#E8BE67"/>
          <stop offset="100%" stop-color="#F7DFA4"/>
        </linearGradient>
      </defs>

      <!-- Base Maroon & Golden Halo -->
      <rect width="1024" height="500" fill="url(#bgGrad)"/>
      <rect width="1024" height="500" fill="url(#sunHalo)"/>

      <!-- Decorative Sacred Frame -->
      <rect x="20" y="20" width="984" height="460" rx="28" fill="none" stroke="#D9A94E" stroke-width="2" opacity="0.45"/>
      <rect x="30" y="30" width="964" height="440" rx="22" fill="none" stroke="#F6E2B3" stroke-width="1" stroke-dasharray="6 8" opacity="0.25"/>

      <!-- Subtle Zodiac Mandala Rings Behind Emblem -->
      <circle cx="220" cy="250" r="158" fill="none" stroke="#D9A94E" stroke-width="1.5" opacity="0.35"/>
      <circle cx="220" cy="250" r="176" fill="none" stroke="#F6E2B3" stroke-width="1" stroke-dasharray="4 6" opacity="0.25"/>

      <!-- Right Side Brand Typography -->
      <text x="415" y="138" font-family="Georgia, 'Times New Roman', serif" font-size="14.5" font-weight="bold" letter-spacing="3.2" fill="#E8BE67">
        THIRUKANITHA VEDIC ASTROLOGY PLATFORM
      </text>

      <text x="412" y="218" font-family="Georgia, 'Times New Roman', serif" font-size="82" font-weight="bold" letter-spacing="8" fill="url(#goldText)">
        ASTROJIT
      </text>

      <text x="415" y="264" font-family="'Segoe UI', Arial, sans-serif" font-size="23" font-weight="600" fill="#FDF3DC" opacity="0.95">
        Ancient Vedic Wisdom, Engineered for Precision
      </text>

      <!-- Divider -->
      <line x1="415" y1="292" x2="925" y2="292" stroke="#D9A94E" stroke-width="1.5" opacity="0.45"/>

      <!-- Feature Pills Row 1 -->
      <rect x="415" y="316" width="178" height="40" rx="20" fill="#FFFFFF" fill-opacity="0.12" stroke="#E8BE67" stroke-opacity="0.5"/>
      <text x="504" y="341" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="14" font-weight="700" fill="#FFF3D4">Daily Panchangam</text>

      <rect x="605" y="316" width="182" height="40" rx="20" fill="#FFFFFF" fill-opacity="0.12" stroke="#E8BE67" stroke-opacity="0.5"/>
      <text x="696" y="341" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="14" font-weight="700" fill="#FFF3D4">D1-D60 Horoscope</text>

      <rect x="799" y="316" width="154" height="40" rx="20" fill="#FFFFFF" fill-opacity="0.12" stroke="#E8BE67" stroke-opacity="0.5"/>
      <text x="876" y="341" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="14" font-weight="700" fill="#FFF3D4">10 Poruthams</text>

      <!-- Feature Pills Row 2 -->
      <rect x="415" y="368" width="194" height="40" rx="20" fill="#FFFFFF" fill-opacity="0.12" stroke="#E8BE67" stroke-opacity="0.5"/>
      <text x="512" y="393" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="14" font-weight="700" fill="#FFF3D4">A4 &amp; Booklet PDF</text>

      <rect x="621" y="368" width="186" height="40" rx="20" fill="#FFFFFF" fill-opacity="0.12" stroke="#E8BE67" stroke-opacity="0.5"/>
      <text x="714" y="393" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="14" font-weight="700" fill="#FFF3D4">Live Consultations</text>

      <rect x="819" y="368" width="134" height="40" rx="20" fill="#D9A94E"/>
      <text x="886" y="393" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="14" font-weight="800" fill="#4A0D12">6 Languages</text>

      <!-- Footer Domain -->
      <text x="415" y="446" font-family="'Segoe UI', Arial, sans-serif" font-size="14" font-weight="600" letter-spacing="1" fill="#E8BE67" opacity="0.85">
        astrojit.co.in  •  English  |  Tamil  |  Kannada  |  Hindi  |  Telugu  |  Bengali
      </text>
    </svg>
  `);

  const emblemBuf = await getCleanEmblem(276);

  const outPath = path.join(outDir, 'feature-graphic-1024x500.png');
  await sharp(bannerSvg)
    .composite([{ input: emblemBuf, left: 82, top: 112 }])
    .png()
    .toFile(outPath);

  console.log(`[Astrojit Store Assets] Generated ${outPath}`);
}

await buildAppIcon();
await buildFeatureGraphic();
