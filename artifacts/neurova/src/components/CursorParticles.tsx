import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
}

const COLORS = {
  dark: '0, 200, 255',
  light: '79, 70, 229',
  neon: '0, 255, 136',
};

export function CursorParticles({ theme }: { theme: 'dark' | 'light' | 'neon' }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particles = useRef<Particle[]>([]);
  const rafRef = useRef(0);
  const lastPos = useRef({ x: -999, y: -999 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    resize();
    window.addEventListener('resize', resize);

    const onMove = (e: MouseEvent) => {
      const dx = e.clientX - lastPos.current.x;
      const dy = e.clientY - lastPos.current.y;
      const speed = Math.sqrt(dx * dx + dy * dy);
      lastPos.current = { x: e.clientX, y: e.clientY };

      const count = Math.min(Math.max(Math.floor(speed * 0.08), 0), 2);
      for (let i = 0; i < count; i++) {
        particles.current.push({
          x: e.clientX + (Math.random() - 0.5) * 2,
          y: e.clientY + (Math.random() - 0.5) * 2,
          vx: dx * 0.03 + (Math.random() - 0.5) * 0.4,
          vy: dy * 0.03 + (Math.random() - 0.5) * 0.4,
          life: 1,
          size: 0.8 + Math.random() * 0.8,
        });
      }

      if (particles.current.length > 70) {
        particles.current = particles.current.slice(-70);
      }
    };

    window.addEventListener('mousemove', onMove);

    const color = COLORS[theme];
    const decay = 0.035;

    const render = () => {
      rafRef.current = requestAnimationFrame(render);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particles.current = particles.current.filter(p => p.life > 0.02);

      for (const p of particles.current) {
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.life -= decay;

        const alpha = Math.max(0, p.life);
        const r = p.size * alpha;
        if (r < 0.15) continue;

        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${color}, ${alpha * 0.35})`;
        ctx.fill();
      }
    };

    render();

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 9999,
        opacity: 0.35,
      }}
    />
  );
}
