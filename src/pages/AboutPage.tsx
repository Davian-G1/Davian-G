import { ArrowUpRight } from 'lucide-react';
import { DavianLogo } from '../components/DavianLogo';
import type { ArtistProfile, SiteSettings, SocialLink } from '../types';
import { sanitizeExternalUrl } from '../utils/catalogLogic';

interface AboutPageProps {
  profile: ArtistProfile;
  settings: SiteSettings;
  socials: SocialLink[];
}

export function AboutPage({ profile, settings, socials }: AboutPageProps) {
  const photo = sanitizeExternalUrl(profile.photoUrl);

  return (
    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-16 pb-12 sm:pb-16 animate-page-enter">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-12 lg:gap-16 items-stretch">
        {/* Editorial Studio Image */}
        <div className="lg:col-span-5">
          <div className="aspect-[4/3] sm:aspect-[3/4] w-full overflow-hidden bg-[#0B0C10] border border-white/[0.08] lg:h-full">
            {photo ? (
              <img
                src={photo}
                alt="Davian G studio atmosphere"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <DavianLogo logoUrl={settings.logoUrl} size={120} />
              </div>
            )}
          </div>
        </div>

        {/* Biography & Artistic Philosophy */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-8 sm:space-y-10">
          <div className="space-y-4 sm:space-y-6">
            <div className="flex items-center gap-3.5 sm:gap-4">
              <DavianLogo logoUrl={settings.logoUrl} size={42} />
              <p className="text-xs tracking-[0.2em] text-[#38BDF8]">
                {profile.subHeading || 'Beat maker & music producer'}
              </p>
            </div>

            <h1 className="font-display text-4xl sm:text-6xl tracking-[0.06em] text-[#E2E5EB]">
              {profile.heading || 'About Davian G'}
            </h1>

            <p className="text-sm sm:text-lg text-[#E2E5EB] leading-relaxed max-w-2xl whitespace-pre-line">
              {profile.biography}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8 border-t border-white/[0.08]">
            {profile.musicalIdentity && (
              <div className="space-y-2">
                <h2 className="font-display text-xl tracking-[0.08em] text-[#E2E5EB]">
                  Musical Identity
                </h2>
                <p className="text-xs text-[#9AA1AE] leading-relaxed">
                  {profile.musicalIdentity}
                </p>
              </div>
            )}
            {profile.creativeVision && (
              <div className="space-y-2">
                <h2 className="font-display text-xl tracking-[0.08em] text-[#E2E5EB]">
                  Creative Vision
                </h2>
                <p className="text-xs text-[#9AA1AE] leading-relaxed">
                  {profile.creativeVision}
                </p>
              </div>
            )}
            {profile.artisticPhilosophy && (
              <div className="space-y-2">
                <h2 className="font-display text-xl tracking-[0.08em] text-[#E2E5EB]">
                  Philosophy
                </h2>
                <p className="text-xs text-[#9AA1AE] leading-relaxed">
                  {profile.artisticPhilosophy}
                </p>
              </div>
            )}
          </div>

          <div className="pt-6 border-t border-white/[0.08] flex flex-wrap items-center gap-x-6 gap-y-3">
            {socials
              .filter((s) => s.enabled)
              .map((s) => {
                const url = sanitizeExternalUrl(s.url);
                if (!url) return null;
                return (
                  <a
                    key={s.id}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 py-1.5 sm:py-0 text-sm text-[#E2E5EB] hover:text-[#00E5FF] transition-colors"
                  >
                    {s.platform}
                    <ArrowUpRight className="w-4 h-4 text-[#38BDF8]" />
                  </a>
                );
              })}
          </div>
        </div>
      </div>
    </div>
  );
}
