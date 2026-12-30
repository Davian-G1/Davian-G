import { ArrowRight, Play } from 'lucide-react';
import { DavianLogo } from '../components/DavianLogo';
import { ReleasePlatformLinks } from '../components/ReleasePlatformLinks';
import { TrackArtwork } from '../components/TrackArtwork';
import {
  DEFAULT_TRACK_APPLE_URLS,
  DEFAULT_TRACK_COVERS,
  DEFAULT_TRACK_PREVIEWS,
  DEFAULT_TRACK_SPOTIFY_URLS,
  DEFAULT_UPCOMING_COVERS,
} from '../data/seedCatalog';
import type {
  PlayableItem,
  ReleasedTrack,
  SiteSettings,
  StoreProduct,
  UpcomingRelease,
} from '../types';
import { formatCurrency, sortReleasesLatestFirst } from '../utils/catalogLogic';

interface HomePageProps {
  settings: SiteSettings;
  upcomingReleases: UpcomingRelease[];
  releasedMusic: ReleasedTrack[];
  products: StoreProduct[];
  onNavigate: (path: string) => void;
  onPlay: (item: PlayableItem) => void;
  onAddToCart: (product: StoreProduct) => void;
}

const WAVE_BARS = [24, 48, 72, 40, 88, 56, 36, 92, 64, 42, 78, 30, 62, 84, 46, 28, 70, 52, 80, 38, 60, 44, 74, 34];

