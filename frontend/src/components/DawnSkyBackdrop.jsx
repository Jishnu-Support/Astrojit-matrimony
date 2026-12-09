import React, { useEffect, useRef } from 'react';
import { useTheme } from '../context/ThemeContext';

/**
 * Light-theme-only Golden Dawn Sky (Brahma Muhurtham) Backdrop for the Astrojit website / login page.
 * Layers: warm cream-to-pale-saffron gradient, soft sunrise glow behind the hero,
 * subtle sun rays, and slow-drifting golden dust specks with gentle pointer parallax.
 * Renders nothing in Dark theme. Respects prefers-reduced-motion.
 */
export default function DawnSkyBackdrop() {
  const { isDark } = useTheme();
  const canvasRef = useRef(null);

  useEffect(() => {
    if (isDark) return undefined;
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

        // Soft outer golden halo
        ctx.fillStyle = `rgba(${m.color},${alpha * 0.25})`;
        ctx.beginPath();
        ctx.arc(px, py, m.r * 2.6, 0, Math.PI * 2);
        ctx.fill();

        // Crisp warm speck core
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
  }, [isDark]);

  if (isDark) return null;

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

      {/* Golden dawn dust motes */}
      <canvas ref={canvasRef} className="absolute inset-0" />
    </div>
  );
}
