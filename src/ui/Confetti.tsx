import { useEffect, useRef } from 'react';

const COLORS = ['#6cc496', '#ffa25c', '#b99bff', '#f58cc0', '#7fb0ff', '#f7cf4f', '#ff8a80'];
const LIFE_MS = 2600;
const GRAVITY = 900;

/** Paper thrown up once from a point of the screen, given in parts of it. Not with animations turned off. */
export function Confetti({ pieces, from, onDone }: { pieces: number; from: { x: number; y: number }; onDone?: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const done = useRef(onDone);
  done.current = onDone;
  const { x, y } = from;

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      done.current?.();
      return;
    }
    const scale = Math.min(devicePixelRatio, 2);
    const [width, height] = [innerWidth, innerHeight];
    canvas.width = width * scale;
    canvas.height = height * scale;
    const paper = Array.from({ length: pieces }, (_, i) => {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.7;
      const speed = (0.45 + Math.random() * 0.75) * Math.min(height, 900);
      return {
        vx: Math.cos(angle) * speed * 0.7,
        vy: Math.sin(angle) * speed,
        size: 6 + Math.random() * 6,
        spin: (Math.random() - 0.5) * 12,
        flip: 4 + Math.random() * 8,
        color: COLORS[i % COLORS.length]!,
      };
    });
    let frame = 0;
    let start: number | null = null;
    const draw = (now: number) => {
      start ??= now;
      const age = now - start;
      const t = age / 1000;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, width, height);
      if (age >= LIFE_MS) {
        done.current?.();
        return;
      }
      ctx.globalAlpha = Math.min(1, (LIFE_MS - age) / 600);
      for (const p of paper) {
        ctx.save();
        // The air slows it down sideways.
        ctx.translate(x * width + (p.vx * (1 - Math.exp(-1.6 * t))) / 1.6, y * height + p.vy * t + (GRAVITY * t * t) / 2);
        ctx.rotate(p.spin * t);
        ctx.scale(1, Math.cos(p.flip * t));
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size / 1.5);
        ctx.restore();
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [pieces, x, y]);

  return <canvas ref={ref} className="confetti" aria-hidden="true" />;
}
