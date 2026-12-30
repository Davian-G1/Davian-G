import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  Database,
  Disc3,
  Download,
  ExternalLink,
  Image as ImageIcon,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  Package,
  Receipt,
  Settings,
  Shield,
  Sparkles,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { DavianLogo } from '../DavianLogo';
import { ADMIN_EMAIL, auth, googleProvider } from '../../lib/firebase';
import {
  deleteMediaAsset,
  loadAdminWorkspaceData,
  removeProduct,
  removeReleasedTrack,
  removeSocialLink,
  removeUpcomingRelease,
  saveArtistProfile,
  saveProduct,
  saveReleasedTrack,
  saveSiteSettings,
  saveSocialLink,
  saveUpcomingRelease,
  seedInitialDatabase,
} from '../../lib/storeService';
import type {
  ArtistProfile,
  AuditLog,
  MediaAsset,
  OrderRecord,
  ReleasedTrack,
  SiteSettings,
  SocialLink,
  StoreProduct,
  UpcomingRelease,
} from '../../types';
import { formatBytes, formatCurrency } from '../../utils/catalogLogic';
import {
  FileUploadButton,
  ProductsEditor,
  SocialEditor,
  TracksEditor,
  UpcomingEditor,
} from './AdminEditors';

type AdminTab =
  | 'overview'
  | 'upcoming'
  | 'releases'
  | 'store'
  | 'orders'
  | 'connect'
  | 'about'
  | 'settings'
  | 'media'
  | 'security';

interface AdminDashboardProps {
  user: User | null;
  authReady: boolean;
  onNavigate: (path: string) => void;
  onCatalogUpdated: () => Promise<void>;
  onReplayIntro: () => void;
}

const SIDEBAR_ITEMS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'upcoming', label: 'Upcoming Releases', icon: Sparkles },
  { id: 'releases', label: 'Released Music', icon: Disc3 },
  { id: 'store', label: 'Sound Packs', icon: Package },
  { id: 'orders', label: 'Orders', icon: Receipt },
  { id: 'connect', label: 'Connect', icon: Link2 },
  { id: 'about', label: 'About', icon: UserIcon },
  { id: 'settings', label: 'Website Settings', icon: Settings },
  { id: 'media', label: 'Media Library', icon: ImageIcon },
  { id: 'security', label: 'Security & Account', icon: Shield },
];

