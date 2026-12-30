import { ArrowUpRight, Globe, Instagram, Music2, Radio, Youtube } from 'lucide-react';
import type { SocialLink } from '../types';
import { sanitizeExternalUrl } from '../utils/catalogLogic';

interface ConnectPageProps {
  socials: SocialLink[];
}

function PlatformIcon({ iconKey }: { iconKey?: string }) {
  switch ((iconKey || '').toLowerCase()) {
    case 'spotify':
      return <Music2 className="w-7 h-7" strokeWidth={1.6} />;
    case 'instagram':
      return <Instagram className="w-7 h-7" strokeWidth={1.6} />;
    case 'youtube':
      return <Youtube className="w-7 h-7" strokeWidth={1.6} />;
    case 'x':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case 'soundcloud':
      return <Radio className="w-7 h-7" strokeWidth={1.6} />;
    default:
      return <Globe className="w-7 h-7" strokeWidth={1.6} />;
  }
}

export function ConnectPage({ socials }: ConnectPageProps) {
  const visible = socials.filter((s) => s.enabled).sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-16 pb-12 sm:pb-16 animate-page-enter">
      <div className="max-w-2xl mb-8 sm:mb-14">
        <p className="text-xs tracking-[0.2em] text-[#38BDF8] mb-2 sm:mb-3">Official Channels</p>
        <h1 className="font-display text-4xl sm:text-6xl tracking-[0.06em] text-[#E2E5EB] mb-3 sm:mb-4">
          Connect
        </h1>
        <p className="text-sm sm:text-base text-[#9AA1AE] leading-relaxed">
          Follow Davian G across verified streaming and social platforms for release announcements, visualizers, and studio updates.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-6">
        {visible.map((social) => {
          const safeUrl = sanitizeExternalUrl(social.url);
          if (!safeUrl) return null;
          return (
            <a
              key={social.id}
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative bg-[#0B0C10] border border-white/[0.08] hover:border-[#00E5FF] p-5 sm:p-10 flex items-center justify-between gap-4 sm:gap-6 transition-all duration-200 hover:-translate-y-0.5"
            >
              <div className="flex items-center gap-4 sm:gap-6 min-w-0">
                <div className="w-12 h-12 sm:w-16 sm:h-16 shrink-0 border border-white/[0.1] group-hover:border-[#00E5FF]/60 bg-[#12141A] flex items-center justify-center text-[#E2E5EB] group-hover:text-[#00E5FF] transition-colors">
                  <PlatformIcon iconKey={social.iconKey} />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-2xl sm:text-4xl tracking-[0.06em] text-[#E2E5EB]">
                    {social.platform}
                  </h2>
                  {social.handle && (
                    <p className="text-xs sm:text-sm text-[#9AA1AE] mt-0.5 sm:mt-1 truncate">{social.handle}</p>
                  )}
                </div>
              </div>
              <ArrowUpRight className="w-5 h-5 sm:w-6 sm:h-6 text-[#7D8594] group-hover:text-[#00E5FF] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
            </a>
          );
        })}
      </div>
    </div>
  );
}
