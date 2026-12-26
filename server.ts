import express, { type NextFunction, type Request, type Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.disable('x-powered-by');
app.set('trust proxy', 1);

// Security headers (keep iframe & mobile webview compatible)
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
  next();
});

app.use(express.json({ limit: '256kb' }));

// Lightweight in-memory rate limiter
interface RateBucket {
  count: number;
  resetAt: number;
}
const rateBuckets = new Map<string, RateBucket>();

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function createRateLimiter(bucketName: string, maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const key = `${bucketName}:${getClientIp(req)}`;
    const existing = rateBuckets.get(key);
    if (!existing || now > existing.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (existing.count >= maxRequests) {
      const retrySec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retrySec));
      res.status(429).json({
        error: `Too many requests. Please wait ${retrySec} seconds and try again.`,
      });
      return;
    }
    existing.count += 1;
    next();
  };
}

// Periodically prune expired rate-limit buckets and tokens
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of rateBuckets.entries()) {
    if (now > v.resetAt) rateBuckets.delete(k);
  }
  for (const [t, exp] of adminSessions.entries()) {
    if (now > exp) adminSessions.delete(t);
  }
  for (const [ip, rec] of failedAttempts.entries()) {
    if (rec.lockedUntil && now > rec.lockedUntil && now - rec.lastAt > LOCKOUT_MS) {
      failedAttempts.delete(ip);
    }
  }
}, 5 * 60 * 1000).unref();

// --- Server-side Admin Passcode Auth (scrypt + random salt + timingSafeEqual) ---
interface StoredHash {
  salt: string;
  hash: string;
}

const SESSION_TTL_MS = 30 * 60 * 1000; // 30 minutes
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

let claimedAdminHash: StoredHash | null = null;
const adminSessions = new Map<string, number>();
const failedAttempts = new Map<string, { count: number; lastAt: number; lockedUntil: number }>();

