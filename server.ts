import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import helmet from 'helmet';
import multer from 'multer';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import { SEED_PRODUCTS } from './src/data/seedCatalog.ts';
import type { OrderRecord } from './src/types.ts';
import { validateUploadFile } from './src/utils/catalogLogic.ts';
import {
  createDownloadToken,
  resolveSafeChildPath,
  verifyDownloadToken,
  verifyStripeWebhookSignature,
} from './src/utils/securityTokens.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = path.resolve(process.cwd());
const STORAGE_ROOT = path.resolve(ROOT_DIR, 'storage');
const PUBLIC_UPLOAD_DIR = path.resolve(STORAGE_ROOT, 'public');
const PREVIEWS_DIR = path.resolve(PUBLIC_UPLOAD_DIR, 'previews');
const PRIVATE_DIR = path.resolve(STORAGE_ROOT, 'private');
const ORDERS_FILE = path.resolve(STORAGE_ROOT, 'orders.json');
const PROCESSED_EVENTS_FILE = path.resolve(STORAGE_ROOT, 'processed_webhooks.json');

const DOWNLOAD_SIGNING_SECRET =
  process.env.DOWNLOAD_SIGNING_SECRET && process.env.DOWNLOAD_SIGNING_SECRET.length >= 16
    ? process.env.DOWNLOAD_SIGNING_SECRET
    : crypto.randomBytes(32).toString('hex');

const ADMIN_ALLOWED_EMAILS = new Set(
  (process.env.ADMIN_ALLOWED_EMAILS || 'mrgarwa017@gmail.com')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

// Load public Firebase config strictly for server-side ID token verification via Identity Toolkit
let FIREBASE_WEB_API_KEY = '';
try {
  const cfgPath = path.resolve(ROOT_DIR, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    FIREBASE_WEB_API_KEY = cfg.apiKey || '';
  }
} catch {
  FIREBASE_WEB_API_KEY = '';
}

// ---------- Storage Bootstrap & Real Starter WAV/ZIP Generator ----------
function ensureDirectories() {
  for (const dir of [STORAGE_ROOT, PUBLIC_UPLOAD_DIR, PREVIEWS_DIR, PRIVATE_DIR]) {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  }
}

function createSynthWavBuffer(
  durationSeconds: number,
  style: 'drums' | 'oneshot' | 'melodic'
): Buffer {
  const sampleRate = 22050;
  const numSamples = Math.floor(sampleRate * durationSeconds);
  const dataBytes = numSamples * 2;
  const buf = Buffer.alloc(44 + dataBytes);

  // RIFF WAVE header
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let s = 0;

    if (style === 'drums') {
      // 120 BPM dark electronic kick + snare + crisp hat groove
      const beat = (t * 2) % 4;
      const localBeat = beat % 1;
      // Kick on 0, 1, 2, 3
      const kickEnv = Math.exp(-localBeat * 14);
      const kickFreq = 46 + 110 * Math.exp(-localBeat * 28);
      const kick = Math.sin(2 * Math.PI * kickFreq * localBeat) * kickEnv * 0.72;
      // Clap/snare on 1 and 3
      const isSnare = Math.floor(beat) === 1 || Math.floor(beat) === 3;
      const snareEnv = isSnare ? Math.exp(-localBeat * 22) : 0;
      const noise = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const snare = noise * snareEnv * 0.35;
      // Offbeat hat
      const hatPos = (t * 4) % 1;
      const hatEnv = Math.exp(-hatPos * 42);
      const hat = noise * hatEnv * 0.14;
      s = kick + snare + hat;
    } else if (style === 'oneshot') {
      // Dark metallic FM pluck + sub swell
      const note = (t * 1.5) % 1;
      const baseFreq = t < 2 ? 110 : t < 4 ? 130.81 : 98;
      const env = Math.exp(-note * 4.5);
      const mod = Math.sin(2 * Math.PI * baseFreq * 3 * note) * Math.exp(-note * 9) * 1.6;
      const pluck = Math.sin(2 * Math.PI * baseFreq * note + mod) * env * 0.52;
      const sub = Math.sin(2 * Math.PI * (baseFreq / 2) * t) * 0.25 * Math.min(1, t / 0.2);
      s = pluck + sub;
    } else {
      // Atmospheric dark minor synth pad progression (A minor -> F -> G -> E)
      const chordIdx = Math.floor(t / 1.5) % 4;
      const chords = [
        [220, 261.63, 329.63],
        [174.61, 220, 261.63],
        [196, 246.94, 293.66],
        [164.81, 207.65, 246.94],
      ];
      const freqs = chords[chordIdx];
      const localT = t % 1.5;
      const env = Math.min(1, localT * 5) * Math.min(1, (1.5 - localT) * 3);
      for (const f of freqs) {
        s += Math.sin(2 * Math.PI * f * t) * 0.14 + Math.sin(2 * Math.PI * (f * 1.004) * t) * 0.08;
      }
      s *= env;
    }

    const clamped = Math.max(-0.98, Math.min(0.98, s));
    buf.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  return buf;
}

// Create a minimal valid uncompressed ZIP buffer (STORE method, CRC32) with zero extra deps
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let j = 0; j < 8; j++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function createZipBuffer(files: { name: string; content: Buffer }[]): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBuf = Buffer.from(file.name, 'utf8');
    const data = file.content;
    const crc = crc32(data);

    const localHeader = Buffer.alloc(30 + nameBuf.length);
    localHeader.writeUInt32LE(0x04034b50, 0); // local file header sig
    localHeader.writeUInt16LE(20, 4); // version needed
    localHeader.writeUInt16LE(0, 6); // flags
    localHeader.writeUInt16LE(0, 8); // STORE
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(data.length, 18);
    localHeader.writeUInt32LE(data.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);
    nameBuf.copy(localHeader, 30);

    const centralHeader = Buffer.alloc(46 + nameBuf.length);
    centralHeader.writeUInt32LE(0x02014b50, 0); // central dir sig
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0, 8);
    centralHeader.writeUInt16LE(0, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(data.length, 20);
    centralHeader.writeUInt32LE(data.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);
    nameBuf.copy(centralHeader, 46);

    localParts.push(localHeader, data);
    centralParts.push(centralHeader);
    offset += localHeader.length + data.length;
  }

  const centralSize = centralParts.reduce((acc, b) => acc + b.length, 0);
  const endRec = Buffer.alloc(22);
  endRec.writeUInt32LE(0x06054b50, 0);
  endRec.writeUInt16LE(0, 4);
  endRec.writeUInt16LE(0, 6);
  endRec.writeUInt16LE(files.length, 8);
  endRec.writeUInt16LE(files.length, 10);
  endRec.writeUInt32LE(centralSize, 12);
  endRec.writeUInt32LE(offset, 16);
  endRec.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, ...centralParts, endRec]);
}

