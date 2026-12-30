import { Play, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ReleasePlatformLinks } from '../components/ReleasePlatformLinks';
import { TrackArtwork } from '../components/TrackArtwork';
import {
  DEFAULT_TRACK_APPLE_URLS,
  DEFAULT_TRACK_COVERS,
  DEFAULT_TRACK_PREVIEWS,
  DEFAULT_TRACK_SPOTIFY_URLS,
} from '../data/seedCatalog';
import type { PlayableItem, ReleasedTrack } from '../types';
import { sanitizeExternalUrl, sortReleasesLatestFirst } from '../utils/catalogLogic';

interface ReleasesPageProps {
  tracks: ReleasedTrack[];
  onPlay: (item: PlayableItem) => void;
}

export function ReleasesPage({ tracks, onPlay }: ReleasesPageProps) {
  const [search, setSearch] = useState('');

  const orderedTracks = useMemo(() => sortReleasesLatestFirst(tracks), [tracks]);

  const rankById = useMemo(() => {
    const map = new Map<string, number>();
    orderedTracks.forEach((t, idx) => map.set(t.id, idx + 1));
    return map;
  }, [orderedTracks]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orderedTracks.filter((t) =>
      !q
        ? true
        : t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          (t.genre || '').toLowerCase().includes(q)
    );
  }, [orderedTracks, search]);

  return (
    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-16 pb-10 sm:pb-12 animate-page-enter">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6 pb-6 sm:pb-8 border-b border-white/[0.08] mb-6 sm:mb-12">
        <div className="max-w-2xl">
          <p className="text-xs tracking-[0.2em] text-[#38BDF8] mb-2 sm:mb-3">
            Discography · {tracks.length} tracks
          </p>
          <h1 className="font-display text-4xl sm:text-6xl tracking-[0.06em] text-[#E2E5EB] mb-2 sm:mb-3">
            Released Music
          </h1>
          <p className="text-sm sm:text-base text-[#9AA1AE]">
            Official catalogue of released singles and instrumentals from Davian G.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#7D8594] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter tracks..."
            aria-label="Filter released tracks"
            className="w-full pl-10 pr-4 py-3 sm:py-2.5 bg-[#0B0C10] border border-white/[0.1] focus:border-[#00E5FF] outline-none text-base sm:text-sm text-[#E2E5EB] placeholder:text-[#7D8594]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-20 text-center border border-white/[0.08] bg-[#0B0C10]">
          <p className="font-display text-2xl text-[#E2E5EB] mb-2">No tracks match “{search}”</p>
          <button
            type="button"
            onClick={() => setSearch('')}
            className="mt-3 px-5 py-2 text-xs border border-white/[0.14] text-[#E2E5EB] hover:border-[#00E5FF] hover:text-[#00E5FF] transition-colors cursor-pointer"
          >
            Clear filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-6">
          {filtered.map((track, idx) => {
            const coverUrl = track.coverUrl || DEFAULT_TRACK_COVERS[track.id] || '';
            const previewUrl = track.previewAudioUrl || DEFAULT_TRACK_PREVIEWS[track.id] || '';
            const spotifyUrl = track.spotifyUrl || DEFAULT_TRACK_SPOTIFY_URLS[track.id] || '';
            const appleUrl = track.appleMusicUrl || DEFAULT_TRACK_APPLE_URLS[track.id] || '';
            const primaryExternal =
              [
                { label: 'Spotify', url: sanitizeExternalUrl(spotifyUrl) },
                { label: 'Apple Music', url: sanitizeExternalUrl(appleUrl) },
                { label: 'YouTube', url: sanitizeExternalUrl(track.youtubeUrl) },
                { label: 'SoundCloud', url: sanitizeExternalUrl(track.soundcloudUrl) },
                { label: 'Listen', url: sanitizeExternalUrl(track.smartLinkUrl) },
              ].find((l) => Boolean(l.url));

            return (
              <article
                key={track.id}
                data-testid={`track-card-${track.id}`}
                className="group bg-[#0B0C10] border border-white/[0.08] hover:border-[#00E5FF]/50 transition-colors flex flex-col"
              >
                <div className="relative overflow-hidden">
                  <TrackArtwork
                    title={track.title}
                    coverUrl={coverUrl}
                    variant={track.artworkVariant}
                    index={(rankById.get(track.id) ?? idx + 1) - 1}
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
                        externalUrl: primaryExternal?.url,
                        externalLabel: primaryExternal?.label,
                        artworkVariant: track.artworkVariant,
                      })
                    }
                    aria-label={`Play preview of ${track.title}`}
                    className="absolute bottom-2.5 right-2.5 sm:bottom-3.5 sm:right-3.5 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#00E5FF] text-[#040406] hover:bg-[#38BDF8] flex items-center justify-center transition-transform duration-200 group-hover:scale-105 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 ml-0.5" />
                  </button>
                </div>

                <div className="p-2.5 sm:p-4 flex-1 flex flex-col justify-between gap-2.5 sm:gap-3">
                  <div>
                    <div className="flex items-baseline justify-between gap-1.5 sm:gap-2">
                      <h2 className="font-display text-lg sm:text-2xl tracking-[0.05em] text-[#E2E5EB] truncate">
                        {track.title}
                      </h2>
                      <span className="font-mono text-[10px] sm:text-[11px] text-[#7D8594] tabular-nums shrink-0">
                        {String(rankById.get(track.id) ?? idx + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <p className="text-[11px] sm:text-xs text-[#9AA1AE] mt-0.5 truncate">
                      {track.artist}
                      {track.genre ? ` · ${track.genre}` : ''}
                      {track.releaseDate ? ` · ${track.releaseDate}` : ''}
                    </p>
                    {track.description && (
                      <p className="hidden sm:block text-xs text-[#7D8594] mt-2 line-clamp-2 leading-relaxed">
                        {track.description}
                      </p>
                    )}
                  </div>

                  <ReleasePlatformLinks track={track} compact />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