export function AdminDashboard({
  user,
  authReady,
  onNavigate,
  onCatalogUpdated,
  onReplayIntro,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [mobileNav, setMobileNav] = useState(false);
  const [authError, setAuthError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [loadingData, setLoadingData] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);
  const [artistProfile, setArtistProfile] = useState<ArtistProfile | null>(null);
  const [upcoming, setUpcoming] = useState<UpcomingRelease[]>([]);
  const [tracks, setTracks] = useState<ReleasedTrack[]>([]);
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [socials, setSocials] = useState<SocialLink[]>([]);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [ordersData, setOrdersData] = useState<{
    totalOrders: number;
    paidOrders: number;
    totalRevenueUsd: number;
    orders: OrderRecord[];
  }>({ totalOrders: 0, paidOrders: 0, totalRevenueUsd: 0, orders: [] });

  const isAuthorizedAdmin =
    Boolean(user) &&
    Boolean(user?.emailVerified) &&
    user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  const flash = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => setStatusMessage(''), 3500);
  };

  const refreshAdmin = useCallback(async () => {
    if (!user || !isAuthorizedAdmin) return;
    setLoadingData(true);
    try {
      const [ws, idToken] = await Promise.all([loadAdminWorkspaceData(), user.getIdToken()]);
      setSiteSettings(ws.siteSettings);
      setArtistProfile(ws.artistProfile);
      setUpcoming(ws.upcomingReleases);
      setTracks(ws.releasedMusic);
      setProducts(ws.products);
      setSocials(ws.socialLinks);
      setMedia(ws.mediaAssets);
      setAuditLogs(ws.auditLogs);

      const ordersResp = await fetch('/api/admin/orders', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (ordersResp.ok) {
        const oj = await ordersResp.json();
        setOrdersData(oj);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to load dashboard records.');
    } finally {
      setLoadingData(false);
    }
  }, [user, isAuthorizedAdmin]);

  useEffect(() => {
    if (authReady && isAuthorizedAdmin) {
      void refreshAdmin();
    }
  }, [authReady, isAuthorizedAdmin, refreshAdmin]);

  const handleLogin = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in was cancelled or blocked.');
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    onNavigate('/');
  };

  const handleSeed = async () => {
    if (!window.confirm('Populate Firestore with the verified DAVIAN G 2.0 catalog (14 released tracks, Reflections, Revenant, social links, bio, and starter packs)?')) return;
    setSeeding(true);
    try {
      await seedInitialDatabase();
      await refreshAdmin();
      await onCatalogUpdated();
      flash('Verified DAVIAN G catalog saved to Cloud Firestore.');
    } finally {
      setSeeding(false);
    }
  };

  const exportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      siteSettings,
      artistProfile,
      upcomingReleases: upcoming,
      releasedMusic: tracks,
      products,
      socialLinks: socials,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `daviang-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Loading auth state
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#040406] text-[#9AA1AE] flex items-center justify-center text-sm">
        Checking session...
      </div>
    );
  }

  // Private Admin Sign-In Gate (no dashboard content rendered before auth!)
  if (!user || !isAuthorizedAdmin) {
    return (
      <div className="min-h-screen bg-[#040406] text-[#E2E5EB] flex items-center justify-center p-6 relative overflow-hidden">
        <div aria-hidden="true" className="absolute inset-0 hero-spotlight pointer-events-none" />
        <div className="relative z-10 w-full max-w-md bg-[#0B0C10] border border-white/[0.1] p-8 space-y-6 text-center">
          <div className="flex justify-center">
            <DavianLogo size={72} />
          </div>
          <div>
            <h1 className="font-display text-4xl tracking-[0.1em] text-[#E2E5EB]">Admin Console</h1>
            <p className="text-xs text-[#9AA1AE] mt-2 leading-relaxed">
              Private content management for DAVIAN G. Public registration is disabled; sign in with an authorized administrator Google account.
            </p>
          </div>

          {user && !isAuthorizedAdmin && (
            <div className="p-3 bg-[#1A0C12] border border-[#FF3B5C]/40 text-xs text-[#FF8A9D]">
              Signed in as {user.email}, which does not have administrator access.
            </div>
          )}
          {authError && (
            <div className="p-3 bg-[#1A0C12] border border-[#FF3B5C]/40 text-xs text-[#FF8A9D]">
              {authError}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={handleLogin}
              className="w-full py-3 bg-[#00E5FF] text-[#040406] text-sm font-semibold hover:bg-[#38BDF8] transition-colors cursor-pointer"
            >
              Sign in with Google
            </button>
            {user && (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-2.5 border border-white/[0.12] text-xs text-[#9AA1AE] hover:text-[#E2E5EB] cursor-pointer"
              >
                Sign out
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="text-xs text-[#7D8594] hover:text-[#00E5FF] transition-colors cursor-pointer"
            >
              Return to public website
            </button>
          </div>
        </div>
      </div>
    );
  }

  const inputCls = 'w-full px-3 py-2 bg-[#040406] border border-white/[0.12] focus:border-[#00E5FF] outline-none text-sm text-[#E2E5EB]';
  const labelCls = 'block text-xs text-[#9AA1AE] mb-1';

  return (
    <div className="min-h-screen bg-[#040406] text-[#E2E5EB] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-white/[0.08] bg-[#0B0C10]">
        <div className="px-6 py-5 border-b border-white/[0.08] flex items-center gap-2.5">
          <DavianLogo logoUrl={siteSettings?.logoUrl} size={28} />
          <span className="font-display text-lg tracking-[0.14em] text-[#E2E5EB]">DAVIAN G</span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Admin navigation">
          {SIDEBAR_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-medium text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#12141A] text-[#00E5FF]'
                    : 'text-[#9AA1AE] hover:text-[#E2E5EB] hover:bg-[#12141A]/60'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/[0.08] space-y-1">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="w-full flex items-center gap-3 px-3 py-2 text-xs text-[#9AA1AE] hover:text-[#00E5FF] cursor-pointer"
          >
            <ExternalLink className="w-4 h-4" />
            <span>View Public Site</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 text-xs text-[#9AA1AE] hover:text-[#FF3B5C] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 border-b border-white/[0.08] bg-[#0B0C10] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNav((v) => !v)}
              className="lg:hidden p-1.5 text-[#E2E5EB] cursor-pointer"
              aria-label="Toggle admin navigation"
            >
              {mobileNav ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <p className="text-xs text-[#9AA1AE] truncate">
              {SIDEBAR_ITEMS.find((i) => i.id === tab)?.label}
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-[#9AA1AE]">
            {statusMessage && <span className="text-[#00E5FF]">{statusMessage}</span>}
            <span className="hidden sm:inline truncate max-w-[200px]">{user.email}</span>
          </div>
        </header>

        {mobileNav && (
          <nav className="lg:hidden border-b border-white/[0.08] bg-[#0B0C10] px-3 py-2 grid grid-cols-2 gap-1">
            {SIDEBAR_ITEMS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setTab(id);
                  setMobileNav(false);
                }}
                className={`px-3 py-2 text-xs text-left ${tab === id ? 'bg-[#12141A] text-[#00E5FF]' : 'text-[#9AA1AE]'}`}
              >
                {label}
              </button>
            ))}
            <button type="button" onClick={handleLogout} className="px-3 py-2 text-xs text-left text-[#FF3B5C]">
              Logout
            </button>
          </nav>
        )}

        <main className="flex-1 p-5 sm:p-8 max-w-6xl w-full mx-auto">
          {loadingData && (
            <p className="text-xs text-[#9AA1AE] mb-4">Refreshing live records...</p>
          )}

          {tab === 'overview' && (
            <div className="space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-4xl tracking-wide text-[#E2E5EB]">Dashboard Overview</h1>
                  <p className="text-xs text-[#9AA1AE] mt-1">Real database metrics from Cloud Firestore and verified server orders.</p>
                </div>
                <button
                  type="button"
                  onClick={handleSeed}
                  disabled={seeding}
                  className="inline-flex items-center gap-2 px-4 py-2 border border-white/[0.16] text-xs font-medium text-[#E2E5EB] hover:border-[#00E5FF] hover:text-[#00E5FF] transition-colors cursor-pointer"
                >
                  <Database className="w-3.5 h-3.5" />
                  {seeding ? 'Syncing...' : 'Initialize / Reset Catalog'}
                </button>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Published Tracks', value: tracks.filter((t) => t.status === 'published').length },
                  { label: 'Upcoming Drops', value: upcoming.length },
                  { label: 'Store Products', value: products.length },
                  { label: 'Paid Orders', value: ordersData.paidOrders },
                ].map((stat) => (
                  <div key={stat.label} className="p-5 bg-[#0B0C10] border border-white/[0.08]">
                    <p className="text-xs text-[#9AA1AE]">{stat.label}</p>
                    <p className="font-mono tabular-nums text-3xl text-[#00E5FF] mt-2">{stat.value}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="p-5 bg-[#0B0C10] border border-white/[0.08] space-y-3">
                  <h2 className="font-display text-xl tracking-wide text-[#E2E5EB]">Recent Orders</h2>
                  {ordersData.orders.length === 0 ? (
                    <p className="text-xs text-[#9AA1AE]">No orders recorded yet.</p>
                  ) : (
                    <div className="divide-y divide-white/[0.06] text-xs">
                      {ordersData.orders.slice(0, 5).map((o) => (
                        <div key={o.id} className="py-2.5 flex items-center justify-between gap-2">
                          <div>
                            <p className="font-mono text-[#E2E5EB]">{o.id}</p>
                            <p className="text-[#9AA1AE]">{o.customerEmail}</p>
                          </div>
                          <span className={`font-mono tabular-nums ${o.paymentStatus === 'failed' ? 'text-[#FF3B5C]' : 'text-[#00E5FF]'}`}>
                            {formatCurrency(o.totalUsd)} · {o.paymentStatus}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-5 bg-[#0B0C10] border border-white/[0.08] space-y-3">
                  <h2 className="font-display text-xl tracking-wide text-[#E2E5EB]">Recent Updates</h2>
                  {auditLogs.length === 0 ? (
                    <p className="text-xs text-[#9AA1AE]">No admin updates logged yet.</p>
                  ) : (
                    <div className="divide-y divide-white/[0.06] text-xs">
                      {auditLogs.slice(0, 5).map((log) => (
                        <div key={log.id} className="py-2.5 flex items-center justify-between gap-2">
                          <span className="text-[#E2E5EB]">{log.action}</span>
                          <span className="text-[#9AA1AE] truncate max-w-[180px]">{log.target}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'upcoming' && (
            <UpcomingEditor
              items={upcoming}
              onSave={async (data, isNew) => {
                await saveUpcomingRelease(data, isNew);
                await refreshAdmin();
                await onCatalogUpdated();
                flash('Upcoming release saved.');
              }}
              onDelete={async (id, title) => {
                await removeUpcomingRelease(id, title);
                await refreshAdmin();
                await onCatalogUpdated();
                flash('Upcoming release deleted.');
              }}
            />
          )}

          {tab === 'releases' && (
            <TracksEditor
              items={tracks}
              onSave={async (data, isNew) => {
                await saveReleasedTrack(data, isNew);
                await refreshAdmin();
                await onCatalogUpdated();
                flash('Track saved.');
              }}
              onDelete={async (id, title) => {
                await removeReleasedTrack(id, title);
                await refreshAdmin();
                await onCatalogUpdated();
                flash('Track deleted.');
              }}
            />
          )}

          {tab === 'store' && (
            <ProductsEditor
              items={products}
              onSave={async (data, isNew) => {
                await saveProduct(data, isNew);
                await refreshAdmin();
                await onCatalogUpdated();
                flash('Product saved.');
              }}
              onDelete={async (id, title) => {
                await removeProduct(id, title);
                await refreshAdmin();
                await onCatalogUpdated();
                flash('Product deleted.');
              }}
            />
          )}

          {tab === 'orders' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-3xl tracking-wide text-[#E2E5EB]">Orders</h2>
                <p className="text-xs text-[#9AA1AE] mt-1">
                  Server-verified order ledger. Total Orders: {ordersData.totalOrders} · Paid Revenue: {formatCurrency(ordersData.totalRevenueUsd)}
                </p>
              </div>
              <div className="overflow-x-auto border border-white/[0.08] bg-[#0B0C10]">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-white/[0.08] text-xs text-[#9AA1AE]">
                    <tr>
                      <th className="py-3 px-4">Order ID</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Items</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Mode / Status</th>
                      <th className="py-3 px-4">Downloads</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] text-xs">
                    {ordersData.orders.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-[#9AA1AE]">
                          No verified orders yet.
                        </td>
                      </tr>
                    ) : (
                      ordersData.orders.map((o) => (
                        <tr key={o.id}>
                          <td className="py-3 px-4 font-mono text-[#E2E5EB]">{o.id}</td>
                          <td className="py-3 px-4 text-[#9AA1AE]">{o.customerEmail}</td>
                          <td className="py-3 px-4 text-[#E2E5EB]">{o.items.map((i) => i.title).join(', ')}</td>
                          <td className="py-3 px-4 font-mono tabular-nums text-[#E2E5EB]">{formatCurrency(o.totalUsd)}</td>
                          <td className={`py-3 px-4 ${o.paymentStatus === 'failed' ? 'text-[#FF3B5C]' : 'text-[#00E5FF]'}`}>{o.paymentMode} · {o.paymentStatus}</td>
                          <td className="py-3 px-4 font-mono tabular-nums text-[#9AA1AE]">{o.downloadCount}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'connect' && (
            <SocialEditor
              items={socials}
              onSave={async (data, isNew) => {
                await saveSocialLink(data, isNew);
                await refreshAdmin();
                await onCatalogUpdated();
                flash('Social link saved.');
              }}
              onDelete={async (id, platform) => {
                await removeSocialLink(id, platform);
                await refreshAdmin();
                await onCatalogUpdated();
                flash('Social link deleted.');
              }}
            />
          )}

          {tab === 'about' && artistProfile && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await saveArtistProfile(artistProfile);
                await onCatalogUpdated();
                flash('Artist biography updated.');
              }}
              className="space-y-5 max-w-2xl"
            >
              <h2 className="font-display text-3xl tracking-wide text-[#E2E5EB]">About Davian G</h2>
              <div>
                <label className={labelCls}>Page Heading</label>
                <input className={inputCls} value={artistProfile.heading} onChange={(e) => setArtistProfile({ ...artistProfile, heading: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Subtitle</label>
                <input className={inputCls} value={artistProfile.subHeading || ''} onChange={(e) => setArtistProfile({ ...artistProfile, subHeading: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Biography</label>
                <textarea rows={5} className={inputCls} value={artistProfile.biography} onChange={(e) => setArtistProfile({ ...artistProfile, biography: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Musical Identity</label>
                <textarea rows={3} className={inputCls} value={artistProfile.musicalIdentity || ''} onChange={(e) => setArtistProfile({ ...artistProfile, musicalIdentity: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Creative Vision</label>
                <textarea rows={3} className={inputCls} value={artistProfile.creativeVision || ''} onChange={(e) => setArtistProfile({ ...artistProfile, creativeVision: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Artistic Philosophy</label>
                <textarea rows={3} className={inputCls} value={artistProfile.artisticPhilosophy || ''} onChange={(e) => setArtistProfile({ ...artistProfile, artisticPhilosophy: e.target.value })} />
              </div>
              <div className="space-y-2">
                <label className={labelCls}>Artist / Studio Image URL</label>
                <div className="flex flex-wrap gap-2 items-center">
                  <input className={`${inputCls} flex-1 min-w-[200px]`} value={artistProfile.photoUrl || ''} onChange={(e) => setArtistProfile({ ...artistProfile, photoUrl: e.target.value })} />
                  <FileUploadButton label="Upload Image" accept="image/jpeg,image/png,image/webp" kind="image" category="artist" onUploaded={(res) => res.url && setArtistProfile({ ...artistProfile, photoUrl: res.url })} />
                </div>
              </div>
              <button type="submit" className="px-6 py-2.5 bg-[#00E5FF] text-[#040406] text-xs font-semibold hover:bg-[#38BDF8] transition-colors cursor-pointer">
                Save Biography
              </button>
            </form>
          )}

          {tab === 'settings' && siteSettings && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await saveSiteSettings(siteSettings);
                await onCatalogUpdated();
                flash('Website settings saved.');
              }}
              className="space-y-5 max-w-2xl"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-3xl tracking-wide text-[#E2E5EB]">Website Settings</h2>
                <button type="button" onClick={onReplayIntro} className="px-3.5 py-2 border border-white/[0.14] text-xs text-[#E2E5EB] hover:border-[#00E5FF] hover:text-[#00E5FF] transition-colors cursor-pointer">
                  Replay Intro Animation
                </button>
              </div>
              <div>
                <label className={labelCls}>Brand Name</label>
                <input className={inputCls} value={siteSettings.brandName} onChange={(e) => setSiteSettings({ ...siteSettings, brandName: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Homepage Tagline</label>
                <input className={inputCls} value={siteSettings.tagline} onChange={(e) => setSiteSettings({ ...siteSettings, tagline: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Hero Subtitle</label>
                <textarea rows={2} className={inputCls} value={siteSettings.heroSubtitle || ''} onChange={(e) => setSiteSettings({ ...siteSettings, heroSubtitle: e.target.value })} />
              </div>
              <div className="space-y-2">
                <label className={labelCls}>Custom Logo URL (leave blank for built-in metallic DG emblem)</label>
                <div className="flex flex-wrap gap-2 items-center">
                  <input className={`${inputCls} flex-1 min-w-[200px]`} value={siteSettings.logoUrl || ''} onChange={(e) => setSiteSettings({ ...siteSettings, logoUrl: e.target.value })} />
                  <FileUploadButton label="Upload Logo" accept="image/jpeg,image/png,image/webp" kind="image" category="logo" onUploaded={(res) => res.url && setSiteSettings({ ...siteSettings, logoUrl: res.url })} />
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-[#E2E5EB]">
                <input type="checkbox" className="accent-[#00E5FF]" checked={siteSettings.introEnabled} onChange={(e) => setSiteSettings({ ...siteSettings, introEnabled: e.target.checked })} />
                Enable flying bats &amp; rotating logo intro for first-time session visitors
              </label>
              <div>
                <label className={labelCls}>SEO Title</label>
                <input className={inputCls} value={siteSettings.seoTitle || ''} onChange={(e) => setSiteSettings({ ...siteSettings, seoTitle: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>SEO Description</label>
                <textarea rows={2} className={inputCls} value={siteSettings.seoDescription || ''} onChange={(e) => setSiteSettings({ ...siteSettings, seoDescription: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Footer Text</label>
                <input className={inputCls} value={siteSettings.footerText || ''} onChange={(e) => setSiteSettings({ ...siteSettings, footerText: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Licensing &amp; Refund Policy</label>
                <textarea rows={4} className={inputCls} value={siteSettings.refundPolicy || ''} onChange={(e) => setSiteSettings({ ...siteSettings, refundPolicy: e.target.value })} />
              </div>
              <button type="submit" className="px-6 py-2.5 bg-[#00E5FF] text-[#040406] text-xs font-semibold hover:bg-[#38BDF8] transition-colors cursor-pointer">
                Save Settings
              </button>
            </form>
          )}

          {tab === 'media' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-3xl tracking-wide text-[#E2E5EB]">Media Library</h2>
                  <p className="text-xs text-[#9AA1AE] mt-1">Public uploaded images and preview audio only. Private purchasable ZIP files are never exposed here.</p>
                </div>
                <FileUploadButton
                  label="Upload Media"
                  accept="image/jpeg,image/png,image/webp,audio/mpeg,audio/wav"
                  kind="image"
                  category="artwork"
                  onUploaded={async () => {
                    await refreshAdmin();
                    flash('Asset uploaded.');
                  }}
                />
              </div>

              {media.length === 0 ? (
                <div className="py-16 text-center border border-white/[0.08] bg-[#0B0C10] text-xs text-[#9AA1AE]">
                  No custom assets uploaded yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {media.map((asset) => (
                    <div key={asset.id} className="bg-[#0B0C10] border border-white/[0.08] p-4 space-y-3">
                      <div className="aspect-video bg-[#040406] border border-white/[0.06] overflow-hidden flex items-center justify-center">
                        {asset.mimeType.startsWith('image/') ? (
                          <img src={asset.url} alt={asset.filename} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-xs text-[#9AA1AE] font-mono">{asset.mimeType}</span>
                        )}
                      </div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[#E2E5EB] truncate">{asset.filename}</p>
                          <p className="text-[11px] text-[#7D8594] font-mono tabular-nums mt-0.5">
                            {asset.category} · {formatBytes(asset.sizeBytes)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            if (window.confirm(`Remove metadata entry for ${asset.filename}?`)) {
                              await deleteMediaAsset(asset);
                              await refreshAdmin();
                            }
                          }}
                          aria-label={`Delete ${asset.filename}`}
                          className="text-[#FF3B5C] hover:opacity-80 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'security' && (
            <div className="space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-3xl tracking-wide text-[#E2E5EB]">Security &amp; Account</h2>
                  <p className="text-xs text-[#9AA1AE] mt-1">Manage administrator verification, backups, and audit logs.</p>
                </div>
                <button
                  type="button"
                  onClick={exportBackup}
                  className="inline-flex items-center gap-2 px-4 py-2 border border-white/[0.16] text-xs font-medium text-[#E2E5EB] hover:border-[#00E5FF] hover:text-[#00E5FF] transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export JSON Backup
                </button>
              </div>

              <div className="p-5 bg-[#0B0C10] border border-white/[0.08] space-y-2 text-xs">
                <p className="text-[#E2E5EB] font-medium">Authenticated Administrator: {user.email}</p>
                <p className="text-[#9AA1AE]">Email Verified: {user.emailVerified ? 'Yes' : 'No'} · Provider: Google Sign-In (Firebase Authentication)</p>
                <p className="text-[#7D8594] leading-relaxed pt-2">
                  Public admin registration is disabled. Multi-factor authentication and password management are enforced via your Google account and Firebase Authentication console. Review Firestore security rules before wide public launch.
                </p>
              </div>

              <div className="overflow-x-auto border border-white/[0.08] bg-[#0B0C10]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/[0.08] text-[#9AA1AE]">
                    <tr>
                      <th className="py-3 px-4">Action</th>
                      <th className="py-3 px-4">Target</th>
                      <th className="py-3 px-4">Actor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {auditLogs.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="py-8 text-center text-[#9AA1AE]">No audit records yet.</td>
                      </tr>
                    ) : (
                      auditLogs.map((log) => (
                        <tr key={log.id}>
                          <td className="py-2.5 px-4 font-mono text-[#E2E5EB]">{log.action}</td>
                          <td className="py-2.5 px-4 text-[#9AA1AE]">{log.target}</td>
                          <td className="py-2.5 px-4 text-[#7D8594]">{log.actorEmail}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
