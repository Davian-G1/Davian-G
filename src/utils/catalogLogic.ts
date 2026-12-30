export interface CountdownResult {
  isSet: boolean;
  isPast: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  label: string;
}

export function calculateCountdown(releaseDateIso?: string, nowMs: number = Date.now()): CountdownResult {
  if (!releaseDateIso || !releaseDateIso.trim()) {
    return {
      isSet: false,
      isPast: false,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      label: 'Coming Soon',
    };
  }

  const targetMs = Date.parse(releaseDateIso);
  if (Number.isNaN(targetMs)) {
    return {
      isSet: false,
      isPast: false,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      label: 'Coming Soon',
    };
  }

  const diff = targetMs - nowMs;
  if (diff <= 0) {
    return {
      isSet: true,
      isPast: true,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      label: 'Out Now',
    };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    isSet: true,
    isPast: false,
    days,
    hours,
    minutes,
    seconds,
    label: `${days}d ${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`,
  };
}

export function sanitizeExternalUrl(raw?: string): string {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) {
    return trimmed.startsWith('//') ? '' : trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
}

export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) && amount >= 0 ? amount : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const val = bytes / Math.pow(1024, idx);
  return `${val >= 10 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`;
}

export function computeCartTotal(items: { product: { priceUsd: number; id: string } }[]): number {
  const seen = new Set<string>();
  let total = 0;
  for (const item of items) {
    if (seen.has(item.product.id)) continue;
    seen.add(item.product.id);
    if (Number.isFinite(item.product.priceUsd) && item.product.priceUsd >= 0) {
      total += item.product.priceUsd;
    }
  }
  return Math.round(total * 100) / 100;
}

export function filterAndSortProducts<
  T extends { title: string; category: string; shortDescription?: string; sortOrder: number; status: string }
>(products: T[], category: string, searchQuery: string, includeUnpublished = false): T[] {
  const q = searchQuery.trim().toLowerCase();
  return products
    .filter((p) => (includeUnpublished ? true : p.status === 'published'))
    .filter((p) => category === 'All' || p.category === category)
    .filter((p) => {
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.shortDescription || '').toLowerCase().includes(q)
      );
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export const LATEST_RELEASE_ORDER = [
  'man-of-war',
  'naran',
  'circuits',
  'ignition',
  'infinite',
  'adicta',
  'ishq',
] as const;

export const REMOVED_RELEASE_IDS = new Set<string>(['we-fly', 'humnava', 'freya']);

export function sortReleasesLatestFirst<T extends { id: string; sortOrder: number }>(tracks: T[]): T[] {
  const rank = new Map<string, number>();
  LATEST_RELEASE_ORDER.forEach((id, idx) => rank.set(id, idx));

  return tracks
    .filter((t) => !REMOVED_RELEASE_IDS.has(t.id))
    .sort((a, b) => {
      const ra = rank.has(a.id) ? rank.get(a.id)! : Number.MAX_SAFE_INTEGER;
      const rb = rank.has(b.id) ? rank.get(b.id)! : Number.MAX_SAFE_INTEGER;
      if (ra !== rb) return ra - rb;
      return a.sortOrder - b.sortOrder;
    });
}

export const COMING_SOON_PRODUCT_IDS = new Set<string>([
  'obsidian-drum-vault',
  'nocturne-one-shots',
  'chrome-melodic-stems',
]);

export function normalizeStoreProducts<T extends { id: string; available: boolean; sortOrder: number }>(
  products: T[]
): T[] {
  return [...products]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((p) => (COMING_SOON_PRODUCT_IDS.has(p.id) ? { ...p, available: false } : p));
}

const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const ALLOWED_AUDIO_EXTS = new Set(['.mp3', '.wav', '.ogg', '.m4a']);
const ALLOWED_ZIP_EXTS = new Set(['.zip']);

export function validateUploadFile(
  filename: string,
  mimeType: string,
  sizeBytes: number,
  kind: 'image' | 'audio' | 'zip'
): { valid: boolean; error?: string } {
  const dot = filename.lastIndexOf('.');
  const ext = dot >= 0 ? filename.slice(dot).toLowerCase() : '';
  const maxImageBytes = 10 * 1024 * 1024;
  const maxAudioBytes = 25 * 1024 * 1024;
  const maxZipBytes = 150 * 1024 * 1024;

  if (sizeBytes <= 0) {
    return { valid: false, error: 'File is empty.' };
  }

  if (kind === 'image') {
    if (!ALLOWED_IMAGE_EXTS.has(ext) || !mimeType.startsWith('image/')) {
      return { valid: false, error: 'Only JPG, PNG, and WebP images are permitted.' };
    }
    if (sizeBytes > maxImageBytes) {
      return { valid: false, error: 'Image must be 10 MB or smaller.' };
    }
    return { valid: true };
  }

  if (kind === 'audio') {
    if (!ALLOWED_AUDIO_EXTS.has(ext) || !mimeType.startsWith('audio/')) {
      return { valid: false, error: 'Only MP3, WAV, OGG, and M4A audio files are permitted.' };
    }
    if (sizeBytes > maxAudioBytes) {
      return { valid: false, error: 'Audio preview must be 25 MB or smaller.' };
    }
    return { valid: true };
  }

  if (!ALLOWED_ZIP_EXTS.has(ext) || !['application/zip', 'application/x-zip-compressed', 'application/octet-stream'].includes(mimeType)) {
    return { valid: false, error: 'Digital products must be uploaded as a .zip archive.' };
  }
  if (sizeBytes > maxZipBytes) {
    return { valid: false, error: 'ZIP archive must be 150 MB or smaller.' };
  }
  return { valid: true };
}
