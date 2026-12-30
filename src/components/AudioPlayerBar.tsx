import { ExternalLink, Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { PlayableItem } from '../types';
import { formatDuration, sanitizeExternalUrl } from '../utils/catalogLogic';
import { TrackArtwork } from './TrackArtwork';

interface AudioPlayerBarProps {
  item: PlayableItem | null;
  onClose: () => void;
}

export function AudioPlayerBar({ item, onClose }: AudioPlayerBarProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [muted, setMuted] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const safeAudio = sanitizeExternalUrl(item?.audioUrl);
  const safeExternal = sanitizeExternalUrl(item?.externalUrl);

  useEffect(() => {
    setLoadError(false);
    setCurrentTime(0);
    setDuration(0);
    const audio = audioRef.current;
    if (!audio || !safeAudio) {
      setPlaying(false);
      return;
    }
    audio.load();
    audio.volume = muted ? 0 : volume;
    audio
      .play()
      .then(() => setPlaying(true))
      .catch(() => setPlaying(false));
  }, [item?.id, safeAudio]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = muted ? 0 : volume;
    }
  }, [volume, muted]);

  if (!item) return null;

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio || !safeAudio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      audio
        .play()
        .then(() => setPlaying(true))
        .catch(() => setLoadError(true));
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = Number(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = next;
    }
    setCurrentTime(next);
  };

  const pct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      data-testid="audio-player"
      className="fixed bottom-0 inset-x-0 z-40 glass-panel-strong border-t border-white/[0.1]"
      role="region"
      aria-label="Audio preview player"
    >
      {safeAudio && (
        <audio
          ref={audioRef}
          src={safeAudio}
          preload="metadata"
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
          onEnded={() => setPlaying(false)}
          onError={() => {
            setLoadError(true);
            setPlaying(false);
          }}
        />
      )}

      {/* Ultra-slim top progress indicator */}
      <div className="h-[2px] w-full bg-white/[0.08]">
        <div
          className="h-full bg-[#00E5FF] transition-[width] duration-150"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 h-16 flex items-center justify-between gap-2.5 sm:gap-4">
        {/* Track Info */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 shrink-0 border border-white/[0.12] overflow-hidden">
            <TrackArtwork
              title={item.title}
              coverUrl={item.coverUrl}
              variant={item.artworkVariant || 'prism'}
            />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#E2E5EB] truncate">{item.title}</p>
            <p className="text-xs text-[#9AA1AE] truncate">{item.subtitle}</p>
          </div>
        </div>

        {/* Center Controls */}
        <div className="flex items-center gap-3 shrink-0 sm:flex-1 sm:justify-center">
          {safeAudio && !loadError ? (
            <>
              <button
                type="button"
                onClick={togglePlay}
                aria-label={playing ? `Pause ${item.title}` : `Play ${item.title}`}
                className="w-11 h-11 sm:w-9 sm:h-9 rounded-full bg-[#00E5FF] text-[#040406] hover:bg-[#38BDF8] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </button>
              <div className="hidden sm:flex items-center gap-2.5 w-64 md:w-80">
                <span className="font-mono tabular-nums text-[11px] text-[#9AA1AE] w-9 text-right">
                  {formatDuration(currentTime)}
                </span>
                <input
                  type="range"
                  min={0}
                  max={duration || 1}
                  step={0.1}
                  value={currentTime}
                  onChange={handleSeek}
                  aria-label="Seek audio position"
                  className="w-full accent-[#00E5FF] h-1 cursor-pointer"
                />
                <span className="font-mono tabular-nums text-[11px] text-[#9AA1AE] w-9">
                  {formatDuration(duration)}
                </span>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <span className="hidden sm:inline text-xs text-[#9AA1AE]">
                {loadError ? 'Preview unavailable' : 'No preview audio uploaded yet'}
              </span>
              {safeExternal && (
                <a
                  href={safeExternal}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 text-xs font-semibold bg-[#00E5FF] text-[#040406] hover:bg-[#38BDF8] transition-colors whitespace-nowrap"
                >
                  {item.externalLabel || 'Listen'}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}
        </div>

        {/* Right Volume & Close */}
        <div className="flex items-center gap-2 shrink-0">
          {safeAudio && !loadError && (
            <div className="hidden md:flex items-center gap-2 mr-2">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="p-1.5 text-[#9AA1AE] hover:text-[#00E5FF] transition-colors cursor-pointer"
              >
                {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  setMuted(false);
                  setVolume(Number(e.target.value));
                }}
                aria-label="Volume"
                className="w-20 accent-[#00E5FF] h-1 cursor-pointer"
              />
            </div>
          )}
          {safeAudio && !loadError && safeExternal && (
            <a
              href={safeExternal}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1.5 text-xs text-[#9AA1AE] border border-white/[0.12] hover:border-[#00E5FF] hover:text-[#00E5FF] transition-colors whitespace-nowrap"
            >
              {item.externalLabel || 'Full Track'}
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close audio player"
            className="w-10 h-10 flex items-center justify-center text-[#9AA1AE] hover:text-[#E2E5EB] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
