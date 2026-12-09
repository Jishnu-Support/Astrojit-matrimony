import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useTheme } from '../context/ThemeContext';

/**
 * Three.js WebGL Vedic Armillary Sphere & Celestial Stardust Backdrop
 * Clean, luxury, theme-aware (Sacred Ivory Gold in Light / Midnight Obsidian Gold in Dark)
 * Reacts smoothly to pointer parallax and scroll progress.
 */
export default function ThreeCelestialBackdrop() {
  const mountRef = useRef(null);
  const { isDark } = useTheme();

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0, 14.5);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    // Theme palette
    const goldPrimary = isDark ? 0xf59e0b : 0xb45309;
    const goldSoft = isDark ? 0xfcd34d : 0xd97706;
    const accentIndigo = isDark ? 0x818cf8 : 0xc2410c;

    // Master Armillary Group (positioned subtly behind left-center hero)
    const armillaryGroup = new THREE.Group();
    armillaryGroup.position.set(-1.4, 0.1, -1.5);
    scene.add(armillaryGroup);

    // Helper: create a crisp orbital ring
    const createRing = (radius, tube, color, opacity, rotX, rotY, rotZ = 0) => {
      const geo = new THREE.TorusGeometry(radius, tube, 16, 140);
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.set(rotX, rotY, rotZ);
      return { mesh, geo, mat };
    };

    const disposables = [];
    const register = (obj) => {
      if (obj.geo) disposables.push(obj.geo);
      if (obj.mat) disposables.push(obj.mat);
      return obj.mesh;
    };

    // 4 Concentric Vedic Armillary Rings (Ecliptic, Equatorial, Meridian, Outer Zodiac)
    const outerRing = register(createRing(5.6, 0.018, goldPrimary, isDark ? 0.34 : 0.24, Math.PI * 0.34, 0.2));
    const eclipticRing = register(createRing(4.5, 0.022, goldSoft, isDark ? 0.42 : 0.30, -Math.PI * 0.26, 0.35));
    const midRing = register(createRing(3.35, 0.014, goldPrimary, isDark ? 0.32 : 0.22, Math.PI * 0.48, -0.4));
    const innerRing = register(createRing(2.15, 0.012, accentIndigo, isDark ? 0.28 : 0.16, -Math.PI * 0.18, 0.6));

    armillaryGroup.add(outerRing, eclipticRing, midRing, innerRing);

    // 12 Rasi (Zodiac) Jewel Nodes along the Ecliptic Ring
    const rasiGroup = new THREE.Group();
    rasiGroup.rotation.copy(eclipticRing.rotation);
    const nodeGeo = new THREE.SphereGeometry(0.068, 12, 12);
    const nodeMat = new THREE.MeshBasicMaterial({
      color: goldSoft,
      transparent: true,
      opacity: isDark ? 0.85 : 0.55,
    });
    disposables.push(nodeGeo, nodeMat);

    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const node = new THREE.Mesh(nodeGeo, nodeMat);
      node.position.set(Math.cos(angle) * 4.5, Math.sin(angle) * 4.5, 0);
      rasiGroup.add(node);
    }
    armillaryGroup.add(rasiGroup);

    // 27 Nakshatra Fine Tick Dots on the Outer Ring
    const nakPoints = [];
    for (let i = 0; i < 27; i++) {
      const angle = (i / 27) * Math.PI * 2;
      nakPoints.push(Math.cos(angle) * 5.6, Math.sin(angle) * 5.6, 0);
    }
    const nakGeo = new THREE.BufferGeometry();
    nakGeo.setAttribute('position', new THREE.Float32BufferAttribute(nakPoints, 3));
    const nakMat = new THREE.PointsMaterial({
      color: goldPrimary,
      size: 0.09,
      transparent: true,
      opacity: isDark ? 0.72 : 0.45,
    });
    const nakCloud = new THREE.Points(nakGeo, nakMat);
    nakCloud.rotation.copy(outerRing.rotation);
    armillaryGroup.add(nakCloud);
    disposables.push(nakGeo, nakMat);

    // Central Surya Core Wireframe Icosahedron (subtle sacred geometry)
    const coreGeo = new THREE.IcosahedronGeometry(0.85, 1);
    const coreMat = new THREE.MeshBasicMaterial({
      color: goldSoft,
      wireframe: true,
      transparent: true,
      opacity: isDark ? 0.22 : 0.14,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    armillaryGroup.add(coreMesh);
    disposables.push(coreGeo, coreMat);

    // Deep Celestial Stardust Particle Field
    const starCount = isDark ? 520 : 280;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 32;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 20;
      starPositions[i * 3 + 2] = (Math.random() - 0.5) * 14 - 3;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: isDark ? 0xfef3c7 : 0xb45309,
      size: isDark ? 0.065 : 0.055,
      transparent: true,
      opacity: isDark ? 0.65 : 0.28,
    });
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);
    disposables.push(starGeo, starMat);

    // Pointer & scroll state for silky damped motion
    const pointer = { targetX: 0, targetY: 0, x: 0, y: 0 };
    const scrollState = { target: 0, current: 0 };

    const onPointerMove = (e) => {
      pointer.targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.targetY = -(e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollState.target = Math.min(1, window.scrollY / maxScroll);
    };
    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);

    let frameId;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      // Smooth spring-like damping
      pointer.x += (pointer.targetX - pointer.x) * 0.04;
      pointer.y += (pointer.targetY - pointer.y) * 0.04;
      scrollState.current += (scrollState.target - scrollState.current) * 0.05;

      // Gentle orbital revolutions
      outerRing.rotation.z = elapsed * 0.045;
      nakCloud.rotation.z = elapsed * 0.045;
      eclipticRing.rotation.z = -elapsed * 0.065;
      rasiGroup.rotation.z = -elapsed * 0.065;
      midRing.rotation.z = elapsed * 0.085;
      innerRing.rotation.z = -elapsed * 0.11;
      coreMesh.rotation.y = elapsed * 0.16;
      coreMesh.rotation.x = elapsed * 0.09;

      // Scroll-linked + pointer-linked 3D depth choreography
      armillaryGroup.rotation.y = pointer.x * 0.22 + scrollState.current * 0.65;
      armillaryGroup.rotation.x = pointer.y * 0.14 - scrollState.current * 0.35;
      armillaryGroup.position.y = 0.1 + scrollState.current * 1.1;
      armillaryGroup.position.x = -1.4 + scrollState.current * 1.4;

      starField.rotation.y = elapsed * 0.012 + pointer.x * 0.05;
      starField.rotation.x = pointer.y * 0.03 + scrollState.current * 0.18;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      disposables.forEach((d) => d.dispose && d.dispose());
      renderer.dispose();
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [isDark]);

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
      {/* Clean Luxury Ambient Gradient Layer */}
      <div
        className="absolute inset-0 transition-colors duration-700"
        style={{
          background: isDark
            ? 'radial-gradient(ellipse 85% 65% at 22% 28%, rgba(217,119,6,0.13) 0%, rgba(15,12,24,0.92) 55%, #09080f 100%)'
            : 'radial-gradient(ellipse 85% 65% at 22% 28%, rgba(251,191,36,0.14) 0%, rgba(251,248,241,0.96) 52%, #f5efe2 100%)',
        }}
      />
      {/* Subtle Secondary Aura Accent */}
      <div
        className="absolute -bottom-32 -right-32 w-[520px] h-[520px] rounded-full blur-3xl opacity-45"
        style={{
          background: isDark
            ? 'radial-gradient(circle, rgba(99,102,241,0.18) 0%, transparent 70%)'
            : 'radial-gradient(circle, rgba(245,158,11,0.14) 0%, transparent 70%)',
        }}
      />
      {/* Three.js WebGL Canvas Mount */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
}
