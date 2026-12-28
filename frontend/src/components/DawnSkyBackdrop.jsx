import React, { useEffect, useRef } from 'react';
import { useTheme } from '../context/ThemeContext';
import { isConstrainedMobileBrowser } from '../utils/mobilePerf';

const ZODIAC_AVATARS = [
  { id: 1, src: '/images/zodiac-avatars/z01.png', x: 5,  y: 8,  w: 155, speedX: 0.22, speedY: 0.34, ampX: 22, ampY: 16, rot: 4,  phase: 0.0 },
  { id: 2, src: '/images/zodiac-avatars/z02.png', x: 24, y: 18, w: 135, speedX: 0.19, speedY: 0.28, ampX: 18, ampY: 20, rot: 5,  phase: 0.8 },
  { id: 3, src: '/images/zodiac-avatars/z03.png', x: 40, y: 6,  w: 135, speedX: 0.25, speedY: 0.31, ampX: 20, ampY: 15, rot: 4,  phase: 1.5 },
  { id: 4, src: '/images/zodiac-avatars/z04.png', x: 58, y: 5,  w: 150, speedX: 0.21, speedY: 0.29, ampX: 24, ampY: 18, rot: 5,  phase: 2.3 },
  { id: 5, src: '/images/zodiac-avatars/z05.png', x: 78, y: 16, w: 155, speedX: 0.18, speedY: 0.33, ampX: 20, ampY: 22, rot: 4,  phase: 3.1 },
  { id: 6, src: '/images/zodiac-avatars/z06.png', x: 6,  y: 38, w: 145, speedX: 0.24, speedY: 0.26, ampX: 22, ampY: 18, rot: 5,  phase: 3.9 },
  { id: 7, src: '/images/zodiac-avatars/z07.png', x: 31, y: 44, w: 150, speedX: 0.20, speedY: 0.32, ampX: 26, ampY: 16, rot: 4,  phase: 4.6 },
  { id: 8, src: '/images/zodiac-avatars/z08.png', x: 56, y: 36, w: 170, speedX: 0.17, speedY: 0.27, ampX: 22, ampY: 20, rot: 3,  phase: 5.2 },
  { id: 9, src: '/images/zodiac-avatars/z09.png', x: 8,  y: 68, w: 155, speedX: 0.23, speedY: 0.30, ampX: 20, ampY: 18, rot: 5,  phase: 1.1 },
  { id: 10, src: '/images/zodiac-avatars/z10.png', x: 33, y: 72, w: 150, speedX: 0.21, speedY: 0.25, ampX: 24, ampY: 16, rot: 4, phase: 2.0 },
  { id: 11, src: '/images/zodiac-avatars/z11.png', x: 58, y: 66, w: 125, speedX: 0.26, speedY: 0.31, ampX: 18, ampY: 22, rot: 4, phase: 2.9 },
  { id: 12, src: '/images/zodiac-avatars/z12.png', x: 76, y: 64, w: 165, speedX: 0.19, speedY: 0.29, ampX: 22, ampY: 18, rot: 4, phase: 4.2 },
];

/**
 * Light-theme-only Golden Dawn Sky (Brahma Muhurtham) Backdrop for the Astrojit website / login page.
 * Layers: warm cream-to-pale-saffron gradient, soft sunrise rays, 12 independently moving
 * antique-gold zodiac constellation avatars, and slow-drifting golden dust motes.
 * Renders nothing in Dark theme. Respects prefers-reduced-motion.
 */
