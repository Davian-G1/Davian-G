import { useState } from 'react';
import { sanitizeExternalUrl } from '../utils/catalogLogic';

interface TrackArtworkProps {
  title: string;
  variant?: string;
  coverUrl?: string;
  index?: number;
  className?: string;
  aspectClassName?: string;
}

function ProceduralSvgArt({ variant = 'prism', index = 0 }: { variant?: string; index?: number }) {
  const num = String(index + 1).padStart(2, '0');
  const gradId = `artGrad-${variant}-${index}`;
  const isEmber = variant === 'eclipse' || variant === 'pulse' || index % 5 === 4;
  const accent = isEmber ? '#FF3B5C' : '#00E5FF';
  const secondary = isEmber ? '#38BDF8' : '#38BDF8';

  return (
    <div className="relative w-full h-full bg-[#06070A] overflow-hidden select-none">
      <svg viewBox="0 0 400 400" className="w-full h-full" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <radialGradient id={gradId} cx="50%" cy="42%" r="68%">
            <stop offset="0%" stopColor={isEmber ? '#1A0C12' : '#121620'} />
            <stop offset="52%" stopColor="#090B10" />
            <stop offset="100%" stopColor="#050609" />
          </radialGradient>
          <linearGradient id={`${gradId}-stroke`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.9" />
            <stop offset="52%" stopColor="#64748B" stopOpacity="0.48" />
            <stop offset="100%" stopColor={secondary} stopOpacity="0.72" />
          </linearGradient>
        </defs>
        <rect width="400" height="400" fill={`url(#${gradId})`} />

        {variant === 'prism' && (
          <>
            <polygon points="200,56 320,280 80,280" fill="none" stroke={`url(#${gradId}-stroke)`} strokeWidth="1.6" />
            <polygon points="200,104 282,258 118,258" fill="#08090E" stroke="#64748B" strokeOpacity="0.5" strokeWidth="1" />
            <line x1="200" y1="56" x2="200" y2="280" stroke={accent} strokeWidth="0.85" strokeOpacity="0.55" />
          </>
        )}
        {variant === 'eclipse' && (
          <>
            <circle cx="200" cy="186" r="96" fill="none" stroke={`url(#${gradId}-stroke)`} strokeWidth="2.1" />
            <circle cx="200" cy="186" r="88" fill="#050609" />
            <circle cx="212" cy="186" r="84" fill="#121620" opacity="0.6" />
            <line x1="60" y1="296" x2="340" y2="296" stroke="#64748B" strokeOpacity="0.45" strokeWidth="1" />
          </>
        )}
        {variant === 'waves' && (
          <>
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <path
                key={i}
                d={`M 20 ${130 + i * 24} Q 120 ${80 + i * 24}, 200 ${130 + i * 24} T 380 ${130 + i * 24}`}
                fill="none"
                stroke={i === 3 ? accent : i % 2 === 0 ? `url(#${gradId}-stroke)` : '#818CF8'}
                strokeWidth={i === 3 ? '1.9' : '0.95'}
                strokeOpacity={i === 3 ? 0.85 : 0.28 + (i % 3) * 0.16}
              />
            ))}
          </>
        )}
        {variant === 'monolith' && (
          <>
            <rect x="148" y="64" width="104" height="220" fill="#06070A" stroke={`url(#${gradId}-stroke)`} strokeWidth="1.5" />
            <rect x="172" y="96" width="56" height="156" fill="#090B10" stroke="#64748B" strokeOpacity="0.5" strokeWidth="0.9" />
            <line x1="40" y1="284" x2="360" y2="284" stroke={accent} strokeOpacity="0.55" strokeWidth="1" />
          </>
        )}
        {variant === 'grid' && (
          <>
            {[80, 140, 200, 260, 320].map((pos) => (
              <g key={pos}>
                <line x1={pos} y1="60" x2={pos} y2="300" stroke="#64748B" strokeOpacity="0.32" strokeWidth="0.8" />
                <line x1="60" y1={pos - 20} x2="340" y2={pos - 20} stroke="#64748B" strokeOpacity="0.32" strokeWidth="0.8" />
              </g>
            ))}
            <rect x="140" y="120" width="120" height="120" fill="none" stroke={`url(#${gradId}-stroke)`} strokeWidth="2" />
          </>
        )}
        {variant === 'horizon' && (
          <>
            <circle cx="200" cy="180" r="76" fill="none" stroke={`url(#${gradId}-stroke)`} strokeWidth="1.4" />
            <rect x="0" y="196" width="400" height="204" fill="#050609" fillOpacity="0.92" />
            {[0, 1, 2, 3, 4].map((i) => (
              <line
                key={i}
                x1={60 + i * 24}
                y1={214 + i * 18}
                x2={340 - i * 24}
                y2={214 + i * 18}
                stroke={i === 0 ? accent : '#64748B'}
                strokeWidth="1"
                strokeOpacity={0.72 - i * 0.12}
              />
            ))}
          </>
        )}
        {variant === 'rings' && (
          <>
            {[40, 72, 104, 136].map((r, i) => (
              <circle
                key={r}
                cx="200"
                cy="186"
                r={r}
                fill="none"
                stroke={i === 1 ? accent : `url(#${gradId}-stroke)`}
                strokeWidth={i === 1 ? '1.9' : '0.95'}
                strokeOpacity={0.82 - i * 0.15}
              />
            ))}
          </>
        )}
        {variant === 'diagonal' && (
          <>
            {[-40, 40, 120, 200, 280].map((x) => (
              <line key={x} x1={x} y1="340" x2={x + 150} y2="40" stroke="#64748B" strokeWidth="1" strokeOpacity="0.34" />
            ))}
            <circle cx="200" cy="190" r="68" fill="#07080D" stroke={`url(#${gradId}-stroke)`} strokeWidth="1.7" />
          </>
        )}
        {variant === 'pulse' && (
          <>
            <polyline
              points="36,192 118,192 146,120 176,262 204,96 232,248 258,158 286,192 364,192"
              fill="none"
              stroke={`url(#${gradId}-stroke)`}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </>
        )}
        {/* Minimal top archival index — keeps bottom-right clear for play control */}
        <text x="28" y="42" fill="#9AA1AE" fontFamily="JetBrains Mono, monospace" fontSize="13" letterSpacing="2">
          {`NO. ${num}`}
        </text>
        <text x="372" y="42" fill="#E2E5EB" textAnchor="end" fontFamily="Antonio, sans-serif" fontSize="14" letterSpacing="3">
          DAVIAN G
        </text>
      </svg>
    </div>
  );
}

export function TrackArtwork({
  title,
  variant,
  coverUrl,
  index = 0,
  className = '',
  aspectClassName = 'aspect-square',
}: TrackArtworkProps) {
  const [failed, setFailed] = useState(false);
  const safeUrl = sanitizeExternalUrl(coverUrl);

  return (
    <div className={`relative ${aspectClassName} w-full overflow-hidden bg-[#06070A] ${className}`}>
      {safeUrl && !failed ? (
        <img
          src={safeUrl}
          alt={`${title} cover artwork`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <ProceduralSvgArt variant={variant} index={index} />
      )}
    </div>
  );
}
