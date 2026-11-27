// Hieu ung phao hoa canvas: moi lan burstKey thay doi thi ban 5 chum
// (~350 hat tim/vang cua CLB) trong ~2,3 giay roi tu tat. Khong tai them
// anh/video, khong chan thao tac. Ton trong prefers-reduced-motion.
'use client';

import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

const COLORS = ['#7c3aed', '#a855f7', '#c084fc', '#f59e0b', '#fbbf24', '#fde68a', '#ffffff'];

export default function Fireworks({ burstKey }: { burstKey: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!burstKey) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth * window.devicePixelRatio;
      canvas.height = window.innerHeight * window.devicePixelRatio;
      ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const particles: Particle[] = [];
    const spawnBurst = (x: number, y: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 2 + Math.random() * 7;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2,
          life: 0,
          maxLife: 60 + Math.random() * 50,
          size: 2 + Math.random() * 3.5,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
        });
      }
    };

    const w = window.innerWidth;
    const h = window.innerHeight;
    const bursts = [
      { x: w * 0.5, y: h * 0.32, at: 0 },
      { x: w * 0.22, y: h * 0.42, at: 180 },
      { x: w * 0.78, y: h * 0.42, at: 360 },
      { x: w * 0.35, y: h * 0.25, at: 540 },
      { x: w * 0.65, y: h * 0.25, at: 720 },
    ];
    const start = performance.now();
    let raf = 0;
    let spawned = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      while (spawned < bursts.length && elapsed >= bursts[spawned].at) {
        const b = bursts[spawned];
        spawnBurst(b.x, b.y, 70);
        spawned += 1;
      }
      ctx.clearRect(0, 0, w, h);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += 1;
        p.vy += 0.12;
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.x += p.vx;
        p.y += p.vy;
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        if (p.life >= p.maxLife) particles.splice(i, 1);
      }
      ctx.globalAlpha = 1;
      if (elapsed < 2600 || particles.length > 0) {
        raf = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, w, h);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      ctx.clearRect(0, 0, w, h);
    };
  }, [burstKey]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[70] h-full w-full"
    />
  );
}
