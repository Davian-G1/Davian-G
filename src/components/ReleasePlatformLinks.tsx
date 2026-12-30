import { MoreHorizontal } from 'lucide-react';
import { DEFAULT_TRACK_APPLE_URLS, DEFAULT_TRACK_SPOTIFY_URLS } from '../data/seedCatalog';
import type { ReleasedTrack } from '../types';
import { sanitizeExternalUrl } from '../utils/catalogLogic';

const ARTIST_SPOTIFY_URL = 'https://open.spotify.com/artist/4rHtfPh2FfqAsYxA601mxL';
const ARTIST_YOUTUBE_URL = 'https://www.youtube.com/@DavianG';

interface ReleasePlatformLinksProps {
  track: ReleasedTrack;
  compact?: boolean;
}

function SpotifyIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm4.586 14.424a.623.623 0 0 1-.857.207c-2.348-1.435-5.304-1.76-8.785-.964a.622.622 0 1 1-.277-1.215c3.809-.87 7.076-.496 9.712 1.115a.623.623 0 0 1 .207.857zm1.223-2.722a.78.78 0 0 1-1.072.257c-2.687-1.652-6.785-2.131-9.965-1.166a.78.78 0 0 1-.973-.519.781.781 0 0 1 .52-.972c3.632-1.102 8.147-.568 11.234 1.328a.78.78 0 0 1 .256 1.072zm.105-2.835C14.692 8.95 9.375 8.775 6.297 9.71a.935.935 0 1 1-.543-1.79c3.532-1.072 9.404-.865 13.115 1.338a.935.935 0 0 1-.955 1.609z" />
    </svg>
  );
}

function AppleMusicIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M19.5 3.1a.75.75 0 0 0-.62-.15l-9.5 2a.75.75 0 0 0-.6.73v10.05a3.25 3.25 0 1 0 1.5 2.74V9.36l8-1.68v6.55a3.25 3.25 0 1 0 1.5 2.74V3.68a.75.75 0 0 0-.28-.58z" />
    </svg>
  );
}

function YouTubeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M21.582 6.186a2.506 2.506 0 0 0-1.768-1.768C18.254 4 12 4 12 4s-6.254 0-7.814.418A2.506 2.506 0 0 0 2.418 6.186C2 7.746 2 12 2 12s0 4.254.418 5.814a2.506 2.506 0 0 0 1.768 1.768C5.746 20 12 20 12 20s6.254 0 7.814-.418a2.506 2.506 0 0 0 1.768-1.768C22 16.254 22 12 22 12s0-4.254-.418-5.814zM10 15.464V8.536L16 12l-6 3.464z" />
    </svg>
  );
}

export function ReleasePlatformLinks({ track, compact = false }: ReleasePlatformLinksProps) {
  const smartUrl = sanitizeExternalUrl(track.smartLinkUrl);
  const resolvedSpotify = sanitizeExternalUrl(track.spotifyUrl || DEFAULT_TRACK_SPOTIFY_URLS[track.id]);
  const resolvedApple = sanitizeExternalUrl(track.appleMusicUrl || DEFAULT_TRACK_APPLE_URLS[track.id]);
  const spotifyUrl = resolvedSpotify || smartUrl || ARTIST_SPOTIFY_URL;
  const appleUrl = resolvedApple || smartUrl;
  const youtubeUrl = sanitizeExternalUrl(track.youtubeUrl) || smartUrl || ARTIST_YOUTUBE_URL;
  const moreUrl =
    smartUrl ||
    sanitizeExternalUrl(track.soundcloudUrl) ||
    resolvedSpotify ||
    sanitizeExternalUrl(track.youtubeUrl) ||
    '';

  const btnSize = compact ? 'w-7 h-7 sm:w-8 sm:h-8' : 'w-8 h-8 sm:w-9 sm:h-9';
  const iconSize = compact ? 'w-[15px] h-[15px] sm:w-4 sm:h-4' : 'w-4 h-4 sm:w-[18px] sm:h-[18px]';

  return (
    <div className="flex items-center justify-between gap-1.5 pt-2.5 sm:pt-3 border-t border-white/[0.08]">
      <div className="flex items-center gap-0.5 sm:gap-1.5">
        <a
          href={spotifyUrl}
          target="_blank"
          rel="noopener noreferrer"
          title="Listen on Spotify"
          aria-label={`Listen to ${track.title} on Spotify`}
          className={`${btnSize} inline-flex items-center justify-center rounded-full text-[#9AA1AE] hover:text-[#1DB954] hover:bg-[#1DB954]/10 transition-colors shrink-0`}
        >
          <SpotifyIcon className={iconSize} />
        </a>

        {appleUrl ? (
          <a
            href={appleUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Listen on Apple Music"
            aria-label={`Listen to ${track.title} on Apple Music`}
            className={`${btnSize} inline-flex items-center justify-center rounded-full text-[#9AA1AE] hover:text-[#FA2D48] hover:bg-[#FA2D48]/10 transition-colors shrink-0`}
          >
            <AppleMusicIcon className={iconSize} />
          </a>
        ) : (
          <span
            title="Apple Music link coming soon"
            aria-label={`Apple Music link unavailable for ${track.title}`}
            aria-disabled="true"
            className={`${btnSize} inline-flex items-center justify-center rounded-full text-[#7D8594]/35 shrink-0`}
          >
            <AppleMusicIcon className={iconSize} />
          </span>
        )}

        <a
          href={youtubeUrl}
          target="_blank"
          rel="noopener noreferrer"
          title="Watch on YouTube"
          aria-label={`Watch ${track.title} on YouTube`}
          className={`${btnSize} inline-flex items-center justify-center rounded-full text-[#9AA1AE] hover:text-[#FF3B5C] hover:bg-[#FF3B5C]/10 transition-colors shrink-0`}
        >
          <YouTubeIcon className={iconSize} />
        </a>
      </div>

      {moreUrl ? (
        <a
          href={moreUrl}
          target="_blank"
          rel="noopener noreferrer"
          title="More platforms"
          aria-label={`More platforms for ${track.title}`}
          className="inline-flex items-center gap-1 py-1 px-1.5 sm:px-2 text-[10px] sm:text-xs font-medium text-[#9AA1AE] hover:text-[#00E5FF] transition-colors whitespace-nowrap shrink-0"
        >
          <span>More</span>
          <MoreHorizontal className="w-3.5 h-3.5" />
        </a>
      ) : (
        <span
          aria-disabled="true"
          className="inline-flex items-center gap-1 py-1 px-1.5 sm:px-2 text-[10px] sm:text-xs font-medium text-[#7D8594]/35 whitespace-nowrap shrink-0"
        >
          <span>More</span>
          <MoreHorizontal className="w-3.5 h-3.5" />
        </span>
      )}
    </div>
  );
}
