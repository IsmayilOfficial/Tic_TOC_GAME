import React, { useEffect, useRef } from 'react';

interface WinLineParticlesProps {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  enabled: boolean;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  decay: number;
  isCoreWhite: boolean;
}

export const WinLineParticles: React.FC<WinLineParticlesProps> = ({
  x1,
  y1,
  x2,
  y2,
  color,
  enabled,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 300;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const dx = x2 - x1;
    const dy = y2 - y1;
    const length = Math.hypot(dx, dy) || 1;
    const nx = -dy / length;
    const ny = dx / length;

    const sparks: Spark[] = [];
    const startTime = performance.now();
    const sweepDuration = 380;
    const totalDuration = 3200;
    let animId = 0;

    const spawnAt = (t: number, count: number, speedScale: number) => {
      const px = x1 + dx * t;
      const py = y1 + dy * t;

      for (let i = 0; i < count; i++) {
        const perp = (Math.random() - 0.5) * 2.2 * speedScale;
        const along = (Math.random() - 0.5) * 1.4 * speedScale;
        sparks.push({
          x: px + (Math.random() - 0.5) * 6,
          y: py + (Math.random() - 0.5) * 6,
          vx: nx * perp + (dx / length) * along,
          vy: ny * perp + (dy / length) * along,
          radius: Math.random() * 2.4 + 1.1,
          alpha: 0.95,
          decay: 0.016 + Math.random() * 0.018,
          isCoreWhite: Math.random() < 0.32,
        });
      }
    };

    // Initial burst at the line origin
    spawnAt(0, 12, 1.3);

    const tick = (now: number) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, size, size);

      if (elapsed <= sweepDuration) {
        const progress = Math.min(1, elapsed / sweepDuration);
        spawnAt(progress, 4, 1.45);
      } else if (elapsed < totalDuration - 600 && Math.random() < 0.55) {
        // Gentle ambient shimmer along the winning beam
        spawnAt(Math.random(), 1, 0.55);
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.96;
        s.vy *= 0.96;
        s.alpha -= s.decay;

        if (s.alpha <= 0.02) {
          sparks.splice(i, 1);
          continue;
        }

        // Outer glow halo
        ctx.globalAlpha = s.alpha * 0.45;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius * 2.3, 0, Math.PI * 2);
        ctx.fill();

        // Bright core spark
        ctx.globalAlpha = s.alpha;
        ctx.fillStyle = s.isCoreWhite ? '#FFFFFF' : color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      if (elapsed < totalDuration || sparks.length > 0) {
        animId = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, size, size);
      }
    };

    animId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(animId);
      ctx.clearRect(0, 0, size, size);
    };
  }, [x1, y1, x2, y2, color, enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      className="win-line-particles"
      aria-hidden="true"
    />
  );
};
