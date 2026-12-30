import { ExternalLink } from 'lucide-react';
import { useEffect, useState } from 'react';
import { TrackArtwork } from '../components/TrackArtwork';
import { DEFAULT_UPCOMING_COVERS } from '../data/seedCatalog';
import type { UpcomingRelease } from '../types';
import { calculateCountdown, sanitizeExternalUrl } from '../utils/catalogLogic';

interface UpcomingPageProps {
  releases: UpcomingRelease[];
}

function CountdownStrip({ releaseDate }: { releaseDate?: string }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!releaseDate) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [releaseDate]);

  const cd = calculateCountdown(releaseDate, now);

  if (!cd.isSet) {
    return (
      <p className="text-sm text-[#9AA1AE] py-3 border-y border-white/[0.08]">
        Release date to be announced
      </p>
    );
  }

  if (cd.isPast) {
    return (
      <p className="text-sm font-medium text-[#00E5FF] py-3 border-y border-white/[0.08]">
        Release time reached — streaming links updating
      </p>
    );
  }

  const cells = [
    { label: 'Days', value: String(cd.days).padStart(2, '0') },
    { label: 'Hours', value: String(cd.hours).padStart(2, '0') },
    { label: 'Minutes', value: String(cd.minutes).padStart(2, '0') },
    { label: 'Seconds', value: String(cd.seconds).padStart(2, '0') },
  ];

  return (
    <div className="grid grid-cols-4 gap-3 py-4 border-y border-white/[0.08]">
      {cells.map((cell) => (
        <div key={cell.label} className="text-center">
          <p className="font-mono tabular-nums text-2xl sm:text-3xl text-[#00E5FF] leading-none">
            {cell.value}
          </p>
          <p className="text-[11px] text-[#7D8594] mt-1.5">{cell.label}</p>
        </div>
      ))}
    </div>
  );
}

export function UpcomingPage({ releases }: UpcomingPageProps) {
  return (
    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-16 pb-10 sm:pb-12 animate-page-enter">
      <div className="max-w-2xl mb-8 sm:mb-14">
        <p className="text-xs tracking-[0.2em] text-[#FF3B5C] mb-2 sm:mb-3">On the Horizon</p>
        <h1 className="font-display text-4xl sm:text-6xl tracking-[0.06em] text-[#E2E5EB] mb-3 sm:mb-4">
          Upcoming Releases
        </h1>
        <p className="text-sm sm:text-base text-[#9AA1AE] leading-relaxed">
          Unreleased projects currently in motion. Official release dates, countdowns, and pre-save links appear here as soon as announced.
        </p>
      </div>

      {releases.length === 0 ? (
        <div className="py-20 text-center border border-white/[0.08] bg-[#0B0C10]">
          <p className="font-display text-2xl text-[#E2E5EB] mb-2">No upcoming drops scheduled</p>
          <p className="text-sm text-[#9AA1AE]">Check back soon for new announcements.</p>
        </div>
      ) : (
        <div className="space-y-10 sm:space-y-16">
          {releases.map((release, idx) => {
            const links = [
              { label: 'Pre-Save', url: sanitizeExternalUrl(release.preSaveUrl), primary: true },
              { label: 'Spotify', url: sanitizeExternalUrl(release.spotifyUrl), primary: false },
              { label: 'YouTube', url: sanitizeExternalUrl(release.youtubeUrl), primary: false },
              { label: 'Apple Music', url: sanitizeExternalUrl(release.appleMusicUrl), primary: false },
            ].filter((l) => Boolean(l.url));

            const formattedDate = release.releaseDate
              ? (() => {
                  const d = new Date(release.releaseDate);
                  return Number.isNaN(d.getTime())
                    ? ''
                    : d.toLocaleString(undefined, {
                        dateStyle: 'long',
                        timeStyle: 'short',
                      });
                })()
              : '';

            return (
              <article
                key={release.id}
                className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-12 items-stretch pb-10 sm:pb-16 border-b border-white/[0.08] last:border-none"
              >
                <div className={`lg:col-span-6 ${idx % 2 === 1 ? 'lg:order-2' : ''}`}>
                  <div className="relative aspect-[4/3] sm:aspect-square w-full overflow-hidden bg-[#040406] border border-white/[0.08]">
                    <TrackArtwork
                      title={release.title}
                      coverUrl={
                        !release.coverUrl || release.coverUrl.startsWith('/src/assets/images/upcoming_')
                          ? DEFAULT_UPCOMING_COVERS[release.id] || release.coverUrl
                          : release.coverUrl
                      }
                      variant={idx % 2 === 0 ? 'prism' : 'eclipse'}
                      index={idx}
                      aspectClassName="aspect-[4/3] sm:aspect-square"
                      className="contrast-[1.12] brightness-[0.88] saturate-[0.88]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#0B0C10]/65 via-[#00E5FF]/22 to-[#818CF8]/35 mix-blend-color opacity-70"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0C10]/80 via-transparent to-[#040406]/40"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-[#00E5FF]/15"
                    />
                  </div>
                </div>

                <div className={`lg:col-span-6 flex flex-col justify-center space-y-4 sm:space-y-6 ${idx % 2 === 1 ? 'lg:order-1' : ''}`}>
                  <div>
                    <p className="text-xs text-[#FF3B5C] mb-1.5 sm:mb-2">
                      {release.label || 'Coming Soon'}
                      {formattedDate ? ` · ${formattedDate}` : ''}
                    </p>
                    <h2 className="font-display text-4xl sm:text-6xl tracking-[0.08em] text-[#E2E5EB]">
                      {release.title}
                    </h2>
                  </div>

                  {release.description && (
                    <p className="text-sm sm:text-base text-[#9AA1AE] leading-relaxed max-w-lg">
                      {release.description}
                    </p>
                  )}

                  <CountdownStrip releaseDate={release.releaseDate} />

                  {links.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
                      {links.map((link) => (
                        <a
                          key={link.label}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`inline-flex items-center justify-center gap-2 flex-1 sm:flex-none min-h-[44px] px-5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                            link.primary
                              ? 'bg-[#00E5FF] text-[#040406] hover:bg-[#38BDF8]'
                              : 'border border-white/[0.14] text-[#E2E5EB] hover:border-[#00E5FF] hover:text-[#00E5FF]'
                          }`}
                        >
                          {link.label}
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#7D8594]">
                      Pre-save and streaming links will activate prior to release.
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
