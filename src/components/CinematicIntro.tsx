import { useEffect, useMemo, useRef, useState } from 'react';
import { DavianLogo } from './DavianLogo';

interface CinematicIntroProps {
  logoUrl?: string;
  brandName?: string;
  onComplete: () => void;
}

interface BatSpec {
  id: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  scale: number;
  rotation: number;
  delayMs: number;
  durationMs: number;
  flapMs: number;
  depth: number;
}

function createBatSwarm(): BatSpec[] {
  // Deterministic sculpted swarm parting outward from the center logo silhouette
  const specs: Array<[number, number, number, number, number, number, number, number, number]> = [
    // [startX%, startY%, endXvw, endYvh, scale, rotationDeg, delayMs, durationMs, flapMs]
    [-2, -2, -62, -46, 1.35, -24, 60, 1750, 260],
    [2, -4, 64, -44, 1.25, 22, 90, 1800, 240],
    [-6, 3, -70, -14, 1.65, -12, 130, 1650, 280],
    [6, 2, 72, -10, 1.55, 14, 150, 1700, 250],
    [-4, 5, -58, 34, 1.2, -32, 190, 1850, 270],
    [5, 4, 60, 32, 1.15, 28, 210, 1820, 255],
    [0, -6, -18, -56, 0.95, -8, 120, 1950, 220],
    [1, -5, 22, -58, 0.92, 10, 170, 1900, 230],
    [-8, -1, -78, 8, 1.85, -18, 240, 1600, 300],
    [8, -2, 80, 12, 1.75, 16, 260, 1620, 290],
    [-3, 1, -48, -32, 0.78, -20, 280, 2050, 210],
    [3, 0, 50, -28, 0.82, 19, 310, 2000, 215],
    [-5, 6, -42, -52, 0.72, -34, 340, 2100, 205],
    [5, 6, 44, -48, 0.74, 30, 360, 2050, 210],
    [-1, 4, -68, 46, 0.9, -26, 390, 1980, 245],
    [2, 5, 66, 48, 0.88, 24, 420, 1960, 240],
    [-7, -3, -54, -22, 1.12, -16, 460, 1880, 265],
    [7, -3, 56, -18, 1.08, 18, 490, 1860, 250],
    [-2, 2, -30, 52, 0.68, -28, 520, 2150, 225],
    [3, 2, 34, 54, 0.7, 26, 550, 2120, 220],
    [0, 0, -76, -34, 1.48, -22, 300, 1780, 275],
    [0, 0, 76, -30, 1.42, 21, 330, 1820, 265],
    [-4, -2, -24, -62, 0.64, -14, 580, 2180, 195],
    [4, -2, 28, -60, 0.66, 12, 620, 2150, 200],
  ];

  return specs.map((s, idx) => ({
    id: idx,
    startX: s[0],
    startY: s[1],
    endX: s[2],
    endY: s[3],
    scale: s[4],
    rotation: s[5],
    delayMs: s[6],
    durationMs: s[7],
    flapMs: s[8],
    depth: s[4] > 1.3 ? 3 : s[4] > 0.9 ? 2 : 1,
  }));
}