export default function DawnSkyBackdrop() {
  const { isDark } = useTheme();
  const isMobileLite = isConstrainedMobileBrowser();
  const canvasRef = useRef(null);
  const avatarRefs = useRef([]);

  useEffect(() => {
    if (isDark || isMobileLite) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;
    let motes = [];
    let frameId;

    const MOTE_COLORS = ['217,119,6', '245,158,11', '180,83,9', '251,191,36'];

    const build = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const density = Math.min(1, (width * height) / (1440 * 900));
      const count = Math.round(65 * density + 25);
      motes = Array.from({ length: count }, () => {
        const depth = Math.random();
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r: Math.random() * 1.4 + 0.6,
          depth,
          vx: (Math.random() - 0.3) * 0.14,
          vy: -(Math.random() * 0.18 + 0.06),
          base: Math.random() * 0.28 + 0.14,
          phase: Math.random() * Math.PI * 2,
          color: MOTE_COLORS[Math.floor(Math.random() * MOTE_COLORS.length)],
        };
      });
    };

    build();

    const pointer = { tx: 0, ty: 0, x: 0, y: 0 };
    const onMove = (e) => {
      pointer.tx = (e.clientX / width - 0.5) * 2;
      pointer.ty = (e.clientY / height - 0.5) * 2;
    };

    const draw = (now) => {
      ctx.clearRect(0, 0, width, height);
      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;
      const t = now * 0.001;

      // Animate all 12 zodiac constellation avatars independently
      if (!reduceMotion) {
        ZODIAC_AVATARS.forEach((av, idx) => {
          const el = avatarRefs.current[idx];
          if (!el) return;
          const dx = Math.sin(t * av.speedX + av.phase) * av.ampX - pointer.x * (6 + (idx % 3) * 4);
          const dy = Math.cos(t * av.speedY + av.phase * 1.3) * av.ampY - pointer.y * (4 + (idx % 3) * 3);
          const rot = Math.sin(t * 0.22 + av.phase) * av.rot;
          const scale = 1 + Math.sin(t * 0.45 + av.phase) * 0.045;
          el.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
        });
      }

      for (const m of motes) {
        if (!reduceMotion) {
          m.x += m.vx;
          m.y += m.vy;
          if (m.y < -10) {
            m.y = height + 10;
            m.x = Math.random() * width;
          }
          if (m.x < -10) m.x = width + 10;
          if (m.x > width + 10) m.x = -10;
        }

        const pulse = reduceMotion ? 1 : 0.65 + 0.35 * Math.sin(t * 0.9 + m.phase);
        const alpha = m.base * pulse;
        const px = m.x - pointer.x * (3 + m.depth * 8);
        const py = m.y - pointer.y * (2 + m.depth * 6);

        ctx.fillStyle = `rgba(${m.color},${alpha * 0.25})`;
        ctx.beginPath();
        ctx.arc(px, py, m.r * 2.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(${m.color},${alpha})`;
        ctx.beginPath();
        ctx.arc(px, py, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reduceMotion) frameId = requestAnimationFrame(draw);
    };

    frameId = requestAnimationFrame(draw);
    window.addEventListener('resize', build);
    window.addEventListener('pointermove', onMove, { passive: true });

    const onVisibility = () => {
      if (document.hidden) cancelAnimationFrame(frameId);
      else if (!reduceMotion) frameId = requestAnimationFrame(draw);
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', build);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isDark, isMobileLite]);

  if (isDark) return null;

  if (isMobileLite) {
    return (
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div
          className="absolute inset-0"
          style={{
            background: [
              'radial-gradient(ellipse 75% 55% at 24% 20%, rgba(253,224,71,0.22) 0%, rgba(254,215,170,0.14) 40%, transparent 72%)',
              'radial-gradient(ellipse 60% 45% at 84% 16%, rgba(253,186,116,0.14) 0%, transparent 65%)',
              'linear-gradient(180deg, #FFFDF7 0%, #FBF6EA 52%, #FAF9F6 100%)',
            ].join(','),
          }}
        />
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
      {/* Cream-to-pale-saffron Brahma Muhurtham dawn sky base */}
      <div
        className="absolute inset-0"
        style={{
          background: [
            'radial-gradient(ellipse 68% 58% at 22% 24%, rgba(253,224,71,0.22) 0%, rgba(254,215,170,0.16) 38%, transparent 72%)',
            'radial-gradient(ellipse 52% 45% at 84% 16%, rgba(253,186,116,0.14) 0%, transparent 65%)',
            'radial-gradient(ellipse 55% 45% at 78% 88%, rgba(251,191,36,0.09) 0%, transparent 68%)',
            'linear-gradient(180deg, #FFFDF7 0%, #FBF6EA 52%, #FAF9F6 100%)',
          ].join(','),
        }}
      />

      {/* Very soft sunrise sunbeams */}
      <div
        className="absolute -top-1/4 -left-1/4 w-[110vmax] h-[110vmax] opacity-40 animate-[spin_140s_linear_infinite]"
        style={{
          background:
            'conic-gradient(from 110deg at 36% 36%, transparent 0deg, rgba(251,191,36,0.10) 14deg, transparent 32deg, rgba(251,146,60,0.07) 48deg, transparent 68deg, rgba(253,224,71,0.09) 90deg, transparent 115deg, rgba(251,191,36,0.06) 150deg, transparent 185deg, rgba(253,186,116,0.08) 230deg, transparent 270deg, rgba(251,191,36,0.07) 320deg, transparent 360deg)',
          maskImage: 'radial-gradient(circle at 36% 36%, black 0%, transparent 65%)',
          WebkitMaskImage: 'radial-gradient(circle at 36% 36%, black 0%, transparent 65%)',
        }}
      />

      {/* 12 Independently Moving Antique-Gold Zodiac Constellation Avatars */}
      <div className="absolute inset-0">
        {ZODIAC_AVATARS.map((av, idx) => (
          <img
            key={av.id}
            ref={(el) => { avatarRefs.current[idx] = el; }}
            src={av.src}
            alt=""
            className="absolute select-none will-change-transform opacity-[0.26]"
            style={{
              left: `${av.x}%`,
              top: `${av.y}%`,
              width: `clamp(85px, ${(av.w / 14).toFixed(1)}vw, ${av.w}px)`,
              height: 'auto',
            }}
          />
        ))}
      </div>

      {/* Golden dawn dust motes */}
      <canvas ref={canvasRef} className="absolute inset-0" />
    </div>
  );
}
