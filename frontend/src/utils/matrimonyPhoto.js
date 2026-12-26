// Unified Matrimony profile photo resolver so Company Dashboard, Browse Cards,
// My Profile, Edit Modal, Shortlists, Contact Modal, and Marriage Bio-Data PDF
// all display the exact same candidate photo consistently.

export function isValidMatrimonyPhotoSrc(val) {
  if (typeof val !== 'string') return false;
  const s = val.trim();
  if (!s) return false;
  return /^(data:image\/|https?:\/\/|\/)/i.test(s);
}

export function isBrideMatrimonyProfile(profile) {
  if (!profile) return false;
  const type = String(profile.profileType || '').toLowerCase();
  const gender = String(profile.gender || '').toLowerCase();
  if (type.includes('bride')) return true;
  if (type.includes('groom')) return false;
  return gender === 'female' || gender === 'bride' || gender === 'f';
}

export function getMatrimonyFallbackAvatar(profile) {
  const isBride = isBrideMatrimonyProfile(profile);
  const rawName = String(profile?.fullName || profile?.name || '').trim();
  const initials = rawName
    ? rawName
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0] || '')
        .join('')
        .toUpperCase()
    : isBride
    ? 'BR'
    : 'GR';

  const bg1 = isBride ? '#be185d' : '#3730a3';
  const bg2 = isBride ? '#f43f5e' : '#4f46e5';
  const accent = isBride ? '#fde68a' : '#c7d2fe';
  const label = isBride ? 'BRIDE' : 'GROOM';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 280">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="100%" stop-color="${bg2}"/>
      </linearGradient>
    </defs>
    <rect width="240" height="280" fill="url(#g)"/>
    <circle cx="120" cy="96" r="42" fill="#ffffff" fill-opacity="0.22"/>
    <path d="M52 232c0-42 30-72 68-72s68 30 68 72" fill="#ffffff" fill-opacity="0.22"/>
    <text x="120" y="109" text-anchor="middle" font-family="Arial,sans-serif" font-size="34" font-weight="800" fill="#ffffff">${initials}</text>
    <text x="120" y="256" text-anchor="middle" font-family="Arial,sans-serif" font-size="13" font-weight="700" letter-spacing="2" fill="${accent}">${label}</text>
  </svg>`;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export function getMatrimonyPhoto(profile) {
  if (!profile) return getMatrimonyFallbackAvatar(null);
  const candidates = [
    profile.primaryPhotoUrl,
    profile.photoUrl,
    profile.primaryPhoto,
    ...(Array.isArray(profile.photoGallery) ? profile.photoGallery : []),
  ];
  const valid = candidates.find(isValidMatrimonyPhotoSrc);
  return valid ? valid.trim() : getMatrimonyFallbackAvatar(profile);
}

export function handleMatrimonyPhotoError(profile) {
  return (e) => {
    e.currentTarget.onerror = null;
    e.currentTarget.src = getMatrimonyFallbackAvatar(profile);
  };
}