function BatSilhouette({ flapMs }: { flapMs: number }) {
  return (
    <svg
      viewBox="0 0 120 48"
      className="w-16 sm:w-20 h-auto overflow-visible"
      aria-hidden="true"
    >
      {/* Left articulated wing */}
      <g
        style={{
          transformOrigin: '56px 24px',
          animation: `bat-wing-left ${flapMs}ms ease-in-out infinite`,
        }}
      >
        <path
          d="M56 22 C44 10, 26 4, 4 12 C12 18, 16 26, 16 32 C24 26, 31 28, 34 36 C41 28, 48 28, 54 31 Z"
          fill="currentColor"
        />
      </g>

      {/* Right articulated wing */}
      <g
        style={{
          transformOrigin: '64px 24px',
          animation: `bat-wing-right ${flapMs}ms ease-in-out infinite`,
        }}
      >
        <path
          d="M64 22 C76 10, 94 4, 116 12 C108 18, 104 26, 104 32 C96 26, 89 28, 86 36 C79 28, 72 28, 66 31 Z"
          fill="currentColor"
        />
      </g>

      {/* Sleek body & ears */}
      <path
        d="M57 16 L54 9 L58.5 14 L61.5 14 L66 9 L63 16 C66 21, 66 30, 60 39 C54 30, 54 21, 57 16 Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function CinematicIntro({
  logoUrl,
  brandName = 'DAVIAN G',
  onComplete,
}: CinematicIntroProps) {
  const [phase, setPhase] = useState<'play' | 'fade'>('play');
  const [reveal, setReveal] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isNarrow, setIsNarrow] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  const completedRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);
  const bats = useMemo(() => createBatSwarm(), []);

  const finishIntro = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setPhase('fade');
    exitTimerRef.current = window.setTimeout(onComplete, 650);
  };

  useEffect(() => {
    const onResize = () => setIsNarrow(window.innerWidth < 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    setReducedMotion(reduced);

    if (reduced) {
      setReveal(true);
      const quickTimer = window.setTimeout(finishIntro, 1100);
      return () => {
        window.clearTimeout(quickTimer);
        if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
      };
    }

    const revealTimer = window.setTimeout(() => setReveal(true), 220);
    const autoExitTimer = window.setTimeout(finishIntro, 3150);

    return () => {
      window.clearTimeout(revealTimer);
      window.clearTimeout(autoExitTimer);
      if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      data-testid="cinematic-intro"
      className={`fixed inset-0 z-50 bg-[#040406] flex flex-col items-center justify-center overflow-hidden transition-opacity duration-600 ease-out ${
        phase === 'fade' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      role="dialog"
      aria-label="DAVIAN G bats entry animation"
    >
      {/* Cyber-noir obsidian atmospheric backdrop */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 68% 58% at 50% 46%, rgba(0,229,255,0.14) 0%, rgba(56,189,248,0.06) 32%, rgba(4,4,6,0.92) 70%, rgba(4,4,6,1) 100%)',
        }}
      />

      {/* Ambient horizontal light veil */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-px transition-all duration-1000 ease-out ${
          reveal ? 'opacity-45 scale-x-100' : 'opacity-0 scale-x-0'
        }`}
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(0,229,255,0.55) 50%, transparent 100%)',
        }}
      />

      {/* Center crisp DAVIAN G logo revealed as the bats scatter */}
      <div
        className={`relative z-20 flex flex-col items-center justify-center px-6 text-center transition-all duration-1000 ease-out ${
          reveal ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 w-[360px] h-[360px] sm:w-[520px] sm:h-[520px] animate-intro-aura"
          style={{
            background:
              'radial-gradient(circle, rgba(0,229,255,0.22) 0%, rgba(56,189,248,0.08) 38%, rgba(4,4,6,0) 70%)',
          }}
        />

        <div className="relative">
          <DavianLogo logoUrl={logoUrl} size={isNarrow ? 116 : 152} />
        </div>

        <p
          className="relative mt-4 font-display text-3xl sm:text-5xl tracking-[0.28em] chrome-text"
          style={{ textShadow: '0 0 28px rgba(0,229,255,0.22)' }}
        >
          {brandName}
        </p>
        <p className="relative mt-1.5 text-[11px] sm:text-xs font-medium tracking-[0.28em] uppercase text-[#00E5FF]/78">
          Sonic Universe
        </p>
      </div>

      {/* Sculpted bat swarm bursting outward from behind/across the logo */}
      {!reducedMotion && (
        <div aria-hidden="true" className="absolute inset-0 z-30 pointer-events-none overflow-hidden">
          {bats.map((bat) => (
            <div
              key={bat.id}
              className="absolute left-1/2 top-1/2 will-change-transform"
              style={
                {
                  color:
                    bat.depth === 3
                      ? '#101826'
                      : bat.depth === 2
                        ? '#1C2A40'
                        : '#2E4361',
                  filter: 'drop-shadow(0 0 10px rgba(0,229,255,0.26))',
                  opacity: 0,
                  marginLeft: '-36px',
                  marginTop: '-16px',
                  ['--bat-sx' as string]: `${bat.startX}vw`,
                  ['--bat-sy' as string]: `${bat.startY}vh`,
                  ['--bat-ex' as string]: `${bat.endX}vw`,
                  ['--bat-ey' as string]: `${bat.endY}vh`,
                  ['--bat-rot' as string]: `${bat.rotation}deg`,
                  ['--bat-scale' as string]: `${bat.scale}`,
                  animation: `bat-swarm-fly ${bat.durationMs}ms cubic-bezier(0.22, 0.61, 0.36, 1) ${bat.delayMs}ms forwards`,
                } as React.CSSProperties
              }
            >
              <BatSilhouette flapMs={bat.flapMs} />
            </div>
          ))}
        </div>
      )}

      {/* Subtle Skip Intro button */}
      <button
        type="button"
        onClick={finishIntro}
        className="absolute bottom-6 right-6 sm:bottom-8 sm:right-8 z-40 min-h-[40px] px-4 py-2 text-xs font-medium tracking-wider text-[#9AA1AE] hover:text-[#E2E5EB] border border-white/10 hover:border-[#00E5FF]/50 bg-[#0B0C10]/80 transition-colors cursor-pointer"
      >
        Skip Intro
      </button>
    </div>
  );
}