function seedStarterMedia() {
  ensureDirectories();

  const drumWav = createSynthWavBuffer(6, 'drums');
  const oneShotWav = createSynthWavBuffer(6, 'oneshot');
  const melodicWav = createSynthWavBuffer(6, 'melodic');

  const previewMap: [string, Buffer][] = [
    ['obsidian-drum-demo.wav', drumWav],
    ['nocturne-oneshot-demo.wav', oneShotWav],
    ['chrome-melodic-demo.wav', melodicWav],
  ];
  for (const [name, buf] of previewMap) {
    const dest = resolveSafeChildPath(PREVIEWS_DIR, name);
    if (dest && !fs.existsSync(dest)) fs.writeFileSync(dest, buf);
  }

  const zipSpecs: { file: string; title: string; wavName: string; wav: Buffer }[] = [
    { file: 'obsidian-drum-vault.zip', title: 'Obsidian Drum Kit Vol. 1', wavName: 'Obsidian_Drum_Preview.wav', wav: drumWav },
    { file: 'nocturne-one-shots.zip', title: 'Nocturne One-Shot Collection', wavName: 'Nocturne_OneShot_Preview.wav', wav: oneShotWav },
    { file: 'chrome-melodic-stems.zip', title: 'Chrome Melodic Loops', wavName: 'Chrome_Melodic_Preview.wav', wav: melodicWav },
  ];
  for (const spec of zipSpecs) {
    const dest = resolveSafeChildPath(PRIVATE_DIR, spec.file);
    if (dest && !fs.existsSync(dest)) {
      const readme = Buffer.from(
        `DAVIAN G — ${spec.title}\n` +
          `Official Starter Pack Placeholder Archive\n\n` +
          `Replace this ZIP archive with your final commercial sound kit inside\n` +
          `Admin Dashboard -> Sound Packs -> Upload Protected ZIP.\n\n` +
          `License: Royalty-free for independent and commercial music releases.\n` +
          `Reselling or redistributing raw audio files is strictly prohibited.\n`,
        'utf8'
      );
      fs.writeFileSync(dest, createZipBuffer([{ name: 'README_LICENSE.txt', content: readme }, { name: spec.wavName, content: spec.wav }]));
    }
  }
}

