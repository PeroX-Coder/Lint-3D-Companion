import React, { useEffect, useRef } from 'react';
import { TrailParticle, Vector2 } from '../types/lint';

interface TrailCanvasProps {
  particlesRef: React.MutableRefObject<TrailParticle[]>;
  ribbonRef: React.MutableRefObject<Array<{ x: number; y: number; life: number }>>;
  paletteRef: React.MutableRefObject<string[]>;
  positionRef: React.MutableRefObject<Vector2>;
}

/**
 * Lightweight high-DPI canvas overlay that renders Lint's gentle colorful glide ribbon and sparkles.
 */
export const TrailCanvas: React.FC<TrailCanvasProps> = ({
  particlesRef,
  ribbonRef,
  paletteRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;

    const drawSparkle = (x: number, y: number, r: number, color: string, alpha: number) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2;
        ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
        const inner = angle + Math.PI / 4;
        ctx.lineTo(Math.cos(inner) * (r * 0.32), Math.sin(inner) * (r * 0.32));
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const render = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      ctx.clearRect(0, 0, width, height);

      // Gentle colorful glide ribbon connecting recent Lint positions
      const ribbon = ribbonRef.current;
      const palette = paletteRef.current;
      if (ribbon.length > 2) {
        for (let i = 1; i < ribbon.length; i++) {
          const prev = ribbon[i - 1];
          const curr = ribbon[i];
          const fade = Math.max(0, 1 - curr.life);
          if (fade <= 0.02) continue;

          const color = palette[i % palette.length] || '#60a5fa';
          ctx.save();
          ctx.strokeStyle = color;
          ctx.globalAlpha = fade * 0.24;
          ctx.lineWidth = 2 + fade * 10;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Soft fading trail dots and sparkles
      const particles = particlesRef.current;
      for (const p of particles) {
        const progress = p.life / p.maxLife;
        const alpha = Math.max(0, (1 - progress) * 0.65);
        if (alpha <= 0.01) continue;

        const r = Math.max(0.8, p.radius * (1 - progress * 0.45));
        if (p.shape === 'spark') {
          drawSparkle(p.x, p.y, r * 1.45, p.color, alpha);
        } else {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(rafId);
    };
  }, [particlesRef, ribbonRef, paletteRef]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="lint-trail-canvas"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30"
    />
  );
};
