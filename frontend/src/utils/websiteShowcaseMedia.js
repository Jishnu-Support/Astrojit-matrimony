/**
 * Shared helpers for Website Showcase media (Profile Photos, Video & Audio Feedback):
 * - Client-side canvas image compression (keeps photos crisp & DB-safe on Render deploys)
 * - YouTube / YouTube Shorts / Vimeo / Google Drive embed resolver
 * - Local dev / production API media URL resolver
 */

export function resolveShowcaseMediaUrl(url) {
  const s = String(url || '').trim();
  if (!s) return '';
  if (s.startsWith('data:') || s.startsWith('http://') || s.startsWith('https://')) return s;
  if (s.startsWith('/api/')) {
    if (
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
      window.location.port !== '5000'
    ) {
      return `http://${window.location.hostname}:5000${s}`;
    }
    return s;
  }
  return s;
}

/**
 * Detect embeddable video URLs (YouTube watch, youtu.be, YouTube Shorts, Vimeo, Google Drive preview).
 * Returns { kind: 'iframe', embedUrl } or { kind: 'video', src }.
 */
export function resolveVideoSource(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return null;

  // YouTube standard, short, embed, or shorts
  const ytMatch = s.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  if (ytMatch) {
    return {
      kind: 'iframe',
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0`,
      thumbnailUrl: `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`,
    };
  }

  // Vimeo
  const vimeoMatch = s.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch) {
    return {
      kind: 'iframe',
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
    };
  }

  // Google Drive file share link -> preview iframe
  const driveMatch = s.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/);
  if (driveMatch) {
    return {
      kind: 'iframe',
      embedUrl: `https://drive.google.com/file/d/${driveMatch[1]}/preview`,
    };
  }

  return {
    kind: 'video',
    src: resolveShowcaseMediaUrl(s),
  };
}

/**
 * Compress an uploaded image file cleanly via canvas so it is lightweight (~25-70KB)
 * and persists safely inside PostgreSQL / JSON DB across deployments.
 */
export function compressImageToDataUrl(file, maxSize = 520, quality = 0.84) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('No image file selected'));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const ratio = Math.min(1, maxSize / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        try {
          const webp = canvas.toDataURL('image/webp', quality);
          if (webp && webp.startsWith('data:image/webp')) return resolve(webp);
        } catch {}
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}