// ---------- Persistent JSON Helpers (Server-Side Orders Only) ----------
function readOrders(): OrderRecord[] {
  try {
    if (!fs.existsSync(ORDERS_FILE)) return [];
    const data = JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf8'));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function writeOrders(orders: OrderRecord[]) {
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2), 'utf8');
}

function readProcessedEvents(): Set<string> {
  try {
    if (!fs.existsSync(PROCESSED_EVENTS_FILE)) return new Set();
    const data = JSON.parse(fs.readFileSync(PROCESSED_EVENTS_FILE, 'utf8'));
    return new Set(Array.isArray(data) ? data : []);
  } catch {
    return new Set();
  }
}

function writeProcessedEvents(set: Set<string>) {
  fs.writeFileSync(PROCESSED_EVENTS_FILE, JSON.stringify([...set].slice(-500), null, 2), 'utf8');
}

// ---------- Rate Limiter ----------
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip || 'local'}:${req.path}`;
    const now = Date.now();
    const entry = rateBuckets.get(key);
    if (!entry || entry.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (entry.count >= maxRequests) {
      return res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
    }
    entry.count += 1;
    next();
  };
}

// ---------- Firebase ID Token Verification (No IAM Needed) ----------
interface VerifiedAdmin {
  uid: string;
  email: string;
}

async function requireVerifiedAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    const idToken = header.slice(7).trim();
    if (!idToken || idToken.length > 4096) {
      return res.status(401).json({ error: 'Invalid authentication token.' });
    }
    if (!FIREBASE_WEB_API_KEY) {
      return res.status(503).json({ error: 'Authentication service is not configured.' });
    }

    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_WEB_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );

    if (!resp.ok) {
      return res.status(401).json({ error: 'Session expired or invalid token.' });
    }
    const json = (await resp.json()) as {
      users?: { localId?: string; email?: string; emailVerified?: boolean }[];
    };
    const user = json.users?.[0];
    if (!user || !user.localId || !user.email || user.emailVerified !== true) {
      return res.status(403).json({ error: 'Verified administrator email is required.' });
    }
    if (!ADMIN_ALLOWED_EMAILS.has(user.email.toLowerCase())) {
      return res.status(403).json({ error: 'Access denied for this account.' });
    }

    (req as Request & { adminUser?: VerifiedAdmin }).adminUser = {
      uid: user.localId,
      email: user.email,
    };
    next();
  } catch {
    res.status(500).json({ error: 'Unable to verify authentication session.' });
  }
}

// ---------- Upload Middleware ----------
const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 150 * 1024 * 1024,
    files: 1,
  },
});

// ---------- Request Validation Schemas ----------
const checkoutItemSchema = z.object({
  productId: z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/),
});

const createCheckoutSchema = z.object({
  customerEmail: z.string().email().max(200),
  items: z.array(checkoutItemSchema).min(1).max(20),
});

async function startServer() {
  seedStarterMedia();

  const app = express();
  app.set('trust proxy', 1);

  const isProdMode = process.env.NODE_ENV === 'production';

  // Security headers (iframe-compatible in AI Studio preview and Firebase Google Sign-In popups)
  app.use(
    helmet({
      frameguard: false,
      hsts: isProdMode,
      crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: [
            "'self'",
            "'unsafe-inline'",
            'https://apis.google.com',
            'https://accounts.google.com',
            'https://www.gstatic.com',
            'https://*.firebaseapp.com',
          ],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
          mediaSrc: ["'self'", 'blob:', 'https:'],
          connectSrc: [
            "'self'",
            'https://*.googleapis.com',
            'https://*.firebaseio.com',
            'https://*.firebaseapp.com',
            'https://identitytoolkit.googleapis.com',
            'https://securetoken.googleapis.com',
            'https://firestore.googleapis.com',
            'https://accounts.google.com',
            'https://www.google.com',
            'https://*.gstatic.com',
            'wss://*.firebaseio.com',
            ...(isProdMode ? [] : ['ws:', 'wss:']),
          ],
          frameSrc: [
            "'self'",
            'https://*.firebaseapp.com',
            'https://accounts.google.com',
            'https://www.youtube.com',
            'https://checkout.stripe.com',
          ],
          frameAncestors: [
            "'self'",
            'https://aistudio.google.com',
            'https://*.google.com',
            'https://*.run.app',
          ],
          objectSrc: ["'none'"],
          upgradeInsecureRequests: isProdMode ? [] : null,
        },
      },
    })
  );

  // Stripe webhook requires raw body before express.json()
  app.post(
    '/api/webhooks/stripe',
    express.raw({ type: 'application/json', limit: '2mb' }),
    (req: Request, res: Response) => {
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';
      if (!webhookSecret) {
        return res.status(503).json({ error: 'Stripe webhook secret is not configured.' });
      }
      const rawBody = req.body instanceof Buffer ? req.body.toString('utf8') : '';
      const valid = verifyStripeWebhookSignature(rawBody, req.header('stripe-signature'), webhookSecret);
      if (!valid) {
        return res.status(400).json({ error: 'Invalid webhook signature.' });
      }

      try {
        const event = JSON.parse(rawBody) as {
          id?: string;
          type?: string;
          data?: { object?: { id?: string; metadata?: { orderId?: string }; payment_status?: string } };
        };
        const eventId = event.id;
        if (!eventId) return res.status(400).json({ error: 'Missing event ID.' });

        const processed = readProcessedEvents();
        if (processed.has(eventId)) {
          return res.json({ received: true, duplicate: true });
        }

        if (event.type === 'checkout.session.completed' && event.data?.object?.payment_status === 'paid') {
          const orderId = event.data.object.metadata?.orderId;
          if (orderId) {
            const orders = readOrders();
            const target = orders.find((o) => o.id === orderId);
            if (target && target.paymentStatus !== 'paid') {
              target.paymentStatus = 'paid';
              target.paidAt = new Date().toISOString();
              target.stripeSessionId = event.data.object.id;
              writeOrders(orders);
            }
          }
        }

        processed.add(eventId);
        writeProcessedEvents(processed);
        res.json({ received: true });
      } catch {
        res.status(400).json({ error: 'Malformed webhook payload.' });
      }
    }
  );

  app.use(express.json({ limit: '1mb' }));

  // Serve strictly public audio previews and public admin uploads (NEVER /storage/private!)
  app.use('/api/previews', express.static(PREVIEWS_DIR, { dotfiles: 'deny', index: false }));
  app.use('/api/media', express.static(PUBLIC_UPLOAD_DIR, { dotfiles: 'deny', index: false }));

  // Public store capability status (never leaks secret values!)
  app.get('/api/store/config', (_req, res) => {
    const stripeEnabled = Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);
    res.json({
      paymentMode: stripeEnabled ? 'stripe' : 'test_mode',
      currency: 'USD',
    });
  });

  // Server-side Checkout Session Creation
  app.post('/api/checkout/create-session', rateLimit(15, 60_000), async (req, res) => {
    const parsed = createCheckoutSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please provide a valid email address and at least one item.' });
    }

    const catalogById = new Map(SEED_PRODUCTS.map((p) => [p.id, p]));
    const seen = new Set<string>();
    const verifiedItems: OrderRecord['items'] = [];
    let totalUsd = 0;

    for (const reqItem of parsed.data.items) {
      if (seen.has(reqItem.productId)) continue;
      seen.add(reqItem.productId);
      const product = catalogById.get(reqItem.productId);
      if (!product || !product.available) {
        return res.status(400).json({ error: 'One or more selected products are currently unavailable.' });
      }
      verifiedItems.push({
        productId: product.id,
        title: product.title,
        priceUsd: product.priceUsd,
        privateFileId: product.privateFileId,
      });
      totalUsd += product.priceUsd;
    }

    totalUsd = Math.round(totalUsd * 100) / 100;
    const orderId = `DG-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const stripeKey = process.env.STRIPE_SECRET_KEY || '';
    const stripeWebhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';

    // Hosted Stripe Checkout when legally eligible owner configures provider keys
    if (stripeKey && stripeWebhookSecret) {
      try {
        const origin = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
        const params = new URLSearchParams();
        params.append('mode', 'payment');
        params.append('customer_email', parsed.data.customerEmail);
        params.append('success_url', `${origin}/store?order=${encodeURIComponent(orderId)}&status=check`);
        params.append('cancel_url', `${origin}/store`);
        params.append('metadata[orderId]', orderId);
        verifiedItems.forEach((item, idx) => {
          params.append(`line_items[${idx}][price_data][currency]`, 'usd');
          params.append(`line_items[${idx}][price_data][unit_amount]`, String(Math.round(item.priceUsd * 100)));
          params.append(`line_items[${idx}][price_data][product_data][name]`, item.title);
          params.append(`line_items[${idx}][quantity]`, '1');
        });

        const stripeResp = await fetch('https://api.stripe.com/v1/checkout/sessions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${stripeKey}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: params.toString(),
        });

        const session = (await stripeResp.json()) as { id?: string; url?: string; error?: { message?: string } };
        if (!stripeResp.ok || !session.url) {
          return res.status(502).json({ error: session.error?.message || 'Unable to start payment session.' });
        }

        const orders = readOrders();
        orders.unshift({
          id: orderId,
          customerEmail: parsed.data.customerEmail,
          items: verifiedItems,
          totalUsd,
          currency: 'USD',
          paymentMode: 'stripe',
          paymentStatus: 'pending',
          createdAt: new Date().toISOString(),
          downloadCount: 0,
          stripeSessionId: session.id,
        });
        writeOrders(orders);

        return res.json({ mode: 'stripe', orderId, checkoutUrl: session.url });
      } catch {
        return res.status(502).json({ error: 'Unable to reach payment provider.' });
      }
    }

    // Verified Test Mode Sandbox (no real card charged)
    const nowIso = new Date().toISOString();
    const order: OrderRecord = {
      id: orderId,
      customerEmail: parsed.data.customerEmail,
      items: verifiedItems,
      totalUsd,
      currency: 'USD',
      paymentMode: 'test_mode',
      paymentStatus: 'paid',
      createdAt: nowIso,
      paidAt: nowIso,
      downloadCount: 0,
    };

    const orders = readOrders();
    orders.unshift(order);
    writeOrders(orders);

    const downloads = verifiedItems.map((item) => {
      const { token, exp } = createDownloadToken(order.id, item.productId, DOWNLOAD_SIGNING_SECRET, 900);
      return {
        productId: item.productId,
        title: item.title,
        expiresAt: new Date(exp * 1000).toISOString(),
        downloadUrl: `/api/downloads/${encodeURIComponent(order.id)}/${encodeURIComponent(item.productId)}?token=${token}&exp=${exp}`,
      };
    });

    res.json({
      mode: 'test_mode',
      order: {
        id: order.id,
        customerEmail: order.customerEmail,
        totalUsd: order.totalUsd,
        currency: order.currency,
        paymentMode: order.paymentMode,
        paymentStatus: order.paymentStatus,
        createdAt: order.createdAt,
        paidAt: order.paidAt,
        items: order.items.map((i) => ({ productId: i.productId, title: i.title, priceUsd: i.priceUsd })),
      },
      downloads,
    });
  });

  // Customer Order Lookup & Fresh Signed Download Links
  app.post('/api/orders/lookup', rateLimit(20, 60_000), (req, res) => {
    const schema = z.object({
      orderId: z.string().regex(/^DG-[A-Z0-9]{8}$/),
      customerEmail: z.string().email().max(200),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Enter a valid Order ID (e.g., DG-XXXXXXXX) and email.' });
    }
    const orders = readOrders();
    const order = orders.find(
      (o) =>
        o.id === parsed.data.orderId &&
        o.customerEmail.toLowerCase() === parsed.data.customerEmail.toLowerCase()
    );
    if (!order) {
      return res.status(404).json({ error: 'No matching order was found.' });
    }

    const downloads =
      order.paymentStatus === 'paid'
        ? order.items.map((item) => {
            const { token, exp } = createDownloadToken(order.id, item.productId, DOWNLOAD_SIGNING_SECRET, 900);
            return {
              productId: item.productId,
              title: item.title,
              expiresAt: new Date(exp * 1000).toISOString(),
              downloadUrl: `/api/downloads/${encodeURIComponent(order.id)}/${encodeURIComponent(item.productId)}?token=${token}&exp=${exp}`,
            };
          })
        : [];

    res.json({
      order: {
        id: order.id,
        totalUsd: order.totalUsd,
        currency: order.currency,
        paymentMode: order.paymentMode,
        paymentStatus: order.paymentStatus,
        createdAt: order.createdAt,
        downloadCount: order.downloadCount,
        items: order.items.map((i) => ({ productId: i.productId, title: i.title, priceUsd: i.priceUsd })),
      },
      downloads,
    });
  });

  // Protected Digital Download Delivery (short-lived HMAC signed token required)
  app.get('/api/downloads/:orderId/:productId', rateLimit(30, 60_000), (req, res) => {
    const orderId = String(req.params.orderId || '');
    const productId = String(req.params.productId || '');
    const token = String(req.query.token || '');
    const exp = Number(req.query.exp);

    const check = verifyDownloadToken(orderId, productId, token, exp, DOWNLOAD_SIGNING_SECRET);
    if (!check.valid) {
      return res.status(403).json({ error: check.reason || 'Unauthorized download request.' });
    }

    const orders = readOrders();
    const order = orders.find((o) => o.id === orderId);
    if (!order || order.paymentStatus !== 'paid') {
      return res.status(403).json({ error: 'Order entitlement could not be verified.' });
    }

    const item = order.items.find((i) => i.productId === productId);
    if (!item || !item.privateFileId) {
      return res.status(404).json({ error: 'Purchased file is not yet attached to this product.' });
    }

    const filePath = resolveSafeChildPath(PRIVATE_DIR, item.privateFileId);
    if (!filePath || !fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Download archive not found on server.' });
    }

    order.downloadCount += 1;
    writeOrders(orders);

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${path.basename(filePath)}"`);
    res.setHeader('Cache-Control', 'no-store');
    fs.createReadStream(filePath).pipe(res);
  });

  // ---------- Protected Admin Endpoints ----------
  app.get('/api/admin/orders', requireVerifiedAdmin, (_req, res) => {
    const orders = readOrders();
    res.json({
      totalOrders: orders.length,
      paidOrders: orders.filter((o) => o.paymentStatus === 'paid').length,
      totalRevenueUsd: Math.round(
        orders.filter((o) => o.paymentStatus === 'paid').reduce((sum, o) => sum + o.totalUsd, 0) * 100
      ) / 100,
      orders: orders.map((o) => ({
        id: o.id,
        customerEmail: o.customerEmail,
        items: o.items.map((i) => ({ productId: i.productId, title: i.title, priceUsd: i.priceUsd })),
        totalUsd: o.totalUsd,
        currency: o.currency,
        paymentMode: o.paymentMode,
        paymentStatus: o.paymentStatus,
        createdAt: o.createdAt,
        paidAt: o.paidAt,
        downloadCount: o.downloadCount,
      })),
    });
  });

  app.post(
    '/api/admin/upload',
    rateLimit(30, 60_000),
    requireVerifiedAdmin,
    uploadMiddleware.single('file'),
    (req, res) => {
      const file = req.file;
      const kindRaw = String(req.body?.kind || 'image');
      if (!file) {
        return res.status(400).json({ error: 'No file provided.' });
      }
      if (kindRaw !== 'image' && kindRaw !== 'audio' && kindRaw !== 'zip') {
        return res.status(400).json({ error: 'Invalid upload kind.' });
      }

      const check = validateUploadFile(file.originalname, file.mimetype, file.size, kindRaw);
      if (!check.valid) {
        return res.status(400).json({ error: check.error || 'File rejected.' });
      }

      const ext = path.extname(file.originalname).toLowerCase();
      const baseSlug = path
        .basename(file.originalname, ext)
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '-')
        .replace(/-+/g, '-')
        .slice(0, 48);
      const safeName = `${baseSlug || 'asset'}-${crypto.randomBytes(4).toString('hex')}${ext}`;

      if (kindRaw === 'zip') {
        const dest = resolveSafeChildPath(PRIVATE_DIR, safeName);
        if (!dest) return res.status(400).json({ error: 'Invalid destination path.' });
        fs.writeFileSync(dest, file.buffer);
        return res.json({
          privateFileId: safeName,
          filename: file.originalname,
          sizeBytes: file.size,
          mimeType: file.mimetype,
        });
      }

      const dest = resolveSafeChildPath(PUBLIC_UPLOAD_DIR, safeName);
      if (!dest) return res.status(400).json({ error: 'Invalid destination path.' });
      fs.writeFileSync(dest, file.buffer);

      return res.json({
        url: `/api/media/${safeName}`,
        filename: file.originalname,
        sizeBytes: file.size,
        mimeType: file.mimetype,
      });
    }
  );

  // Vite middleware in dev vs static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DAVIAN G 2.0 server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
