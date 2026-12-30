import { ArrowLeft, Download, Play, Search, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { TrackArtwork } from '../components/TrackArtwork';
import {
  PRODUCT_CATEGORIES,
  type PlayableItem,
  type StoreProduct,
} from '../types';
import { filterAndSortProducts, formatCurrency } from '../utils/catalogLogic';

interface StorePageProps {
  products: StoreProduct[];
  selectedSlug?: string;
  onNavigate: (path: string) => void;
  onPlay: (item: PlayableItem) => void;
  onAddToCart: (product: StoreProduct) => void;
}

export function StorePage({
  products,
  selectedSlug,
  onNavigate,
  onPlay,
  onAddToCart,
}: StorePageProps) {
  const [category, setCategory] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [lookupOrderId, setLookupOrderId] = useState('');
  const [lookupEmail, setLookupEmail] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [lookupResult, setLookupResult] = useState<{
    order: { id: string; totalUsd: number; paymentStatus: string; paymentMode: string; downloadCount: number };
    downloads: { productId: string; title: string; expiresAt: string; downloadUrl: string }[];
  } | null>(null);

  const selectedProduct = useMemo(
    () => (selectedSlug ? products.find((p) => p.slug === selectedSlug) : undefined),
    [products, selectedSlug]
  );

  const filtered = useMemo(
    () => filterAndSortProducts(products, category, search),
    [products, category, search]
  );

  const handleOrderLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError('');
    setLookupResult(null);
    setLookupBusy(true);
    try {
      const resp = await fetch('/api/orders/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: lookupOrderId.trim().toUpperCase(),
          customerEmail: lookupEmail.trim(),
        }),
      });
      const json = await resp.json();
      if (!resp.ok) {
        setLookupError(json.error || 'Could not locate that order.');
      } else {
        setLookupResult(json);
      }
    } catch {
      setLookupError('Unable to reach order lookup service.');
    } finally {
      setLookupBusy(false);
    }
  };

  // Dedicated Product Detail View (/store/:slug)
  if (selectedSlug) {
    if (!selectedProduct) {
      return (
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-20 pb-16 text-center animate-page-enter">
          <h1 className="font-display text-4xl text-[#E2E5EB] mb-3">Product not found</h1>
          <button
            type="button"
            onClick={() => onNavigate('/store')}
            className="mt-2 px-6 py-2.5 bg-[#00E5FF] text-[#040406] text-xs font-semibold hover:bg-[#38BDF8] transition-colors cursor-pointer"
          >
            Return to Store
          </button>
        </div>
      );
    }

    const contentLines = (selectedProduct.contents || '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    return (
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-12 pb-12 sm:pb-16 animate-page-enter">
        <button
          type="button"
          onClick={() => onNavigate('/store')}
          className="inline-flex items-center gap-2 py-2 text-xs text-[#9AA1AE] hover:text-[#00E5FF] mb-5 sm:mb-8 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Sound Packs
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 lg:gap-14 items-start">
          {/* Sticky Artwork Column */}
          <div className="lg:col-span-6 lg:sticky lg:top-24">
            <div className="aspect-[4/3] sm:aspect-square w-full overflow-hidden bg-[#0B0C10] border border-white/[0.08]">
              <TrackArtwork
                title={selectedProduct.title}
                coverUrl={selectedProduct.coverUrl}
                variant="grid"
                aspectClassName="aspect-[4/3] sm:aspect-square"
              />
            </div>
          </div>

          {/* Contiguous Purchase Module */}
          <div className="lg:col-span-6 space-y-6 sm:space-y-8">
            <div className="space-y-2.5 sm:space-y-3 pb-5 sm:pb-6 border-b border-white/[0.08]">
              <p className="text-xs text-[#38BDF8]">
                {selectedProduct.category}
                {selectedProduct.fileFormat ? ` · ${selectedProduct.fileFormat}` : ''}
                {selectedProduct.sampleCount ? ` · ${selectedProduct.sampleCount} sounds` : ''}
              </p>
              <h1 className="font-display text-3xl sm:text-5xl tracking-[0.06em] text-[#E2E5EB]">
                {selectedProduct.title}
              </h1>
              {selectedProduct.available ? (
                <p className="font-mono tabular-nums text-2xl text-[#00E5FF] pt-1">
                  {formatCurrency(selectedProduct.priceUsd)}
                </p>
              ) : (
                <p className="font-mono text-xs tracking-[0.18em] uppercase text-[#38BDF8] pt-1">
                  Upcoming Release · Price TBA
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
              {selectedProduct.available ? (
                <button
                  type="button"
                  onClick={() => onAddToCart(selectedProduct)}
                  className="min-h-[46px] px-8 py-3.5 bg-[#00E5FF] text-[#040406] text-sm font-semibold hover:bg-[#38BDF8] transition-colors cursor-pointer"
                >
                  Add to Cart
                </button>
              ) : (
                <button
                  type="button"
                  disabled
                  className="min-h-[46px] px-8 py-3.5 border border-white/[0.14] bg-white/[0.03] text-[#9AA1AE] text-sm font-semibold cursor-not-allowed"
                >
                  Coming Soon
                </button>
              )}
              {selectedProduct.previewAudioUrl && (
                <button
                  type="button"
                  onClick={() =>
                    onPlay({
                      id: selectedProduct.id,
                      title: selectedProduct.title,
                      subtitle: `${selectedProduct.category} · Audio Demo`,
                      audioUrl: selectedProduct.previewAudioUrl,
                      coverUrl: selectedProduct.coverUrl,
                    })
                  }
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-3.5 border border-white/[0.14] text-[#E2E5EB] text-sm hover:border-[#00E5FF] hover:text-[#00E5FF] transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  Play Audio Demo
                </button>
              )}
            </div>

            {selectedProduct.description && (
              <div className="space-y-2">
                <h2 className="text-xs font-medium tracking-wider text-[#9AA1AE]">Overview</h2>
                <p className="text-sm text-[#E2E5EB] leading-relaxed whitespace-pre-line">
                  {selectedProduct.description}
                </p>
              </div>
            )}

            {contentLines.length > 0 && (
              <div className="space-y-3 pt-4 border-t border-white/[0.08]">
                <h2 className="text-xs font-medium tracking-wider text-[#9AA1AE]">Included Contents</h2>
                <ul className="space-y-1.5 text-sm text-[#E2E5EB]">
                  {contentLines.map((line, i) => (
                    <li key={i} className="flex items-center gap-2.5">
                      <span className="font-mono text-[11px] text-[#38BDF8] tabular-nums">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {selectedProduct.licenseInfo && (
              <div className="space-y-2 pt-4 border-t border-white/[0.08]">
                <h2 className="text-xs font-medium tracking-wider text-[#9AA1AE]">License Information</h2>
                <p className="text-xs text-[#9AA1AE] leading-relaxed">
                  {selectedProduct.licenseInfo}
                </p>
              </div>
            )}

            <p className="flex items-center gap-2 text-xs text-[#7D8594]">
              <ShieldCheck className="w-4 h-4 shrink-0 text-[#38BDF8]" />
              {selectedProduct.available
                ? 'Delivered via short-lived signed download URL after verified checkout.'
                : 'This sound pack is in preparation and will be available for instant download upon launch.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Store Listing View (/store)
  const categories = ['All', ...PRODUCT_CATEGORIES];

  return (
    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-16 pb-10 sm:pb-12 animate-page-enter">
      <div className="max-w-2xl mb-6 sm:mb-10">
        <p className="text-xs tracking-[0.2em] text-[#38BDF8] mb-2 sm:mb-3">
          {filtered.length > 0 && filtered.every((p) => !p.available)
            ? 'Digital Production Store · Coming Soon'
            : 'Digital Production Store'}
        </p>
        <h1 className="font-display text-4xl sm:text-6xl tracking-[0.06em] text-[#E2E5EB] mb-3 sm:mb-4">
          Sound Packs &amp; One-Shots
        </h1>
        <p className="text-sm sm:text-base text-[#9AA1AE] leading-relaxed">
          {filtered.length > 0 && filtered.every((p) => !p.available)
            ? 'Official drums, melodic loops, and one-shot sound design tools are coming soon. Listen to audio demos below while the final packs are prepared.'
            : 'Precision-crafted drums, melodic loops, and one-shot sound design tools. Protected digital downloads unlocked immediately after verified checkout.'}
        </p>
      </div>

      {/* Category Filter Bar & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 pb-6 sm:pb-8 border-b border-white/[0.08] mb-6 sm:mb-10">
        <div className="flex items-center gap-1.5 overflow-x-auto flex-nowrap sm:flex-wrap no-scrollbar bg-[#0B0C10] p-1 border border-white/[0.08]">
          {categories.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`min-h-[38px] px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#00E5FF] text-[#040406] font-semibold'
                    : 'text-[#9AA1AE] hover:text-[#E2E5EB]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-64 shrink-0">
          <Search className="w-4 h-4 text-[#7D8594] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search sounds..."
            aria-label="Search store products"
            className="w-full pl-10 pr-4 py-3 sm:py-2 bg-[#0B0C10] border border-white/[0.1] focus:border-[#00E5FF] outline-none text-base sm:text-sm text-[#E2E5EB] placeholder:text-[#7D8594]"
          />
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="py-20 text-center border border-white/[0.08] bg-[#0B0C10] mb-16">
          <p className="font-display text-2xl text-[#E2E5EB] mb-2">No products in this selection</p>
          <p className="text-sm text-[#9AA1AE]">Try selecting another category or clearing your search.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-8 mb-14 sm:mb-20">
          {filtered.map((product, idx) => (
            <article
              key={product.id}
              data-testid={`product-card-${product.slug}`}
              className="group bg-[#0B0C10] border border-white/[0.08] hover:border-[#00E5FF]/50 transition-colors flex flex-col"
            >
              <button
                type="button"
                onClick={() => onNavigate(`/store/${product.slug}`)}
                className="relative overflow-hidden cursor-pointer text-left"
                aria-label={`View details for ${product.title}`}
              >
                <TrackArtwork
                  title={product.title}
                  coverUrl={product.coverUrl}
                  variant="grid"
                  index={idx}
                  aspectClassName="aspect-[4/3] sm:aspect-square"
                  className="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              </button>

              <div className="p-4 sm:p-6 flex-1 flex flex-col justify-between gap-4 sm:gap-5">
                <div>
                  <p className="text-xs text-[#38BDF8] mb-1.5">
                    {product.category}
                    {product.sampleCount ? ` · ${product.sampleCount} sounds` : ''}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/store/${product.slug}`)}
                    className="text-left font-display text-2xl tracking-[0.05em] text-[#E2E5EB] hover:text-[#00E5FF] transition-colors cursor-pointer"
                  >
                    {product.title}
                  </button>
                  <p className="text-xs text-[#9AA1AE] mt-2 leading-relaxed line-clamp-2">
                    {product.shortDescription}
                  </p>
                </div>

                <div className="pt-3.5 sm:pt-4 border-t border-white/[0.08] flex items-center justify-between gap-3">
                  {product.available ? (
                    <span className="font-mono tabular-nums text-lg text-[#E2E5EB]">
                      {formatCurrency(product.priceUsd)}
                    </span>
                  ) : (
                    <span className="font-mono text-xs tracking-[0.14em] uppercase text-[#38BDF8]">
                      Coming Soon
                    </span>
                  )}
                  <div className="flex items-center gap-2">
                    {product.previewAudioUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          onPlay({
                            id: product.id,
                            title: product.title,
                            subtitle: `${product.category} · Audio Demo`,
                            audioUrl: product.previewAudioUrl,
                            coverUrl: product.coverUrl,
                          })
                        }
                        aria-label={`Preview audio for ${product.title}`}
                        className="w-10 h-10 flex items-center justify-center border border-white/[0.14] text-[#E2E5EB] hover:border-[#00E5FF] hover:text-[#00E5FF] transition-colors cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {product.available ? (
                      <button
                        type="button"
                        onClick={() => onAddToCart(product)}
                        className="min-h-[40px] px-4 py-2 text-xs font-semibold bg-[#00E5FF] text-[#040406] hover:bg-[#38BDF8] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Add to Cart
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onNavigate(`/store/${product.slug}`)}
                        className="min-h-[40px] px-4 py-2 text-xs text-[#9AA1AE] border border-white/[0.12] hover:border-[#00E5FF]/60 hover:text-[#00E5FF] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Details
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Customer Purchase History & Verified Download Lookup */}
      <section className="border-t border-white/[0.08] pt-10 sm:pt-14">
        <div className="max-w-xl">
          <h2 className="font-display text-3xl tracking-[0.06em] text-[#E2E5EB] mb-2">
            Retrieve Your Downloads
          </h2>
          <p className="text-sm text-[#9AA1AE] mb-6">
            Already purchased a pack? Enter your Order ID and email to generate fresh short-lived signed download links.
          </p>

          <form onSubmit={handleOrderLookup} className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <input
              type="text"
              value={lookupOrderId}
              onChange={(e) => setLookupOrderId(e.target.value)}
              placeholder="Order ID (DG-XXXXXXXX)"
              aria-label="Order ID"
              required
              className="px-3.5 py-3 sm:py-2.5 bg-[#0B0C10] border border-white/[0.1] focus:border-[#00E5FF] outline-none text-base sm:text-sm font-mono text-[#E2E5EB] placeholder:text-[#7D8594]"
            />
            <input
              type="email"
              value={lookupEmail}
              onChange={(e) => setLookupEmail(e.target.value)}
              placeholder="Email used at checkout"
              aria-label="Checkout email"
              required
              className="px-3.5 py-3 sm:py-2.5 bg-[#0B0C10] border border-white/[0.1] focus:border-[#00E5FF] outline-none text-base sm:text-sm text-[#E2E5EB] placeholder:text-[#7D8594]"
            />
            <button
              type="submit"
              disabled={lookupBusy}
              className="sm:col-span-2 w-full sm:w-fit min-h-[44px] px-6 py-2.5 border border-white/[0.16] text-xs font-semibold text-[#E2E5EB] hover:border-[#00E5FF] hover:text-[#00E5FF] transition-colors cursor-pointer"
            >
              {lookupBusy ? 'Verifying...' : 'Verify Order'}
            </button>
          </form>

          {lookupError && <p className="text-xs text-[#FF3B5C]">{lookupError}</p>}

          {lookupResult && (
            <div className="mt-4 p-5 bg-[#0B0C10] border border-white/[0.1] space-y-3">
              <p className="text-xs text-[#9AA1AE]">
                Order <span className="font-mono text-[#00E5FF]">{lookupResult.order.id}</span> ·{' '}
                {lookupResult.order.paymentStatus.toUpperCase()} · {formatCurrency(lookupResult.order.totalUsd)}
              </p>
              {lookupResult.downloads.map((dl) => (
                <div key={dl.productId} className="flex items-center justify-between gap-3 pt-2 border-t border-white/[0.08]">
                  <span className="text-sm text-[#E2E5EB]">{dl.title}</span>
                  <a
                    href={dl.downloadUrl}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#00E5FF] text-[#040406] text-xs font-semibold hover:bg-[#38BDF8] transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
