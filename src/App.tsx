import { onAuthStateChanged, type User } from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AmbientParticles } from './components/AmbientParticles';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { CartDrawer } from './components/CartDrawer';
import { CinematicIntro } from './components/CinematicIntro';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import {
  SEED_ARTIST_PROFILE,
  SEED_PRODUCTS,
  SEED_RELEASED_MUSIC,
  SEED_SITE_SETTINGS,
  SEED_SOCIAL_LINKS,
  SEED_UPCOMING_RELEASES,
} from './data/seedCatalog';
import { auth, testConnection } from './lib/firebase';
import { loadPublicCatalog } from './lib/storeService';
import { AboutPage } from './pages/AboutPage';
import { ConnectPage } from './pages/ConnectPage';
import { HomePage } from './pages/HomePage';
import { ReleasesPage } from './pages/ReleasesPage';
import { StorePage } from './pages/StorePage';
import { UpcomingPage } from './pages/UpcomingPage';
import type {
  ArtistProfile,
  CartItem,
  PlayableItem,
  ReleasedTrack,
  SiteSettings,
  SocialLink,
  StoreProduct,
  UpcomingRelease,
} from './types';

const INTRO_SESSION_KEY = 'daviang_intro_seen_bats_v1';

export default function App() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname || '/');
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [siteSettings, setSiteSettings] = useState<SiteSettings>(SEED_SITE_SETTINGS);
  const [artistProfile, setArtistProfile] = useState<ArtistProfile>(SEED_ARTIST_PROFILE);
  const [upcomingReleases, setUpcomingReleases] = useState<UpcomingRelease[]>(SEED_UPCOMING_RELEASES);
  const [releasedMusic, setReleasedMusic] = useState<ReleasedTrack[]>(SEED_RELEASED_MUSIC);
  const [products, setProducts] = useState<StoreProduct[]>(SEED_PRODUCTS);
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(SEED_SOCIAL_LINKS);

  const [showIntro, setShowIntro] = useState<boolean>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return false;
      if (window.location.pathname.startsWith('/admin')) return false;
      return sessionStorage.getItem(INTRO_SESSION_KEY) !== '1';
    } catch {
      return false;
    }
  });

  const [activeTrack, setActiveTrack] = useState<PlayableItem | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);

  // Firebase Auth listener & startup connection test
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshCatalog = useCallback(async () => {
    const snap = await loadPublicCatalog();
    setSiteSettings(snap.siteSettings);
    setArtistProfile(snap.artistProfile);
    setUpcomingReleases(snap.upcomingReleases);
    setReleasedMusic(snap.releasedMusic);
    setProducts(snap.products);
    setSocialLinks(snap.socialLinks);
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  // Sync dynamic document title & meta description per route
  useEffect(() => {
    const base = siteSettings.brandName || 'DAVIAN G';
    const titles: Record<string, string> = {
      '/': siteSettings.seoTitle || `${base} — Official Sonic Universe & Digital Store`,
      '/upcoming': `Upcoming Releases — ${base}`,
      '/releases': `Released Music — ${base}`,
      '/store': `Sound Packs & One-Shots — ${base}`,
      '/connect': `Connect — ${base}`,
      '/about': `About ${base}`,
      '/admin': `Admin Console — ${base}`,
    };
    const nextTitle = pathname.startsWith('/store/')
      ? `Sound Pack Details — ${base}`
      : titles[pathname] || `${base} — Official Sonic Universe`;
    document.title = nextTitle;
  }, [pathname, siteSettings.brandName, siteSettings.seoTitle]);

  // Browser history navigation
  useEffect(() => {
    const onPop = () => {
      setPathname(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((nextPath: string) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setPathname(nextPath);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleIntroComplete = useCallback(() => {
    setShowIntro(false);
    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleReplayIntro = useCallback(() => {
    try {
      sessionStorage.removeItem(INTRO_SESSION_KEY);
    } catch {
      // ignore
    }
    navigate('/');
    setShowIntro(true);
  }, [navigate]);

  const handleAddToCart = useCallback((product: StoreProduct) => {
    if (!product.available) return;
    setCart((prev) => {
      if (prev.some((i) => i.product.id === product.id)) {
        return prev;
      }
      return [...prev, { product, quantity: 1 }];
    });
    setCartOpen(true);
  }, []);

  const handleRemoveFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  }, []);

  const handleClearCart = useCallback(() => {
    setCart([]);
  }, []);

  // Private Admin Route (/admin)
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return (
      <ErrorBoundary>
        <AdminDashboard
          user={user}
          authReady={authReady}
          onNavigate={navigate}
          onCatalogUpdated={refreshCatalog}
          onReplayIntro={handleReplayIntro}
        />
        {showIntro && (
          <CinematicIntro
            logoUrl={siteSettings.logoUrl}
            brandName={siteSettings.brandName}
            onComplete={handleIntroComplete}
          />
        )}
      </ErrorBoundary>
    );
  }

  const storeSlug = pathname.startsWith('/store/') ? pathname.slice('/store/'.length).split('/')[0] : undefined;

  return (
    <ErrorBoundary>
      <div className={`min-h-screen bg-[#040406] text-[#E2E5EB] flex flex-col relative ${activeTrack ? 'pb-16' : ''}`}>
        <AmbientParticles />
        <Navbar
          currentPath={pathname}
          brandName={siteSettings.brandName}
          logoUrl={siteSettings.logoUrl}
          cartCount={cart.length}
          onNavigate={navigate}
          onOpenCart={() => setCartOpen(true)}
        />

        <main className="flex-1">
          {pathname === '/upcoming' ? (
            <UpcomingPage releases={upcomingReleases} />
          ) : pathname === '/releases' ? (
            <ReleasesPage tracks={releasedMusic} onPlay={setActiveTrack} />
          ) : pathname === '/store' || storeSlug ? (
            <StorePage
              products={products}
              selectedSlug={storeSlug}
              onNavigate={navigate}
              onPlay={setActiveTrack}
              onAddToCart={handleAddToCart}
            />
          ) : pathname === '/connect' ? (
            <ConnectPage socials={socialLinks} />
          ) : pathname === '/about' ? (
            <AboutPage profile={artistProfile} settings={siteSettings} socials={socialLinks} />
          ) : (
            <HomePage
              settings={siteSettings}
              upcomingReleases={upcomingReleases}
              releasedMusic={releasedMusic}
              products={products}
              onNavigate={navigate}
              onPlay={setActiveTrack}
              onAddToCart={handleAddToCart}
            />
          )}
        </main>

        <Footer
          settings={siteSettings}
          socials={socialLinks}
          onNavigate={navigate}
          onReplayIntro={handleReplayIntro}
        />

        <CartDrawer
          open={cartOpen}
          items={cart}
          onClose={() => setCartOpen(false)}
          onRemoveItem={handleRemoveFromCart}
          onClearCart={handleClearCart}
        />

        <AudioPlayerBar item={activeTrack} onClose={() => setActiveTrack(null)} />

        {showIntro && siteSettings.introEnabled && (
          <CinematicIntro
            logoUrl={siteSettings.logoUrl}
            brandName={siteSettings.brandName}
            onComplete={handleIntroComplete}
          />
        )}
      </div>
    </ErrorBoundary>
  );
}
