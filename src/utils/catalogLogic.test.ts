import assert from 'node:assert/strict';
import test from 'node:test';
import { SEED_PRODUCTS, SEED_RELEASED_MUSIC, SEED_UPCOMING_RELEASES } from '../data/seedCatalog';
import {
  calculateCountdown,
  computeCartTotal,
  filterAndSortProducts,
  formatCurrency,
  normalizeStoreProducts,
  sanitizeExternalUrl,
  slugify,
  sortReleasesLatestFirst,
  validateUploadFile,
} from './catalogLogic';

test('seed catalog contains exact 11 released tracks and 2 upcoming releases', () => {
  assert.equal(SEED_RELEASED_MUSIC.length, 11);
  const titles = SEED_RELEASED_MUSIC.map((t) => t.title);
  assert.deepEqual(titles, [
    'Man of War',
    'Naran',
    'Circuits',
    'Ignition',
    'Infinite',
    'Adicta',
    'Ishq',
    'Moment',
    'Grynn',
    'Stranger',
    'Heartless',
  ]);
  const upcomingTitles = SEED_UPCOMING_RELEASES.map((r) => r.title);
  assert.deepEqual(upcomingTitles, ['REFLECTIONS', 'REVENANT']);
});

test('sortReleasesLatestFirst enforces exact latest-first order even over legacy sortOrder values and hides removed tracks', () => {
  const legacy = [
    { id: 'adicta', sortOrder: 1 },
    { id: 'freya', sortOrder: 2 },
    { id: 'ishq', sortOrder: 3 },
    { id: 'we-fly', sortOrder: 6 },
    { id: 'humnava', sortOrder: 8 },
    { id: 'heartless', sortOrder: 9 },
    { id: 'man-of-war', sortOrder: 10 },
    { id: 'circuits', sortOrder: 11 },
    { id: 'naran', sortOrder: 12 },
    { id: 'ignition', sortOrder: 13 },
    { id: 'infinite', sortOrder: 14 },
  ];
  assert.deepEqual(
    sortReleasesLatestFirst(legacy).map((t) => t.id),
    ['man-of-war', 'naran', 'circuits', 'ignition', 'infinite', 'adicta', 'ishq', 'heartless']
  );
});

test('all 11 released tracks include official HTTPS preview audio URLs', () => {
  for (const track of SEED_RELEASED_MUSIC) {
    const preview = track.previewAudioUrl || '';
    assert.ok(
      preview.startsWith('https://p.scdn.co/mp3-preview/') ||
        preview.startsWith('https://audio-ssl.itunes.apple.com/'),
      `Missing official preview URL for ${track.id}`
    );
  }
});

test('normalizeStoreProducts marks starter sound packs coming soon even over legacy available: true flags', () => {
  assert.ok(SEED_PRODUCTS.every((p) => p.available === false));
  const legacy = [
    { id: 'obsidian-drum-vault', available: true, sortOrder: 2 },
    { id: 'nocturne-one-shots', available: true, sortOrder: 1 },
    { id: 'chrome-melodic-stems', available: true, sortOrder: 3 },
    { id: 'future-custom-pack', available: true, sortOrder: 4 },
  ];
  const normalized = normalizeStoreProducts(legacy);
  assert.deepEqual(
    normalized.map((p) => [p.id, p.available]),
    [
      ['nocturne-one-shots', false],
      ['obsidian-drum-vault', false],
      ['chrome-melodic-stems', false],
      ['future-custom-pack', true],
    ]
  );
});

test('calculateCountdown handles unset, invalid, past, and future dates accurately', () => {
  assert.equal(calculateCountdown('').isSet, false);
  assert.equal(calculateCountdown('').label, 'Coming Soon');
  assert.equal(calculateCountdown('not-a-date').isSet, false);

  const now = Date.UTC(2026, 11, 30, 0, 0, 0);
  const past = new Date(now - 60_000).toISOString();
  assert.equal(calculateCountdown(past, now).isPast, true);
  assert.equal(calculateCountdown(past, now).label, 'Out Now');

  const future = new Date(now + (2 * 86400 + 3 * 3600 + 4 * 60 + 5) * 1000).toISOString();
  const res = calculateCountdown(future, now);
  assert.equal(res.isSet, true);
  assert.equal(res.isPast, false);
  assert.equal(res.days, 2);
  assert.equal(res.hours, 3);
  assert.equal(res.minutes, 4);
  assert.equal(res.seconds, 5);
});

test('sanitizeExternalUrl blocks javascript:, data:, and protocol-relative URLs', () => {
  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeExternalUrl('//evil.example/x'), '');
  assert.equal(sanitizeExternalUrl('https://open.spotify.com/artist/4rHtfPh2FfqAsYxA601mxL'), 'https://open.spotify.com/artist/4rHtfPh2FfqAsYxA601mxL');
  assert.equal(sanitizeExternalUrl('/api/previews/demo.wav'), '/api/previews/demo.wav');
});

test('cart total deduplicates identical products and formats currency', () => {
  const total = computeCartTotal([
    { product: { id: 'a', priceUsd: 24 } },
    { product: { id: 'a', priceUsd: 24 } },
    { product: { id: 'b', priceUsd: 19.5 } },
  ]);
  assert.equal(total, 43.5);
  assert.equal(formatCurrency(24), '$24');
  assert.equal(formatCurrency(19.5), '$19.50');
});

test('filterAndSortProducts respects published status, category, and search query', () => {
  const sample = [
    { title: 'Obsidian Drums', category: 'Drum Sounds', shortDescription: 'punchy kicks', sortOrder: 2, status: 'published' },
    { title: 'Secret Draft', category: 'Drum Sounds', shortDescription: 'hidden', sortOrder: 1, status: 'draft' },
    { title: 'Nocturne Keys', category: 'Melodic Sounds', shortDescription: 'dark keys', sortOrder: 1, status: 'published' },
  ];
  assert.equal(filterAndSortProducts(sample, 'All', '').length, 2);
  assert.equal(filterAndSortProducts(sample, 'Drum Sounds', '').length, 1);
  assert.equal(filterAndSortProducts(sample, 'All', 'keys')[0].title, 'Nocturne Keys');
});

test('validateUploadFile rejects executable extensions and oversized files', () => {
  assert.equal(validateUploadFile('malware.exe', 'application/octet-stream', 100, 'image').valid, false);
  assert.equal(validateUploadFile('shell.php.jpg', 'text/php', 100, 'image').valid, false);
  assert.equal(validateUploadFile('cover.webp', 'image/webp', 50_000, 'image').valid, true);
  assert.equal(validateUploadFile('demo.wav', 'audio/wav', 500_000, 'audio').valid, true);
  assert.equal(validateUploadFile('kit.zip', 'application/zip', 1_000_000, 'zip').valid, true);
  assert.equal(validateUploadFile('kit.zip', 'application/zip', 200 * 1024 * 1024, 'zip').valid, false);
});

test('slugify produces clean safe IDs', () => {
  assert.equal(slugify('Man of War!!'), 'man-of-war');
  assert.equal(slugify('Obsidian_Drum Kit v1'), 'obsidian-drum-kit-v1');
});
