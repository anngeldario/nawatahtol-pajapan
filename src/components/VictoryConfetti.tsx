import { useEffect, useRef } from 'react';

const VERACRUZ_CONFETTI_COLORS = ['#165B4B', '#B84A32', '#C48B28', '#7C2238'] as const;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  aspect: number;
  rotation: number;
  vRot: number;
  color: string;
  shape: 'rect' | 'circle';
  alpha: number;
}

interface VictoryConfettiProps {
  active: boolean;
  triggerKey?: number | string;
}

export function VictoryConfetti({ active, triggerKey }: VictoryConfettiProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = width < 640 ? 48 : 72;
    const particles: Particle[] = Array.from({ length: count }, (_, i) => {
      const spreadX = width * (0.15 + Math.random() * 0.7);
      return {
        x: spreadX,
        y: -12 - Math.random() * 90,
        vx: (Math.random() - 0.5) * 3.2,
        vy: 2.4 + Math.random() * 3.6,
        size: 5 + Math.random() * 5,
        aspect: 0.45 + Math.random() * 0.55,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.16,
        color: VERACRUZ_CONFETTI_COLORS[i % VERACRUZ_CONFETTI_COLORS.length],
        shape: i % 4 === 0 ? 'circle' : 'rect',
        alpha: 0.92,
      };
    });

    const durationMs = 2400;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);

      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.x += p.vx + Math.sin(elapsed * 0.004 + p.rotation) * 0.45;
        p.y += p.vy;
        p.vy = Math.min(p.vy + 0.055, 6.2);
        p.rotation += p.vRot;

        const fadeStart = 0.62;
        const opacity =
          progress > fadeStart
            ? Math.max(0, p.alpha * (1 - (progress - fadeStart) / (1 - fadeStart)))
            : p.alpha;

        if (opacity <= 0.01 || p.y > height + 24) continue;

        ctx.save();
        ctx.globalAlpha = opacity;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;

        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const w = p.size;
          const h = p.size * p.aspect;
          ctx.fillRect(-w / 2, -h / 2, w, h);
        }
        ctx.restore();
      }

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, width, height);
    };
  }, [active, triggerKey]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-50 print:hidden"
    />
  );
}
