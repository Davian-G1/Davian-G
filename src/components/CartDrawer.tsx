import { CheckCircle2, Download, ShieldCheck, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import type { CartItem } from '../types';
import { computeCartTotal, formatCurrency } from '../utils/catalogLogic';

interface CheckoutResult {
  orderId: string;
  customerEmail: string;
  totalUsd: number;
  paymentMode: 'test_mode' | 'stripe';
  downloads: {
    productId: string;
    title: string;
    expiresAt: string;
    downloadUrl: string;
  }[];
}

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
}

export function CartDrawer({ open, items, onClose, onRemoveItem, onClearCart }: CartDrawerProps) {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<CheckoutResult | null>(null);

  if (!open) return null;

  const total = computeCartTotal(items);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !email.includes('@')) {
      setError('Enter a valid email address for your digital download receipt.');
      return;
    }
    setSubmitting(true);
    try {
      const resp = await fetch('/api/checkout/create-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerEmail: email.trim(),
          items: items.map((i) => ({ productId: i.product.id })),
        }),
      });
      const json = await resp.json();
      if (!resp.ok) {
        setError(json.error || 'Checkout could not be completed.');
        setSubmitting(false);
        return;
      }
      if (json.mode === 'stripe' && json.checkoutUrl) {
        window.location.assign(json.checkoutUrl);
        return;
      }
      setResult({
        orderId: json.order.id,
        customerEmail: json.order.customerEmail,
        totalUsd: json.order.totalUsd,
        paymentMode: json.order.paymentMode,
        downloads: json.downloads || [],
      });
      onClearCart();
    } catch {
      setError('Unable to connect to the checkout server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-xs"
        aria-hidden="true"
      />
      <aside className="relative z-10 w-full max-w-md h-full glass-panel-strong border-l border-white/[0.1] flex flex-col">
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 sm:py-5 border-b border-white/[0.08]">
          <h2 className="font-display text-2xl tracking-wider text-[#E2E5EB]">
            {result ? 'Order Confirmed' : 'Your Cart'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="w-10 h-10 flex items-center justify-center text-[#9AA1AE] hover:text-[#00E5FF] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 sm:py-6">
          {result ? (
            <div className="space-y-6">
              <div className="flex items-start gap-3 pb-5 border-b border-white/[0.08]">
                <CheckCircle2 className="w-5 h-5 text-[#00E5FF] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#E2E5EB]">
                    Order {result.orderId} verified ({result.paymentMode === 'test_mode' ? 'Test Mode' : 'Paid'})
                  </p>
                  <p className="text-xs text-[#9AA1AE] mt-1">
                    Receipt prepared for {result.customerEmail}. Total: {formatCurrency(result.totalUsd)}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-medium tracking-wider text-[#9AA1AE]">Protected Downloads</h3>
                {result.downloads.map((dl) => (
                  <div
                    key={dl.productId}
                    className="p-4 bg-[#12141A] border border-white/[0.08] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#E2E5EB] truncate">{dl.title}</p>
                      <p className="text-[11px] text-[#9AA1AE] mt-0.5">
                        Signed link expires {new Date(dl.expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    <a
                      href={dl.downloadUrl}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#00E5FF] text-[#040406] text-xs font-semibold hover:bg-[#38BDF8] transition-colors shrink-0 whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </a>
                  </div>
                ))}
              </div>

              <p className="text-xs text-[#9AA1AE] leading-relaxed">
                Save your Order ID (<span className="font-mono text-[#E2E5EB]">{result.orderId}</span>). You can regenerate fresh signed download links anytime from the Store page.
              </p>

              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  onClose();
                }}
                className="w-full py-3 text-sm font-medium border border-white/[0.14] text-[#E2E5EB] hover:border-[#00E5FF] hover:text-[#00E5FF] transition-colors cursor-pointer"
              >
                Continue Exploring
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <p className="font-display text-2xl text-[#E2E5EB] tracking-wide mb-2">Cart is empty</p>
              <p className="text-sm text-[#9AA1AE] max-w-xs">
                Browse DAVIAN G sample packs, one-shots, and drum kits to add sounds to your bag.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-white/[0.08]">
              {items.map(({ product }) => (
                <li key={product.id} className="py-4 flex items-center gap-4">
                  <div className="w-16 h-16 bg-[#12141A] border border-white/[0.08] overflow-hidden shrink-0">
                    {product.coverUrl && (
                      <img
                        src={product.coverUrl}
                        alt={product.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#E2E5EB] truncate">{product.title}</p>
                    <p className="text-xs text-[#9AA1AE] mt-0.5">{product.category}</p>
                    <p className="font-mono tabular-nums text-xs text-[#00E5FF] mt-1">
                      {formatCurrency(product.priceUsd)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(product.id)}
                    aria-label={`Remove ${product.title}`}
                    className="p-2 text-[#9AA1AE] hover:text-[#FF3B5C] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {!result && items.length > 0 && (
          <form onSubmit={handleCheckout} className="px-4 sm:px-6 py-4 sm:py-5 border-t border-white/[0.08] space-y-4 bg-[#040406]">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#9AA1AE]">Total (USD)</span>
              <span className="font-mono tabular-nums text-lg font-medium text-[#E2E5EB]">
                {formatCurrency(total)}
              </span>
            </div>

            <div>
              <label htmlFor="checkout-email" className="block text-xs text-[#9AA1AE] mb-1.5">
                Email for receipt &amp; signed download link
              </label>
              <input
                id="checkout-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@studio.com"
                className="w-full px-3.5 py-3 sm:py-2.5 bg-[#0B0C10] border border-white/[0.12] focus:border-[#00E5FF] outline-none text-base sm:text-sm text-[#E2E5EB]"
              />
            </div>

            {error && <p className="text-xs text-[#FF3B5C]">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] py-3 bg-[#00E5FF] text-[#040406] text-sm font-semibold hover:bg-[#38BDF8] transition-colors disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Verifying Order...' : 'Complete Checkout (Test Mode)'}
            </button>

            <p className="flex items-center gap-1.5 text-[11px] text-[#7D8594]">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[#38BDF8]" />
              Server-verified checkout · No card data stored · Protected ZIP delivery
            </p>
          </form>
        )}
      </aside>
    </div>
  );
}
