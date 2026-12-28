import React, { useEffect, useRef } from 'react';
import { useTheme } from '../context/ThemeContext';
import { isConstrainedMobileBrowser } from '../utils/mobilePerf';

/**
 * Dark-theme-only Luminous Animated Cosmic Zodiac & Galaxy Backdrop.
 * Combines the centered cosmic zodiac wheel + moon phases artwork with
 * smooth breathing/parallax motion, glowing Surya aura, twinkling starfield,
 * and shooting stars. Renders nothing in Light theme.
 * On mobile / iOS Safari, renders a pure-CSS nebula gradient to avoid WebKit
 * Jetsam GPU/canvas OOM crashes.
 */
export default function GalaxyBackdrop() {
  const { isDark } = useTheme();
  const isMobileLite = isConstrainedMobileBrowser();
  const canvasRef = useRef(null);
  const wheelWrapRef = useRef(null);

  useEffect(() => {
    if (!isDark || isMobileLite) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;
    let stars = [];
    let frameId;

    const STAR_COLORS = ['255,255,255', '255,244,214', '214,228,255', '255,226,170'];

    const build = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const density = Math.min(1, (width * height) / (1440 * 900));
      const count = Math.round(380 * density + 140);
      stars = Array.from({ length: count }, () => {
        const depth = Math.random();
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r: depth < 0.72 ? Math.random() * 0.9 + 0.35 : Math.random() * 1.5 + 0.9,
          depth,
          base: Math.random() * 0.55 + 0.42,
          speed: Math.random() * 0.022 + 0.008,
          phase: Math.random() * Math.PI * 2,
          color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
        };
      });
    };

    build();

    const pointer = { tx: 0, ty: 0, x: 0, y: 0 };
    const onMove = (e) => {
      pointer.tx = (e.clientX / width - 0.5) * 2;
      pointer.ty = (e.clientY / height - 0.5) * 2;
    };

    let meteor = null;
    let nextMeteorAt = performance.now() + 1800;
    const spawnMeteor = () => {
      const fromLeft = Math.random() > 0.5;
      meteor = {
        x: fromLeft ? Math.random() * width * 0.5 : width * 0.5 + Math.random() * width * 0.5,
        y: Math.random() * height * 0.35,
        vx: (fromLeft ? 1 : -1) * (7.5 + Math.random() * 4),
        vy: 3.2 + Math.random() * 2.5,
        life: 1,
      };
    };

    const draw = (now) => {
      ctx.clearRect(0, 0, width, height);
      pointer.x += (pointer.tx - pointer.x) * 0.045;
      pointer.y += (pointer.ty - pointer.y) * 0.045;
      const t = now * 0.001;

      // Animate the centered cosmic wheel with gentle breathing scale, float & pointer parallax
      if (wheelWrapRef.current && !reduceMotion) {
        const breathe = 1 + Math.sin(t * 0.55) * 0.028;
        const floatY = Math.sin(t * 0.4) * 7;
        const swayDeg = Math.sin(t * 0.25) * 1.8;
        const px = -pointer.x * 12;
        const py = -pointer.y * 8 + floatY;
        wheelWrapRef.current.style.transform = `translate3d(${px}px, ${py}px, 0) scale(${breathe}) rotate(${swayDeg}deg)`;
      }

      // Luminous starfield with depth parallax + twinkle
      for (const s of stars) {
        const tw = reduceMotion ? 1 : 0.62 + 0.38 * Math.sin(t * s.speed * 60 + s.phase);
        const alpha = Math.min(1, s.base * tw);
        const px = s.x - pointer.x * (5 + s.depth * 16);
        const py = s.y - pointer.y * (4 + s.depth * 12);
        ctx.beginPath();
        ctx.arc(px, py, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${s.color},${alpha})`;
        ctx.fill();
        if (s.r > 1.35) {
          ctx.fillStyle = `rgba(${s.color},${alpha * 0.18})`;
          ctx.beginPath();
          ctx.arc(px, py, s.r * 3.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = `rgba(${s.color},${alpha * 0.48})`;
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(px - s.r * 3.2, py);
          ctx.lineTo(px + s.r * 3.2, py);
          ctx.moveTo(px, py - s.r * 3.2);
          ctx.lineTo(px, py + s.r * 3.2);
          ctx.stroke();
        }
      }

      // Shooting stars
      if (!reduceMotion) {
        if (!meteor && now > nextMeteorAt) spawnMeteor();
        if (meteor) {
          const tailX = meteor.x - meteor.vx * 16;
          const tailY = meteor.y - meteor.vy * 16;
          const grad = ctx.createLinearGradient(meteor.x, meteor.y, tailX, tailY);
          grad.addColorStop(0, `rgba(255,250,230,${0.95 * meteor.life})`);
          grad.addColorStop(1, 'rgba(255,248,225,0)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(meteor.x, meteor.y);
          ctx.lineTo(tailX, tailY);
          ctx.stroke();
          meteor.x += meteor.vx;
          meteor.y += meteor.vy;
          meteor.life -= 0.011;
          if (meteor.life <= 0 || meteor.x < -200 || meteor.x > width + 200 || meteor.y > height + 100) {
            meteor = null;
            nextMeteorAt = now + 3200 + Math.random() * 4500;
          }
        }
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

  if (!isDark) return null;

  if (isMobileLite) {
    return (
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div
          className="absolute inset-0"
          style={{
            background: [
              'radial-gradient(ellipse 75% 48% at 24% 18%, rgba(99,102,241,0.26) 0%, transparent 65%)',
              'radial-gradient(ellipse 64% 42% at 82% 24%, rgba(168,85,247,0.20) 0%, transparent 65%)',
              'radial-gradient(ellipse 68% 45% at 50% 62%, rgba(245,158,11,0.14) 0%, transparent 68%)',
              'linear-gradient(180deg, #050B22 0%, #081232 55%, #050B22 100%)',
            ].join(','),
          }}
        />
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
      {/* Brighter deep space base + luminous nebula clouds */}
      <div
        className="absolute inset-0"
        style={{
          background: [
            'radial-gradient(ellipse 64% 50% at 20% 24%, rgba(99,102,241,0.28) 0%, transparent 62%)',
            'radial-gradient(ellipse 54% 44% at 84% 20%, rgba(168,85,247,0.22) 0%, transparent 64%)',
            'radial-gradient(ellipse 58% 48% at 76% 84%, rgba(14,165,233,0.16) 0%, transparent 62%)',
            'radial-gradient(ellipse 48% 40% at 50% 50%, rgba(245,158,11,0.16) 0%, transparent 65%)',
            'linear-gradient(180deg, #050B22 0%, #081232 55%, #050B22 100%)',
          ].join(','),
        }}
      />

      {/* Pulsing Surya golden & violet celestial aura behind the wheel */}
      <div
        className="absolute inset-0 flex items-center justify-center"
      >
        <div
          className="w-[62vh] h-[62vh] rounded-full blur-3xl animate-pulse"
          style={{
            background: 'radial-gradient(circle, rgba(251,191,36,0.26) 0%, rgba(139,92,246,0.16) 48%, transparent 75%)',
          }}
        />
      </div>

      {/* Luminous twinkling starfield + shooting stars canvas */}
      <canvas ref={canvasRef} className="absolute inset-0" />

      {/* Animated Cosmic Zodiac & Moon Phases Artwork — brighter & seamlessly edge-feathered */}
      <div ref={wheelWrapRef} className="absolute inset-0 flex items-center justify-center will-change-transform">
        <img
          src="/images/dark-cosmic-wheel.jpg"
          alt=""
          className="h-[98vh] w-auto max-w-none sm:max-w-[92vw] object-contain opacity-95 brightness-115 contrast-105 mix-blend-screen select-none"
          style={{
            maskImage: 'radial-gradient(ellipse 48% 58% at 50% 50%, black 26%, rgba(0,0,0,0.6) 58%, transparent 90%)',
            WebkitMaskImage: 'radial-gradient(ellipse 48% 58% at 50% 50%, black 26%, rgba(0,0,0,0.6) 58%, transparent 90%)',
          }}
        />
      </div>

      {/* Subtle outer edge vignette only — keeps the center wheel luminous */}
      <div
        className="absolute inset-0"
        style={{ background: 'radial-gradient(ellipse 125% 100% at 50% 50%, transparent 58%, rgba(3,8,22,0.45) 100%)' }}
      />
    </div>
  );
}
