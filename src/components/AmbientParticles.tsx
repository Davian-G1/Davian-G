import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  layer: 0 | 1 | 2;
  color: string;
  phase: number;
  twinkleSpeed: number;
}

const PALETTE = [
  '0, 229, 255',   // #00E5FF electric cyan
  '56, 189, 248',  // #38BDF8 sky blue
  '129, 140, 248', // #818CF8 indigo wave
  '226, 229, 235', // #E2E5EB chrome silver
];

const LAYER_PARALLAX = [0.08, 0.22, 0.42] as const;

function wrapCoord(value: number, max: number): number {
  if (max <= 0) return 0;
  return ((value % max) + max) % max;
}

function createParticles(width: number, height: number): Particle[] {
  const area = width * height;
  const count = Math.max(42, Math.min(108, Math.round(area / 14500)));
  const particles: Particle[] = [];

  for (let i = 0; i < count; i++) {
    const roll = Math.random();
    const layer: 0 | 1 | 2 = roll < 0.5 ? 0 : roll < 0.84 ? 1 : 2;
    const baseSpeed = layer === 0 ? 0.1 : layer === 1 ? 0.2 : 0.34;
    const angle = Math.random() * Math.PI * 2;
    const color =
      layer === 0
        ? PALETTE[Math.random() < 0.6 ? 3 : 1]
        : layer === 1
          ? PALETTE[Math.floor(Math.random() * PALETTE.length)]
          : PALETTE[Math.random() < 0.65 ? 0 : Math.random() < 0.5 ? 1 : 2];

    particles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: Math.cos(angle) * baseSpeed * (0.45 + Math.random() * 0.75),
      vy: (Math.sin(angle) * baseSpeed - baseSpeed * 0.35) * (0.5 + Math.random() * 0.7),
      radius: layer === 0 ? 0.8 + Math.random() * 0.9 : layer === 1 ? 1.2 + Math.random() * 1.1 : 1.9 + Math.random() * 1.5,
      alpha: layer === 0 ? 0.2 + Math.random() * 0.18 : layer === 1 ? 0.32 + Math.random() * 0.22 : 0.45 + Math.random() * 0.28,
      layer,
      color,
      phase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.008 + Math.random() * 0.016,
    });
  }

  return particles;
}

export function AmbientParticles() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let particles: Particle[] = [];
    let rafId: number | null = null;
    let running = !prefersReduced;

    let targetScrollY = window.scrollY || 0;
    let smoothScrollY = targetScrollY;
    let scrollVelocity = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = createParticles(width, height);
      canvas.dataset.particleCount = String(particles.length);
    };

    const drawFrame = (timeMs: number, stepMotion: boolean) => {
      ctx.clearRect(0, 0, width, height);

      if (stepMotion) {
        const deltaScroll = targetScrollY - smoothScrollY;
        smoothScrollY += deltaScroll * 0.1;
        scrollVelocity = scrollVelocity * 0.88 + deltaScroll * 0.08;
      }

      const absVel = Math.min(Math.abs(scrollVelocity), 28);
      const streakFactor = Math.min(absVel * 0.48, 12);
      const projectedMid: { x: number; y: number; alpha: number }[] = [];

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (stepMotion) {
          // Gentle ambient drift + subtle horizontal sway tied to scroll velocity
          const sway = Math.sin(timeMs * 0.00045 + p.phase) * 0.08 * (p.layer + 1);
          p.x = wrapCoord(p.x + p.vx + sway * 0.25, width);
          p.y = wrapCoord(p.y + p.vy, height);
          p.phase += p.twinkleSpeed;
        }

        const parallax = LAYER_PARALLAX[p.layer];
        const drawX = wrapCoord(p.x + Math.sin(smoothScrollY * 0.002 + p.phase) * (p.layer * 6), width);
        const drawY = wrapCoord(p.y - smoothScrollY * parallax, height);

        const twinkle = 0.72 + 0.28 * Math.sin(p.phase);
        const velBoost = 1 + Math.min(absVel * 0.025, 0.35);
        const finalAlpha = Math.min(0.85, p.alpha * twinkle * velBoost);

        if (p.layer === 1) {
          projectedMid.push({ x: drawX, y: drawY, alpha: finalAlpha });
        }

        // Subtle soft radial halo for near and mid luminous motes
        if (p.layer === 2 || (p.layer === 1 && p.radius > 1.8)) {
          const glowRadius = p.radius * (p.layer === 2 ? 4.4 : 3.2);
          const grad = ctx.createRadialGradient(drawX, drawY, 0, drawX, drawY, glowRadius);
          grad.addColorStop(0, `rgba(${p.color}, ${finalAlpha * 0.55})`);
          grad.addColorStop(0.45, `rgba(${p.color}, ${finalAlpha * 0.16})`);
          grad.addColorStop(1, `rgba(${p.color}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(drawX, drawY, glowRadius, 0, Math.PI * 2);
          ctx.fill();
        }

        // Subtle scroll velocity streak for dynamic motion feel while scrolling
        if (streakFactor > 0.6 && p.layer >= 1) {
          const dir = scrollVelocity >= 0 ? 1 : -1;
          const tailLen = streakFactor * (p.layer === 2 ? 1.6 : 0.9);
          const lineGrad = ctx.createLinearGradient(drawX, drawY, drawX, drawY + dir * tailLen);
          lineGrad.addColorStop(0, `rgba(${p.color}, ${finalAlpha * 0.65})`);
          lineGrad.addColorStop(1, `rgba(${p.color}, 0)`);
          ctx.strokeStyle = lineGrad;
          ctx.lineWidth = Math.max(0.8, p.radius * 0.72);
          ctx.beginPath();
          ctx.moveTo(drawX, drawY);
          ctx.lineTo(drawX, drawY + dir * tailLen);
          ctx.stroke();
        }

        // Core mote
        ctx.fillStyle = `rgba(${p.color}, ${finalAlpha})`;
        ctx.beginPath();
        ctx.arc(drawX, drawY, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ultra-subtle cyber constellation links between nearby mid-layer particles
      const maxDist = width < 640 ? 85 : 128;
      const maxDistSq = maxDist * maxDist;
      ctx.lineWidth = 0.7;
      for (let i = 0; i < projectedMid.length; i++) {
        const a = projectedMid[i];
        for (let j = i + 1; j < projectedMid.length; j++) {
          const b = projectedMid[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < maxDistSq) {
            const ratio = 1 - dSq / maxDistSq;
            ctx.strokeStyle = `rgba(0, 229, 255, ${(ratio * 0.11).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
    };

    const tick = (now: number) => {
      if (!running) return;
      drawFrame(now, true);
      rafId = window.requestAnimationFrame(tick);
    };

    const start = () => {
      if (prefersReduced || document.hidden || rafId !== null) return;
      running = true;
      rafId = window.requestAnimationFrame(tick);
    };

    const stop = () => {
      running = false;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const onScroll = () => {
      targetScrollY = window.scrollY || 0;
    };

    const onVisibility = () => {
      if (document.hidden) {
        stop();
      } else if (!prefersReduced) {
        start();
      }
    };

    const onResize = () => {
      resize();
      if (prefersReduced) {
        drawFrame(0, false);
      }
    };

    resize();
    drawFrame(0, false);
    if (!prefersReduced) {
      start();
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      stop();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="ambient-particles"
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-[1]"
    />
  );
}