function hashPasscode(passcode: string, saltHex?: string): StoredHash {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyPasscode(candidate: string, stored: StoredHash): boolean {
  const candidateHash = crypto.scryptSync(candidate, stored.salt, 64);
  const storedBuf = Buffer.from(stored.hash, 'hex');
  if (candidateHash.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(candidateHash, storedBuf);
}

function getEnvPasscodeHash(): StoredHash | null {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (!envPass) return null;
  // Deterministic salt per process start for env check; timingSafeEqual still prevents side-channel leaks
  return hashPasscode(envPass, ENV_SALT);
}

const ENV_SALT = crypto.randomBytes(16).toString('hex');

function getActiveAdminSource(): 'env' | 'claimed' | 'none' {
  if (process.env.ADMIN_PASSCODE?.trim()) return 'env';
  if (claimedAdminHash) return 'claimed';
  return 'none';
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

function isValidAdminSession(req: Request): boolean {
  const token = extractBearerToken(req);
  if (!token) return false;
  const exp = adminSessions.get(token);
  if (!exp) return false;
  if (Date.now() > exp) {
    adminSessions.delete(token);
    return false;
  }
  return true;
}

function issueSessionToken(): { token: string; expiresInMs: number } {
  const token = crypto.randomBytes(32).toString('hex');
  adminSessions.set(token, Date.now() + SESSION_TTL_MS);
  return { token, expiresInMs: SESSION_TTL_MS };
}

const adminRateLimiter = createRateLimiter('admin', 20, 60 * 1000);
const aiRateLimiter = createRateLimiter('ai', 15, 60 * 1000);

app.get('/api/admin/status', adminRateLimiter, (req: Request, res: Response) => {
  const source = getActiveAdminSource();
  res.json({
    configured: source !== 'none',
    source,
    persistent: source === 'env',
    authenticated: isValidAdminSession(req),
  });
});

app.post('/api/admin/setup', adminRateLimiter, (req: Request, res: Response) => {
  if (getActiveAdminSource() !== 'none') {
    res.status(409).json({
      error: 'Admin passcode is already configured. Please sign in instead.',
    });
    return;
  }

  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
  if (passcode.length < 6 || passcode.length > 64) {
    res.status(400).json({
      error: 'Please choose an Admin passcode between 6 and 64 characters.',
    });
    return;
  }

  claimedAdminHash = hashPasscode(passcode);
  const { token, expiresInMs } = issueSessionToken();
  res.status(201).json({ token, expiresInMs, source: 'claimed', persistent: false });
});

app.post('/api/admin/login', adminRateLimiter, (req: Request, res: Response) => {
  const ip = getClientIp(req);
  const now = Date.now();
  const attempt = failedAttempts.get(ip);

  if (attempt && attempt.lockedUntil > now) {
    const minsLeft = Math.max(1, Math.ceil((attempt.lockedUntil - now) / 60000));
    res.status(429).json({
      error: `Too many wrong attempts. Admin login is locked for ${minsLeft} minute(s).`,
    });
    return;
  }

  const source = getActiveAdminSource();
  if (source === 'none') {
    res.status(409).json({
      error: 'Admin passcode is not set yet. Complete first-run setup first.',
    });
    return;
  }

  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
  if (!passcode) {
    res.status(400).json({ error: 'Please enter the Admin passcode.' });
    return;
  }

  const targetHash = source === 'env' ? getEnvPasscodeHash()! : claimedAdminHash!;
  const matched = verifyPasscode(passcode, targetHash);

  if (!matched) {
    const prev = failedAttempts.get(ip);
    const nextCount = prev && now - prev.lastAt < LOCKOUT_MS ? prev.count + 1 : 1;
    const lockedUntil = nextCount >= MAX_FAILED_ATTEMPTS ? now + LOCKOUT_MS : 0;
    failedAttempts.set(ip, { count: nextCount, lastAt: now, lockedUntil });
    const remaining = Math.max(0, MAX_FAILED_ATTEMPTS - nextCount);
    res.status(401).json({
      error:
        lockedUntil > 0
          ? 'Too many wrong attempts. Admin login locked for 15 minutes.'
          : `Incorrect Admin passcode. ${remaining} attempt(s) left before lockout.`,
    });
    return;
  }

  failedAttempts.delete(ip);
  const { token, expiresInMs } = issueSessionToken();
  res.json({ token, expiresInMs, source });
});

app.post('/api/admin/change-password', adminRateLimiter, (req: Request, res: Response) => {
  if (!isValidAdminSession(req)) {
    res.status(401).json({ error: 'Admin session expired. Please sign in again.' });
    return;
  }

  if (getActiveAdminSource() === 'env') {
    res.status(400).json({
      error: 'Admin passcode is managed via Settings > Secrets (ADMIN_PASSCODE). Update it there.',
    });
    return;
  }

  const currentPasscode =
    typeof req.body?.currentPasscode === 'string' ? req.body.currentPasscode.trim() : '';
  if (!currentPasscode || !claimedAdminHash || !verifyPasscode(currentPasscode, claimedAdminHash)) {
    res.status(401).json({ error: 'Current Admin passcode is incorrect.' });
    return;
  }

  const newPasscode = typeof req.body?.newPasscode === 'string' ? req.body.newPasscode.trim() : '';
  if (newPasscode.length < 6 || newPasscode.length > 64) {
    res.status(400).json({
      error: 'New Admin passcode must be between 6 and 64 characters.',
    });
    return;
  }

  claimedAdminHash = hashPasscode(newPasscode);
  // Invalidate all other existing tokens and issue a fresh one
  adminSessions.clear();
  const { token, expiresInMs } = issueSessionToken();
  res.json({ ok: true, token, expiresInMs });
});

app.post('/api/admin/logout', adminRateLimiter, (req: Request, res: Response) => {
  const token = extractBearerToken(req);
  if (token) adminSessions.delete(token);
  res.json({ ok: true });
});

// --- Razorpay Payment Gateway (Server-Side Order Creation & HMAC Signature Verification) ---
interface PendingRazorpayOrder {
  orderId: string;
  bookingId: string;
  invoiceNo: string;
  amountPaise: number;
  createdAt: number;
  verified: boolean;
}

const RAZORPAY_ORDER_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const pendingRazorpayOrders = new Map<string, PendingRazorpayOrder>();
const razorpayRateLimiter = createRateLimiter('razorpay', 25, 60 * 1000);

setInterval(() => {
  const now = Date.now();
  for (const [id, rec] of pendingRazorpayOrders.entries()) {
    if (now - rec.createdAt > RAZORPAY_ORDER_TTL_MS) {
      pendingRazorpayOrders.delete(id);
    }
  }
}, 5 * 60 * 1000).unref();

function getRazorpayConfig(): {
  configured: boolean;
  keyId: string | null;
  keySecret: string | null;
  mode: 'live' | 'test' | 'unconfigured';
} {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || '';
  if (!keyId || !keySecret || keyId === 'MY_RAZORPAY_KEY_ID' || keySecret === 'MY_RAZORPAY_KEY_SECRET') {
    return { configured: false, keyId: null, keySecret: null, mode: 'unconfigured' };
  }
  const mode = keyId.startsWith('rzp_live_') ? 'live' : 'test';
  return { configured: true, keyId, keySecret, mode };
}

function razorpayAuthHeader(keyId: string, keySecret: string): string {
  return `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`;
}

app.get('/api/razorpay/config', razorpayRateLimiter, (_req: Request, res: Response) => {
  const cfg = getRazorpayConfig();
  res.json({
    configured: cfg.configured,
    mode: cfg.mode,
    keyId: cfg.configured ? cfg.keyId : null,
  });
});

app.post('/api/razorpay/create-order', razorpayRateLimiter, async (req: Request, res: Response) => {
  const cfg = getRazorpayConfig();
  if (!cfg.configured || !cfg.keyId || !cfg.keySecret) {
    res.status(503).json({
      error:
        'Razorpay keys are not configured in Settings > Secrets yet. Please use Direct UPI + UTR verification.',
    });
    return;
  }

  const bookingId = typeof req.body?.bookingId === 'string' ? req.body.bookingId.trim() : '';
  const invoiceNo = typeof req.body?.invoiceNo === 'string' ? req.body.invoiceNo.trim().slice(0, 32) : '';
  const amountInr = Math.round(Number(req.body?.amountInr));

  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(bookingId)) {
    res.status(400).json({ error: 'Invalid booking reference.' });
    return;
  }
  if (!Number.isFinite(amountInr) || amountInr < 1 || amountInr > 10000000) {
    res.status(400).json({ error: 'Payment amount must be between ₹1 and ₹1,00,00,000.' });
    return;
  }

  const amountPaise = amountInr * 100;
  const receipt = (invoiceNo || bookingId).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || `bk_${Date.now()}`;

  try {
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: razorpayAuthHeader(cfg.keyId, cfg.keySecret),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt,
        notes: {
          bookingId,
          invoiceNo: receipt,
        },
      }),
    });

    const data = (await rzpRes.json()) as {
      id?: string;
      amount?: number;
      currency?: string;
      error?: { description?: string };
    };

    if (!rzpRes.ok || !data.id) {
      console.error('[Razorpay Order Error]', data.error?.description || rzpRes.status);
      res.status(502).json({
        error: data.error?.description || 'Unable to create Razorpay order right now.',
      });
      return;
    }

    pendingRazorpayOrders.set(data.id, {
      orderId: data.id,
      bookingId,
      invoiceNo: receipt,
      amountPaise,
      createdAt: Date.now(),
      verified: false,
    });

    res.json({
      orderId: data.id,
      amount: data.amount ?? amountPaise,
      currency: data.currency || 'INR',
      keyId: cfg.keyId,
      mode: cfg.mode,
    });
  } catch (err: unknown) {
    console.error('[Razorpay Order Exception]', err instanceof Error ? err.message : err);
    res.status(502).json({ error: 'Could not reach Razorpay servers. Please try again.' });
  }
});

