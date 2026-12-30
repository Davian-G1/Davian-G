import { useState } from 'react';
import { X } from 'lucide-react';
import type { SiteSettings, SocialLink } from '../types';
import { sanitizeExternalUrl } from '../utils/catalogLogic';

interface FooterProps {
  settings: SiteSettings;
  socials: SocialLink[];
  onNavigate: (path: string) => void;
  onReplayIntro: () => void;
}

export function Footer({ settings, socials, onNavigate, onReplayIntro }: FooterProps) {
  const [policyOpen, setPolicyOpen] = useState(false);

  return (
    <>
      <footer className="relative z-10 border-t border-white/[0.08] bg-[#040406]/85 backdrop-blur-xs mt-14 sm:mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 sm:gap-8">
          <div className="space-y-1.5">
            <p className="font-display text-xl tracking-[0.14em] text-[#E2E5EB]">
              {settings.brandName || 'DAVIAN G'}
            </p>
            <p className="text-xs text-[#7D8594]">
              {settings.footerText || '© 2026 DAVIAN G. All rights reserved.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 sm:gap-x-6 gap-y-1.5 sm:gap-y-2 text-xs text-[#9AA1AE]">
            {socials
              .filter((s) => s.enabled)
              .slice(0, 5)
              .map((s) => {
                const url = sanitizeExternalUrl(s.url);
                if (!url) return null;
                return (
                  <a
                    key={s.id}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-1.5 sm:py-0 hover:text-[#00E5FF] transition-colors whitespace-nowrap"
                  >
                    {s.platform}
                  </a>
                );
              })}
            <span aria-hidden="true" className="hidden sm:inline text-white/20">·</span>
            <button
              type="button"
              onClick={onReplayIntro}
              className="py-1.5 sm:py-0 hover:text-[#00E5FF] transition-colors whitespace-nowrap cursor-pointer"
            >
              Replay Intro
            </button>
            <button
              type="button"
              onClick={() => setPolicyOpen(true)}
              className="py-1.5 sm:py-0 hover:text-[#00E5FF] transition-colors whitespace-nowrap cursor-pointer"
            >
              Licensing &amp; Refunds
            </button>
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/admin');
              }}
              className="py-1.5 sm:py-0 text-[#7D8594] hover:text-[#E2E5EB] transition-colors whitespace-nowrap"
            >
              Admin
            </a>
          </div>
        </div>
      </footer>

      {policyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Licensing and Refund Policy">
          <div onClick={() => setPolicyOpen(false)} className="absolute inset-0 bg-black/75 backdrop-blur-xs" aria-hidden="true" />
          <div className="relative z-10 max-w-lg w-full bg-[#0B0C10] border border-white/[0.12] p-6 sm:p-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-2xl tracking-wide text-[#E2E5EB]">Licensing &amp; Refund Policy</h2>
              <button
                type="button"
                onClick={() => setPolicyOpen(false)}
                aria-label="Close policy dialog"
                className="p-1.5 text-[#9AA1AE] hover:text-[#00E5FF] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-[#9AA1AE] leading-relaxed whitespace-pre-line">
              {settings.refundPolicy}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