export function HomePage({
  settings,
  upcomingReleases,
  releasedMusic,
  products,
  onNavigate,
  onPlay,
  onAddToCart,
}: HomePageProps) {
  const displayTracks = sortReleasesLatestFirst(releasedMusic).slice(0, 3);
  const previewUpcoming = upcomingReleases.slice(0, 2);
  const featuredPacks = products.filter((p) => p.featured).slice(0, 2);
  const displayPacks = featuredPacks.length > 0 ? featuredPacks : products.slice(0, 2);

  return (
    <div className="animate-page-enter">
      {/* FULL-SCREEN CINEMATIC HERO */}
      <section className="relative h-[calc(100dvh-3.5rem)] sm:h-[calc(100dvh-4rem)] min-h-0 flex items-center justify-center overflow-hidden">
        {/* Atmospheric backdrop with subtle slow drift */}
        <div aria-hidden="true" className="absolute inset-0 z-0 overflow-hidden">
          <img
            src="/assets/davian-hero-logo-bg.jpg"
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-80 animate-subtle-drift"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#040406] via-[#040406]/48 to-[#040406]/42" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#040406]/82 via-transparent to-[#040406]/70" />
          <div className="absolute inset-0 hero-spotlight" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto w-full h-full px-4 sm:px-6 py-3 sm:py-6 flex flex-col items-center justify-center gap-2 sm:gap-4 text-center">
          {settings.logoUrl ? (
            <>
              <div className="opacity-95 shrink-0 [@media(max-height:430px)]:hidden">
                <DavianLogo logoUrl={settings.logoUrl} size={72} />
              </div>
              <h1
                className="font-display font-bold tracking-[0.14em] chrome-text leading-[0.94]"
                style={{ fontSize: 'clamp(2.4rem, 9dvh, 6.8rem)', textWrap: 'balance' }}
              >
                {settings.brandName || 'DAVIAN G'}
              </h1>
            </>
          ) : (
            <h1 className="flex items-center justify-center shrink-0">
              <span className="sr-only">{settings.brandName || 'DAVIAN G'}</span>
              <img
                src="/assets/davian-logo-full-cyber.png"
                alt={settings.brandName || 'DAVIAN G'}
                className="h-[clamp(96px,29dvh,300px)] w-auto max-w-[78vw] object-contain select-none drop-shadow-[0_0_28px_rgba(0,229,255,0.22)]"
              />
            </h1>
          )}

          <p
            className="text-[#E2E5EB] tracking-wide max-w-2xl leading-snug"
            style={{ fontSize: 'clamp(0.9rem, 2.4dvh, 1.25rem)' }}
          >
            {settings.tagline || 'Welcome to the sonic universe of Davian G'}
          </p>

          <p className="text-[11px] sm:text-xs font-medium tracking-[0.16em] text-[#9AA1AE] max-w-xl leading-snug [@media(max-height:430px)]:hidden">
            {settings.heroSubtitle &&
            settings.heroSubtitle !==
              'Independent music producer and artist crafting atmospheric rhythms, dynamic melodies, and precision-engineered sound design.' &&
            settings.heroSubtitle !== 'Trap | Reggaeton | Cinematic | Orchestra'
              ? settings.heroSubtitle
              : 'Trap | Drill | Cinematic | freestyle'}
          </p>

          {/* Primary & secondary CTAs */}
          <div className="flex flex-row flex-wrap items-center justify-center gap-2 sm:gap-4 pt-1 sm:pt-2 w-full shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/releases')}
              className="min-h-[42px] sm:min-h-[44px] px-4 sm:px-7 py-2 sm:py-2.5 bg-[#00E5FF] text-[#040406] text-xs sm:text-sm font-semibold hover:bg-[#38BDF8] transition-colors whitespace-nowrap cursor-pointer"
            >
              Discover Music
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/store')}
              className="min-h-[42px] sm:min-h-[44px] px-4 sm:px-7 py-2 sm:py-2.5 border border-white/20 text-[#E2E5EB] text-xs sm:text-sm font-medium hover:border-[#00E5FF] hover:text-[#00E5FF] transition-colors whitespace-nowrap cursor-pointer"
            >
              Explore Sound Packs
            </button>
          </div>

          {/* Subtle animated cyan / sky-blue / indigo soundwave visualizer */}
          <div
            aria-hidden="true"
            className="flex items-end justify-center gap-[4px] sm:gap-[5px] h-6 sm:h-9 pt-0.5 sm:pt-1 opacity-75 shrink-0 [@media(max-height:430px)]:hidden"
          >
            {WAVE_BARS.map((h, i) => (
              <span
                key={i}
                className="w-[2px] origin-bottom"
                style={{
                  height: `${h}%`,
                  backgroundColor:
                    i % 3 === 0 ? '#00E5FF' : i % 3 === 1 ? '#38BDF8' : '#818CF8',
                  opacity: i % 3 === 2 ? 0.55 : 0.72,
                  animation: `soundwave-bar ${1.2 + (i % 5) * 0.25}s ease-in-out ${i * 0.06}s infinite`,
                }}
              />
            ))}
          </div>
        </div>
      </section>

      {/* UPCOMING RELEASES PREVIEW */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-24 pb-6 sm:pb-16">
        <div className="flex items-end justify-between gap-3 pb-3 sm:pb-6 border-b border-white/[0.08] mb-4 sm:mb-10">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs tracking-[0.2em] text-[#FF3B5C] mb-0.5 sm:mb-2">Next Chapters</p>
            <h2 className="font-display text-2xl sm:text-4xl tracking-[0.06em] text-[#E2E5EB]">
              Upcoming Releases
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/upcoming')}
            className="inline-flex items-center gap-1.5 sm:gap-2 py-1 sm:py-0 text-xs sm:text-sm text-[#9AA1AE] hover:text-[#00E5FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="sm:hidden">View All</span>
            <span className="hidden sm:inline">View All Upcoming</span>
            <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-8">
          {previewUpcoming.map((item) => {
            const isLegacyPlaceholder =
              !item.coverUrl || item.coverUrl.startsWith('/src/assets/images/upcoming_');
            const coverUrl = isLegacyPlaceholder
              ? DEFAULT_UPCOMING_COVERS[item.id] || item.coverUrl
              : item.coverUrl;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate('/upcoming')}
                className="group text-left bg-[#0B0C10] border border-white/[0.08] hover:border-[#00E5FF]/50 transition-colors overflow-hidden cursor-pointer min-w-0"
              >
                <div className="relative aspect-[4/3] sm:aspect-[16/10] w-full overflow-hidden bg-[#040406]">
                  {coverUrl && (
                    <img
                      src={coverUrl}
                      alt={`${item.title} artwork`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-center contrast-[1.12] brightness-[0.88] saturate-[0.88] transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#0B0C10]/70 via-[#00E5FF]/22 to-[#818CF8]/35 mix-blend-color opacity-70 transition-opacity duration-500 group-hover:opacity-50"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0C10] via-[#040406]/10 to-[#040406]/45"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-[#00E5FF]/15 group-hover:ring-[#00E5FF]/35 transition-colors"
                  />
                </div>
                <div className="p-2.5 sm:p-6 flex items-baseline justify-between gap-2 sm:gap-4">
                  <div className="min-w-0">
                    <p className="text-[10px] sm:text-xs text-[#FF3B5C] mb-0.5 sm:mb-1 truncate">{item.label || 'Coming Soon'}</p>
                    <h3 className="font-display text-lg sm:text-3xl tracking-[0.06em] sm:tracking-[0.08em] text-[#E2E5EB] truncate">
                      {item.title}
                    </h3>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#9AA1AE] group-hover:text-[#00E5FF] group-hover:translate-x-0.5 transition-all shrink-0" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* FEATURED RELEASED MUSIC */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 pb-5 sm:pb-6 border-b border-white/[0.08] mb-7 sm:mb-10">
          <div>
            <p className="text-xs tracking-[0.2em] text-[#38BDF8] mb-1.5 sm:mb-2">Catalogue</p>
            <h2 className="font-display text-3xl sm:text-4xl tracking-[0.06em] text-[#E2E5EB]">
              Featured Releases
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/releases')}
            className="inline-flex items-center gap-2 py-2 sm:py-0 text-sm text-[#9AA1AE] hover:text-[#00E5FF] transition-colors whitespace-nowrap cursor-pointer w-fit"
          >
            All {releasedMusic.length} Releases
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-6">
          {displayTracks.map((track, idx) => {
            const coverUrl = track.coverUrl || DEFAULT_TRACK_COVERS[track.id] || '';
            const previewUrl = track.previewAudioUrl || DEFAULT_TRACK_PREVIEWS[track.id] || '';
            const spotifyUrl = track.spotifyUrl || DEFAULT_TRACK_SPOTIFY_URLS[track.id] || '';
            const appleUrl = track.appleMusicUrl || DEFAULT_TRACK_APPLE_URLS[track.id] || '';
            const externalUrl = spotifyUrl || appleUrl || track.smartLinkUrl || track.youtubeUrl;
            const externalLabel = spotifyUrl ? 'Spotify' : appleUrl ? 'Apple Music' : track.youtubeUrl ? 'YouTube' : 'Listen';
            return (
              <div
                key={track.id}
                className="group bg-[#0B0C10] border border-white/[0.08] hover:border-[#00E5FF]/50 transition-colors flex flex-col"
              >
                <div className="relative overflow-hidden">
                  <TrackArtwork
                    title={track.title}
                    coverUrl={coverUrl}
                    variant={track.artworkVariant}
                    index={idx}
                    className="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onPlay({
                        id: track.id,
                        title: track.title,
                        subtitle: track.artist,
                        audioUrl: previewUrl,
                        coverUrl,
                        externalUrl,
                        externalLabel,
                        artworkVariant: track.artworkVariant,
                      })
                    }
                    aria-label={`Play or open ${track.title}`}
                    className="absolute bottom-2.5 right-2.5 sm:bottom-4 sm:right-4 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-[#00E5FF] text-[#040406] hover:bg-[#38BDF8] flex items-center justify-center opacity-95 transition-transform duration-200 group-hover:scale-105 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 ml-0.5" />
                  </button>
                </div>
                <div className="p-2.5 sm:p-5 flex-1 flex flex-col justify-between gap-2.5 sm:gap-3">
                  <div className="flex items-baseline justify-between gap-2 sm:gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-lg sm:text-2xl tracking-[0.06em] text-[#E2E5EB] truncate">
                        {track.title}
                      </h3>
                      <p className="text-[11px] sm:text-xs text-[#9AA1AE] mt-0.5 truncate">{track.artist}</p>
                    </div>
                    <span className="font-mono text-[10px] sm:text-[11px] text-[#7D8594] tabular-nums shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <ReleasePlatformLinks track={track} compact />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* FEATURED SOUND PACKS */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-10 sm:pt-16 pb-6 sm:pb-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 pb-5 sm:pb-6 border-b border-white/[0.08] mb-7 sm:mb-10">
          <div>
            <p className="text-xs tracking-[0.2em] text-[#38BDF8] mb-1.5 sm:mb-2">
              {displayPacks.length > 0 && displayPacks.every((p) => !p.available)
                ? 'Production Tools · Coming Soon'
                : 'Production Tools'}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl tracking-[0.06em] text-[#E2E5EB]">
              Sound Packs
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/store')}
            className="inline-flex items-center gap-2 py-2 sm:py-0 text-sm text-[#9AA1AE] hover:text-[#00E5FF] transition-colors whitespace-nowrap cursor-pointer w-fit"
          >
            Enter Store
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-8">
          {displayPacks.map((pack) => (
            <div
              key={pack.id}
              className="group bg-[#0B0C10] border border-white/[0.08] hover:border-[#00E5FF]/50 transition-colors flex flex-col sm:flex-row items-stretch min-w-0"
            >
              <button
                type="button"
                onClick={() => onNavigate(`/store/${pack.slug}`)}
                className="relative aspect-[16/10] sm:aspect-square sm:w-52 shrink-0 overflow-hidden bg-[#06070A] cursor-pointer"
                aria-label={`View ${pack.title}`}
              >
                {pack.coverUrl && (
                  <img
                    src={pack.coverUrl}
                    alt={`${pack.title} cover`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                )}
              </button>
              <div className="p-4 sm:p-6 flex flex-col justify-between flex-1 min-w-0 gap-4">
                <div>
                  <p className="text-xs text-[#9AA1AE] mb-1.5">
                    {pack.category}
                    {pack.sampleCount ? ` · ${pack.sampleCount} sounds` : ''}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/store/${pack.slug}`)}
                    className="text-left font-display text-2xl tracking-[0.06em] text-[#E2E5EB] hover:text-[#00E5FF] transition-colors cursor-pointer"
                  >
                    {pack.title}
                  </button>
                  <p className="text-xs text-[#9AA1AE] mt-2 leading-relaxed">
                    {pack.shortDescription}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/[0.08]">
                  {pack.available ? (
                    <span className="font-mono tabular-nums text-base text-[#E2E5EB]">
                      {formatCurrency(pack.priceUsd)}
                    </span>
                  ) : (
                    <span className="font-mono text-xs tracking-[0.14em] uppercase text-[#38BDF8]">
                      Coming Soon
                    </span>
                  )}
                  <div className="flex items-center gap-2">
                    {pack.previewAudioUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          onPlay({
                            id: pack.id,
                            title: pack.title,
                            subtitle: `${pack.category} · Audio Demo`,
                            audioUrl: pack.previewAudioUrl,
                            coverUrl: pack.coverUrl,
                          })
                        }
                        aria-label={`Preview ${pack.title}`}
                        className="min-h-[40px] px-3.5 py-2 text-xs text-[#E2E5EB] border border-white/[0.14] hover:border-[#00E5FF] hover:text-[#00E5FF] transition-colors cursor-pointer"
                      >
                        Preview
                      </button>
                    )}
                    {pack.available ? (
                      <button
                        type="button"
                        onClick={() => onAddToCart(pack)}
                        className="min-h-[40px] px-4 py-2 text-xs font-semibold bg-[#00E5FF] text-[#040406] hover:bg-[#38BDF8] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Add to Cart
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onNavigate(`/store/${pack.slug}`)}
                        className="min-h-[40px] px-4 py-2 text-xs text-[#9AA1AE] border border-white/[0.12] hover:border-[#00E5FF]/60 hover:text-[#00E5FF] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Details
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
