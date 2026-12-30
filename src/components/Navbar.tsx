import { Menu, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { DavianLogo } from './DavianLogo';

interface NavbarProps {
  currentPath: string;
  brandName: string;
  logoUrl?: string;
  cartCount: number;
  onNavigate: (path: string) => void;
  onOpenCart: () => void;
}

const NAV_ITEMS = [
  { label: 'Home', path: '/' },
  { label: 'Upcoming', path: '/upcoming' },
  { label: 'Releases', path: '/releases' },
  { label: 'Store', path: '/store' },
  { label: 'Connect', path: '/connect' },
  { label: 'About', path: '/about' },
];

export function Navbar({ currentPath, brandName, logoUrl, cartCount, onNavigate, onOpenCart }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const go = (path: string) => {
    setMobileOpen(false);
    onNavigate(path);
  };

  const isActive = (path: string) => {
    if (path === '/') return currentPath === '/';
    return currentPath === path || currentPath.startsWith(`${path}/`);
  };

  return (
    <header className="sticky top-0 z-30 h-14 sm:h-16 glass-panel-strong border-b border-white/[0.08]">
      <div className="max-w-7xl mx-auto h-full px-3.5 sm:px-6 flex items-center justify-between gap-3 sm:gap-8">
        {/* Zone 1: Brand wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            go('/');
          }}
          className="inline-flex items-center gap-2 sm:gap-2.5 min-h-[44px] text-[#E2E5EB] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#00E5FF]"
        >
          <DavianLogo logoUrl={logoUrl} size={34} />
          <span className="font-display text-base sm:text-lg tracking-[0.14em] sm:tracking-[0.16em] whitespace-nowrap shrink-0">
            {brandName || 'DAVIAN G'}
          </span>
        </a>

        {/* Zone 2: Six primary navigation links in exact requested order */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.path);
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  go(item.path);
                }}
                aria-current={active ? 'page' : undefined}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active ? 'text-[#00E5FF]' : 'text-[#9AA1AE] hover:text-[#E2E5EB]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-[1.5px] bg-[#00E5FF]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Primary Cart action (+ mobile menu toggle) */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open shopping cart (${cartCount} items)`}
            className="inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-[40px] px-3.5 sm:px-4 py-2 text-xs font-semibold bg-[#00E5FF] text-[#040406] hover:bg-[#38BDF8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Cart</span>
            <span className="font-mono tabular-nums">{cartCount}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="lg:hidden w-11 h-11 flex items-center justify-center text-[#E2E5EB] hover:text-[#00E5FF] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Animated mobile navigation drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile"
          className="lg:hidden fixed inset-x-0 top-14 sm:top-16 bg-[#0B0C10]/95 backdrop-blur-md border-b border-white/[0.1] px-5 py-4 flex flex-col gap-0.5 animate-page-enter"
        >
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.path);
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  go(item.path);
                }}
                aria-current={active ? 'page' : undefined}
                className={`py-3.5 text-lg font-display tracking-[0.1em] border-b border-white/[0.08] last:border-none transition-colors ${
                  active ? 'text-[#00E5FF]' : 'text-[#9AA1AE] hover:text-[#E2E5EB]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>
      )}
    </header>
  );
}