app.post('/api/razorpay/verify', razorpayRateLimiter, async (req: Request, res: Response) => {
  const cfg = getRazorpayConfig();
  if (!cfg.configured || !cfg.keyId || !cfg.keySecret) {
    res.status(503).json({ error: 'Razorpay is not configured on this server.' });
    return;
  }

  const bookingId = typeof req.body?.bookingId === 'string' ? req.body.bookingId.trim() : '';
  const orderId = typeof req.body?.razorpay_order_id === 'string' ? req.body.razorpay_order_id.trim() : '';
  const paymentId = typeof req.body?.razorpay_payment_id === 'string' ? req.body.razorpay_payment_id.trim() : '';
  const signature = typeof req.body?.razorpay_signature === 'string' ? req.body.razorpay_signature.trim() : '';

  if (
    !/^order_[a-zA-Z0-9]+$/.test(orderId) ||
    !/^pay_[a-zA-Z0-9]+$/.test(paymentId) ||
    !/^[a-fA-F0-9]{64}$/.test(signature) ||
    !/^[a-zA-Z0-9_-]{1,128}$/.test(bookingId)
  ) {
    res.status(400).json({ error: 'Invalid payment verification details.' });
    return;
  }

  const pending = pendingRazorpayOrders.get(orderId);
  if (pending && pending.bookingId !== bookingId) {
    res.status(400).json({ error: 'Payment order does not match this booking.' });
    return;
  }
  if (pending?.verified) {
    res.status(409).json({ error: 'This payment order has already been verified.' });
    return;
  }

  const expectedHex = crypto
    .createHmac('sha256', cfg.keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const actualBuf = Buffer.from(signature, 'hex');
  if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
    res.status(400).json({ error: 'Payment signature verification failed.' });
    return;
  }

  // Confirm status and amount directly with Razorpay REST API
  let confirmedAmountInr = pending ? Math.round(pending.amountPaise / 100) : 0;
  try {
    const payRes = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
      headers: { Authorization: razorpayAuthHeader(cfg.keyId, cfg.keySecret) },
    });
    if (payRes.ok) {
      const payData = (await payRes.json()) as {
        order_id?: string;
        amount?: number;
        status?: string;
      };
      if (payData.order_id && payData.order_id !== orderId) {
        res.status(400).json({ error: 'Payment ID does not belong to this order.' });
        return;
      }
      if (payData.status && payData.status !== 'captured' && payData.status !== 'authorized') {
        res.status(400).json({ error: `Payment is in "${payData.status}" state and not completed.` });
        return;
      }
      if (typeof payData.amount === 'number' && Number.isFinite(payData.amount)) {
        if (pending && payData.amount !== pending.amountPaise) {
          res.status(400).json({ error: 'Paid amount does not match the ordered amount.' });
          return;
        }
        confirmedAmountInr = Math.round(payData.amount / 100);
      }
    }
  } catch (err: unknown) {
    console.warn('[Razorpay Status Check Skipped]', err instanceof Error ? err.message : err);
  }

  if (pending) pending.verified = true;

  res.json({
    verified: true,
    orderId,
    paymentId,
    amountInr: confirmedAmountInr,
    mode: cfg.mode,
  });
});

// --- Gemini AI Event Planner ---
const getAiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
};

const LANGUAGE_NAMES: Record<string, string> = {
  hi: 'Hindi (Devanagari script, polite and natural)',
  en: 'English',
  mr: 'Marathi (Devanagari script)',
  gu: 'Gujarati',
  pa: 'Punjabi (Gurmukhi script)',
  ta: 'Tamil',
  te: 'Telugu',
  kn: 'Kannada',
  ml: 'Malayalam',
  bn: 'Bengali',
  or: 'Odia',
  as: 'Assamese',
};

app.post('/api/ai-assistant', aiRateLimiter, async (req: Request, res: Response) => {
  try {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim().slice(0, 1200) : '';
    const language = typeof req.body?.language === 'string' ? req.body.language.slice(0, 8) : 'hi';
    const city = typeof req.body?.city === 'string' ? req.body.city.trim().slice(0, 120) : '';
    const distanceKm = Number.isFinite(Number(req.body?.distanceKm))
      ? Math.max(0, Math.min(2000, Number(req.body.distanceKm)))
      : 8.5;
    const etaText = typeof req.body?.etaText === 'string' ? req.body.etaText.slice(0, 40) : '~24 mins';
    const role = req.body?.role === 'give' ? 'provider' : 'customer';
    const govtRules = typeof req.body?.govtRules === 'string' ? req.body.govtRules.trim().slice(0, 600) : '';

    if (!prompt) {
      res.status(400).json({ error: 'Please describe your event requirements.' });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Event planner service is currently unavailable. Please contact support.',
      });
      return;
    }

    const targetLang = LANGUAGE_NAMES[language] || 'Hindi (Devanagari script)';

    const systemInstruction = `You are the Event Production Planner for SK Events Pariwar, an Indian tent house, royal mandap, shamiyana, German hangar, DJ/sound, band baja, and hotel/marriage garden booking platform.
Respond in ${targetLang}.
Use these realistic SK Events Pariwar baseline rate cards (INR):
- Tent House: Chairs/Tables ₹5,000–₹18,000 | Shamiyana/Cooler ₹8,000–₹15,000 | Royal Mandap ₹25,000–₹60,000 | German Hangar AC Dome ₹80,000–₹2,50,000+
- DJ & Sound: Party Sound ₹5,000–₹10,000 | 5000W+ DJ ₹12,000–₹25,000 | LED Wall & Floor ₹18,000–₹45,000 | Mega Concert/Baraat ₹35,000–₹90,000+
- Band Baja: Dhol/Nashik Dhol ₹2,500–₹15,000 | Brass/Punjabi/Rajasthani Band ₹8,000–₹25,000 | Royal Ghodi/Baggi/Live Orchestra ₹15,000–₹75,000+
- Hotels & Marriage Gardens: Community Hall ₹8,000–₹20,000 | Lawn/Garden ₹25,000–₹90,000 | Banquet/Hotel ₹50,000–₹2,50,000 | 5-Star/Heritage Resort ₹3,00,000+
Area multipliers: Rural/Town 0.9x, Mid-size city 1.0x, Metro 1.35x.
Multi-space multiplier: 1 space = 1.0x, 2 spaces = 1.25x, 3+ spaces = 1.5x.
Booking policy: 70% advance payment.
Context: User role is "${role}". City/location: "${city || 'Not specified'}". Estimated crew distance: ~${distanceKm} km (ETA ${etaText}).
${govtRules ? `Local Government Rules to mention in checklist/advice: ${govtRules}` : ''}
Keep the advice practical, structured, concise, and tailored to Indian weddings, sangeet, jagran, receptions, birthdays, and corporate gatherings. Never use markdown code blocks.`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: systemInstruction,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string', description: 'Short plan title in the requested language' },
            summary: { type: 'string', description: '2-3 sentence executive summary and practical recommendation' },
            recommendedTent: { type: 'string', description: 'Recommended tent or venue package name' },
            recommendedDj: { type: 'string', description: 'Recommended DJ, sound, or band baja package name' },
            suggestedSpaces: { type: 'string', description: 'Recommended number of spaces e.g. 2 spaces' },
            suggestedDays: { type: 'integer', description: 'Estimated event days' },
            estimatedTotalInr: { type: 'integer', description: 'Realistic total estimated cost in INR' },
            checklist: {
              type: 'array',
              items: { type: 'string' },
              description: '4 to 6 actionable checklist items including local govt permit/sound cutoff guidance',
            },
            logisticsNote: { type: 'string', description: 'Brief dispatch/distance/crew note using the provided km and ETA' },
          },
          required: [
            'title',
            'summary',
            'recommendedTent',
            'recommendedDj',
            'suggestedSpaces',
            'suggestedDays',
            'estimatedTotalInr',
            'checklist',
            'logisticsNote',
          ],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: 'The AI planner returned an empty response. Please try again.' });
      return;
    }

    const plan = JSON.parse(raw);
    res.json({ plan });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unable to reach AI planner service.';
    console.error('[SK Events AI Error]', message);
    res.status(500).json({ error: 'Unable to generate event plan right now. Please try again.' });
  }
});

app.get('/api/app-info', (req: Request, res: Response) => {
  const configured = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').trim();
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
  const requestOrigin = host ? `${proto}://${host}` : '';
  const shareUrl = configured && configured !== 'MY_APP_URL' ? configured : requestOrigin;
  const isDevPreview = requestOrigin.includes('://ais-dev-') || shareUrl.includes('://ais-dev-');
  res.json({ shareUrl, isDevPreview });
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(
        express.static(distPath, {
          setHeaders: (res, filePath) => {
            if (
              filePath.endsWith('index.html') ||
              filePath.endsWith('sw.js') ||
              filePath.endsWith('registerSW.js') ||
              filePath.endsWith('manifest.webmanifest')
            ) {
              res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
            }
          },
        })
      );
      app.get('*', (_req: Request, res: Response) => {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SK Events Pariwar running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

