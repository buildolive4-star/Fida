import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';
import cors from 'cors';
import Razorpay from 'razorpay';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const FIREBASE_PROJECT_ID = 'gen-lang-client-0723952664';
const MAIN_ADMIN_EMAIL = 'helpifda@gmail.com';
const VALID_IFDA_PAYMENT_TYPES = new Set([
  'ADMISSION',
  'INSTALLMENT',
  'LIVE_CLASS',
  'SHOP_ORDER',
  'EVENT',
  'FEE',
]);

interface IfdaVerifiedPaymentRecord {
  verified: boolean;
  app: 'IFDA';
  orderRef: string;
  orderId: string;
  paymentId: string;
  amount: number;
  currency: string;
  paymentType: string;
  itemId: string;
  courseId: string;
  installmentNumber: number;
  itemTitle: string;
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  userId: string;
  status: string;
  method: string;
  verifiedAt: number;
}

interface VerifiedTokenClaims {
  uid: string;
  email: string;
  emailVerified: boolean;
  signInProvider: string;
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

const ALLOWED_ORIGIN_PATTERNS = [
  /^https?:\/\/localhost(:\d+)?$/i,
  /^https?:\/\/127\.0\.0\.1(:\d+)?$/i,
  /^capacitor:\/\/localhost$/i,
  /^https:\/\/[a-z0-9-]+\.asia-southeast1\.run\.app$/i,
  /^https:\/\/[a-z0-9-]+\.run\.app$/i,
  /^https:\/\/[a-z0-9-]+\.onrender\.com$/i,
  /^https:\/\/[a-z0-9-]+\.web\.app$/i,
  /^https:\/\/[a-z0-9-]+\.firebaseapp\.com$/i,
];

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (ALLOWED_ORIGIN_PATTERNS.some((re) => re.test(origin))) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-ifda-admin-key'],
  })
);

function getRazorpayClient(): Razorpay | null {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  if (!keyId || !keySecret) return null;
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function escapeHtml(str: unknown): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeReturnUrl(raw: unknown): string {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (/^ifda:\/\/[a-z0-9/_?=&.%-]+$/i.test(val)) return val;
  try {
    const parsed = new URL(val);
    if (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      ALLOWED_ORIGIN_PATTERNS.some((re) => re.test(parsed.origin))
    ) {
      return parsed.toString();
    }
  } catch {
    // ignore invalid returnUrl
  }
  return '';
}

// Cached Google x509 certificates for verifying Firebase ID Tokens without IAM/Admin SDK
let cachedCerts: Record<string, string> = {};
let cachedCertsExpiresAt = 0;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (now < cachedCertsExpiresAt && Object.keys(cachedCerts).length > 0) {
    return cachedCerts;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error('Failed to fetch Firebase public certificates');
  }
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
  cachedCerts = (await resp.json()) as Record<string, string>;
  cachedCertsExpiresAt = now + Math.max(60, maxAgeSec) * 1000;
  return cachedCerts;
}

function decodeBase64UrlJson<T>(segment: string): T {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  return JSON.parse(Buffer.from(padded, 'base64').toString('utf8')) as T;
}

async function verifyFirebaseBearerToken(req: Request): Promise<VerifiedTokenClaims | null> {
  try {
    const authHeader = String(req.headers.authorization || '');
    if (!authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7).trim();
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(parts[0]);
    const payload = decodeBase64UrlJson<{
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
      email_verified?: boolean;
      firebase?: { sign_in_provider?: string };
    }>(parts[1]);

    if (header.alg !== 'RS256' || !header.kid) return null;
    const certs = await getFirebasePublicCerts();
    const certPem = certs[header.kid];
    if (!certPem) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    const sigBase64 = parts[2].replace(/-/g, '+').replace(/_/g, '/');
    const sigPadded = sigBase64 + '='.repeat((4 - (sigBase64.length % 4)) % 4);
    const sigValid = verifier.verify(certPem, Buffer.from(sigPadded, 'base64'));
    if (!sigValid) return null;

    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.aud !== FIREBASE_PROJECT_ID) return null;
    if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) return null;
    if (!payload.sub || typeof payload.sub !== 'string') return null;
    if (!payload.exp || payload.exp <= nowSec) return null;

    return {
      uid: payload.sub,
      email: String(payload.email || ''),
      emailVerified: Boolean(payload.email_verified),
      signInProvider: String(payload.firebase?.sign_in_provider || ''),
    };
  } catch {
    return null;
  }
}

const ifdaVerifiedPayments = new Map<string, IfdaVerifiedPaymentRecord>();

function storeIfdaVerifiedRecord(record: IfdaVerifiedPaymentRecord) {
  if (ifdaVerifiedPayments.size > 5000) {
    const oldestKey = ifdaVerifiedPayments.keys().next().value;
    if (oldestKey) ifdaVerifiedPayments.delete(oldestKey);
  }
  ifdaVerifiedPayments.set(record.orderRef, record);
}

// ==========================================================================
// IFDA RAZORPAY PAYMENT ROUTES (mounted on both /ifda/* and /api/ifda/*)
// ==========================================================================

function handleHealth(_req: Request, res: Response) {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  res.json({
    ok: true,
    app: 'IFDA',
    service: 'IFDA Student & Admin Payment Gateway',
    razorpayConfigured: Boolean(keyId && keySecret),
  });
}

async function handleCreateOrder(req: Request, res: Response) {
  try {
    const rzp = getRazorpayClient();
    const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
    if (!rzp || !keyId) {
      return res.status(503).json({
        error: 'Razorpay payment keys are not configured on server yet. Use UPI QR / UTR or set RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET.',
      });
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const rawAmount = Number(body.amount);
    if (!Number.isFinite(rawAmount) || rawAmount < 1 || rawAmount > 500000) {
      return res.status(400).json({ error: 'Invalid payment amount (must be ₹1 – ₹5,00,000).' });
    }

    const rawType = String(body.paymentType || 'FEE').trim().toUpperCase();
    const paymentType = VALID_IFDA_PAYMENT_TYPES.has(rawType) ? rawType : 'FEE';
    const orderRef = String(body.orderRef || `IFDA_${Date.now()}`)
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 40) || `IFDA_${Date.now()}`;
    const itemId = String(body.itemId || '').slice(0, 80);
    const courseId = String(body.courseId || '').slice(0, 80);
    const installmentNumber = Math.max(0, Math.min(24, Math.round(Number(body.installmentNumber) || 0)));
    const itemTitle = String(body.itemTitle || 'IFDA Institute Fee').slice(0, 100);
    const studentName = String(body.studentName || 'IFDA Student').slice(0, 80);
    const studentEmail = String(body.studentEmail || '').slice(0, 100);
    const studentPhone = String(body.studentPhone || '').slice(0, 20);
    const userId = String(body.userId || '').slice(0, 80);

    const order = await rzp.orders.create({
      amount: Math.round(rawAmount * 100),
      currency: 'INR',
      receipt: orderRef,
      notes: {
        app: 'IFDA',
        orderRef,
        paymentType,
        itemId,
        courseId,
        installmentNumber: String(installmentNumber),
        itemTitle,
        studentName,
        studentEmail,
        studentPhone,
        userId,
      },
    });

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId,
      orderRef,
      paymentType,
    });
  } catch (err) {
    console.error('IFDA Create Order Error:', err);
    res.status(500).json({ error: 'Failed to create IFDA Razorpay order.' });
  }
}

async function handleVerifyPayment(req: Request, res: Response) {
  try {
    const rzp = getRazorpayClient();
    const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
    if (!rzp || !keySecret) {
      return res.status(503).json({ verified: false, error: 'Razorpay not configured on server.' });
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const orderRef = String(body.orderRef || '').slice(0, 60);
    const razorpayOrderId = String(body.razorpay_order_id || '').slice(0, 80);
    const razorpayPaymentId = String(body.razorpay_payment_id || '').slice(0, 80);
    const razorpaySignature = String(body.razorpay_signature || '').slice(0, 160);

    if (!orderRef || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return res.status(400).json({ verified: false, error: 'Missing payment verification parameters.' });
    }

    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    if (!safeEqualStrings(expectedSignature, razorpaySignature)) {
      return res.status(400).json({ verified: false, error: 'Invalid payment signature.' });
    }

    // Authoritative server check against Razorpay Order & Payment to block cross-app replay
    const rzpOrder = await rzp.orders.fetch(razorpayOrderId);
    const notes = (rzpOrder?.notes || {}) as Record<string, string>;
    if (notes.app !== 'IFDA') {
      return res.status(400).json({ verified: false, error: 'Order does not belong to IFDA.' });
    }

    let paymentMethod = 'RAZORPAY';
    let paymentStatus = 'CAPTURED';
    try {
      const rzpPay = await rzp.payments.fetch(razorpayPaymentId);
      if (rzpPay.order_id && rzpPay.order_id !== razorpayOrderId) {
        return res.status(400).json({ verified: false, error: 'Payment order mismatch.' });
      }
      paymentMethod = String(rzpPay.method || 'razorpay').toUpperCase();
      paymentStatus = String(rzpPay.status || 'captured').toUpperCase();
    } catch {
      // Signature verified + IFDA order verified; proceed cleanly
    }

    const authoritativeAmount = Math.round((Number(rzpOrder.amount) || Number(body.amount) * 100 || 0) / 100);
    const record: IfdaVerifiedPaymentRecord = {
      verified: true,
      app: 'IFDA',
      orderRef: String(notes.orderRef || orderRef),
      orderId: razorpayOrderId,
      paymentId: razorpayPaymentId,
      amount: authoritativeAmount,
      currency: String(rzpOrder.currency || 'INR'),
      paymentType: String(notes.paymentType || body.paymentType || 'FEE'),
      itemId: String(notes.itemId || body.itemId || ''),
      courseId: String(notes.courseId || body.courseId || ''),
      installmentNumber: Number(notes.installmentNumber || body.installmentNumber || 0),
      itemTitle: String(notes.itemTitle || body.itemTitle || 'IFDA Institute Fee'),
      studentName: String(notes.studentName || body.studentName || 'IFDA Student'),
      studentEmail: String(notes.studentEmail || body.studentEmail || ''),
      studentPhone: String(notes.studentPhone || body.studentPhone || ''),
      userId: String(notes.userId || body.userId || ''),
      status: paymentStatus,
      method: paymentMethod,
      verifiedAt: Date.now(),
    };

    storeIfdaVerifiedRecord(record);
    res.json(record);
  } catch (err) {
    console.error('IFDA Verify Payment Error:', err);
    res.status(500).json({ verified: false, error: 'Payment verification failed.' });
  }
}

function handlePaymentStatus(req: Request, res: Response) {
  const orderRef = String(req.params.orderRef || '').slice(0, 60);
  const record = ifdaVerifiedPayments.get(orderRef);
  if (record && record.verified) {
    return res.json(record);
  }
  return res.json({ verified: false, app: 'IFDA', orderRef });
}

async function handleUserPayments(req: Request, res: Response) {
  try {
    const requestedUid = String(req.params.userId || '').slice(0, 80);
    const tokenClaims = await verifyFirebaseBearerToken(req);
    const requiredAdminKey = (process.env.IFDA_ADMIN_KEY || '').trim();
    const providedAdminKey = String(req.headers['x-ifda-admin-key'] || '');
    const isKeyAdmin = Boolean(requiredAdminKey && safeEqualStrings(providedAdminKey, requiredAdminKey));
    const isMainAdmin = Boolean(
      tokenClaims &&
        tokenClaims.email.toLowerCase() === MAIN_ADMIN_EMAIL.toLowerCase() &&
        (tokenClaims.emailVerified || tokenClaims.signInProvider === 'password')
    );
    const isOwner = Boolean(tokenClaims && tokenClaims.uid === requestedUid);

    if (!isOwner && !isMainAdmin && !isKeyAdmin) {
      return res.status(401).json({ error: 'Unauthorized student payment lookup.' });
    }

    const byPaymentId = new Map<string, IfdaVerifiedPaymentRecord>();

    const rzp = getRazorpayClient();
    if (rzp) {
      try {
        const rzpRes = await rzp.payments.all({ count: 100 });
        const items = Array.isArray(rzpRes?.items) ? rzpRes.items : [];
        for (const p of items) {
          const notes = (p?.notes || {}) as Record<string, string>;
          if (notes.app !== 'IFDA' || notes.userId !== requestedUid) continue;
          const statusUpper = String(p.status || '').toUpperCase();
          if (statusUpper !== 'CAPTURED' && statusUpper !== 'AUTHORIZED') continue;

          byPaymentId.set(String(p.id), {
            verified: true,
            app: 'IFDA',
            orderRef: String(notes.orderRef || p.order_id || p.id),
            orderId: String(p.order_id || ''),
            paymentId: String(p.id),
            amount: Math.round((Number(p.amount) || 0) / 100),
            currency: String(p.currency || 'INR'),
            paymentType: String(notes.paymentType || 'FEE'),
            itemId: String(notes.itemId || ''),
            courseId: String(notes.courseId || ''),
            installmentNumber: Number(notes.installmentNumber || 0),
            itemTitle: String(notes.itemTitle || p.description || 'IFDA Payment'),
            studentName: String(notes.studentName || ''),
            studentEmail: String(notes.studentEmail || p.email || ''),
            studentPhone: String(notes.studentPhone || p.contact || ''),
            userId: requestedUid,
            status: statusUpper,
            method: String(p.method || 'RAZORPAY').toUpperCase(),
            verifiedAt: p.created_at ? Number(p.created_at) * 1000 : Date.now(),
          });
        }
      } catch (err) {
        console.warn('IFDA Razorpay user-payments fetch warning:', (err as Error).message);
      }
    }

    for (const rec of ifdaVerifiedPayments.values()) {
      if (rec.userId === requestedUid && !byPaymentId.has(rec.paymentId)) {
        byPaymentId.set(rec.paymentId, rec);
      }
    }

    const payments = Array.from(byPaymentId.values()).sort(
      (a, b) => (b.verifiedAt || 0) - (a.verifiedAt || 0)
    );
    res.json({ ok: true, userId: requestedUid, payments });
  } catch (err) {
    console.error('IFDA User Payments Error:', err);
    res.status(500).json({ error: 'Failed to load verified payments.' });
  }
}

async function handleAdminTransactions(req: Request, res: Response) {
  try {
    const requiredAdminKey = (process.env.IFDA_ADMIN_KEY || '').trim();
    const providedKey = String(req.headers['x-ifda-admin-key'] || '');
    const tokenClaims = await verifyFirebaseBearerToken(req);

    const isKeyAuthorized = Boolean(requiredAdminKey && safeEqualStrings(providedKey, requiredAdminKey));
    const isFirebaseMainAdmin = Boolean(
      tokenClaims &&
        tokenClaims.email.toLowerCase() === MAIN_ADMIN_EMAIL.toLowerCase() &&
        (tokenClaims.emailVerified || tokenClaims.signInProvider === 'password')
    );

    if (!isKeyAuthorized && !isFirebaseMainAdmin) {
      return res.status(401).json({ error: 'Unauthorized IFDA admin access.' });
    }

    const limit = Math.min(100, Math.max(1, Number(req.query.count) || 50));
    const mergedByPaymentId = new Map<string, IfdaVerifiedPaymentRecord>();

    const rzp = getRazorpayClient();
    if (rzp) {
      try {
        const rzpRes = await rzp.payments.all({ count: limit });
        const items = Array.isArray(rzpRes?.items) ? rzpRes.items : [];
        for (const p of items) {
          const notes = (p?.notes || {}) as Record<string, string>;
          if (notes.app !== 'IFDA') continue;

          mergedByPaymentId.set(String(p.id), {
            verified: true,
            app: 'IFDA',
            paymentId: String(p.id),
            orderId: String(p.order_id || ''),
            orderRef: String(notes.orderRef || p.order_id || p.id),
            amount: Math.round((Number(p.amount) || 0) / 100),
            currency: String(p.currency || 'INR'),
            status: String(p.status || 'captured').toUpperCase(),
            method: String(p.method || 'razorpay').toUpperCase(),
            paymentType: String(notes.paymentType || 'FEE'),
            itemId: String(notes.itemId || ''),
            courseId: String(notes.courseId || ''),
            installmentNumber: Number(notes.installmentNumber || 0),
            itemTitle: String(notes.itemTitle || p.description || 'IFDA Institute Fee'),
            studentName: String(notes.studentName || 'IFDA Student'),
            studentEmail: String(notes.studentEmail || p.email || ''),
            studentPhone: String(notes.studentPhone || p.contact || ''),
            userId: String(notes.userId || ''),
            verifiedAt: p.created_at ? Number(p.created_at) * 1000 : Date.now(),
          });
        }
      } catch (rzpErr) {
        console.warn('IFDA Razorpay admin fetch warning:', (rzpErr as Error).message);
      }
    }

    for (const rec of ifdaVerifiedPayments.values()) {
      if (!mergedByPaymentId.has(rec.paymentId)) {
        mergedByPaymentId.set(rec.paymentId, rec);
      }
    }

    const transactions = Array.from(mergedByPaymentId.values()).sort(
      (a, b) => (b.verifiedAt || 0) - (a.verifiedAt || 0)
    );
    const totalRevenue = transactions
      .filter((t) => t.status === 'CAPTURED' || t.status === 'AUTHORIZED')
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

    res.json({
      ok: true,
      app: 'IFDA',
      count: transactions.length,
      totalRevenue,
      transactions,
    });
  } catch (err) {
    console.error('IFDA Admin Transactions Error:', err);
    res.status(500).json({ error: 'Failed to load IFDA transactions.' });
  }
}

function handleHostedCheckoutPage(req: Request, res: Response) {
  const orderRef = String(req.query.orderRef || `IFDA_${Date.now()}`)
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 40);
  const amount = Math.max(1, Math.round(Number(req.query.amount) || 0));
  const rawType = String(req.query.paymentType || 'FEE').trim().toUpperCase();
  const paymentType = VALID_IFDA_PAYMENT_TYPES.has(rawType) ? rawType : 'FEE';
  const itemId = String(req.query.itemId || '').slice(0, 80);
  const courseId = String(req.query.courseId || '').slice(0, 80);
  const installmentNumber = Math.max(0, Math.round(Number(req.query.installmentNumber) || 0));
  const itemTitle = String(req.query.itemTitle || 'IFDA Fashion Program Fee').slice(0, 100);
  const studentName = String(req.query.studentName || '').slice(0, 80);
  const studentEmail = String(req.query.studentEmail || '').slice(0, 100);
  const studentPhone = String(req.query.studentPhone || '').slice(0, 20);
  const userId = String(req.query.userId || '').slice(0, 80);
  const returnUrl = sanitizeReturnUrl(req.query.returnUrl);

  if (!amount || amount < 1 || amount > 500000) {
    return res.status(400).send('<h2>Invalid IFDA payment amount.</h2>');
  }

  const safeData = JSON.stringify({
    orderRef,
    amount,
    paymentType,
    itemId,
    courseId,
    installmentNumber,
    itemTitle,
    studentName,
    studentEmail,
    studentPhone,
    userId,
    returnUrl,
  })
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>IFDA · Secure Student Fee Checkout</title>
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  <style>
    * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    body {
      margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center;
      background: linear-gradient(155deg, #140910 0%, #2b071b 55%, #12080d 100%);
      padding: 20px; color: #181818;
    }
    .card {
      width: 100%; max-width: 430px; background: #ffffff; border-radius: 24px;
      padding: 26px 22px; box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
      border: 1.5px solid #d4a017; text-align: center;
    }
    .badge {
      display: inline-block; background: #f9e4ef; color: #a50050; font-weight: 800;
      font-size: 11px; padding: 6px 14px; border-radius: 999px; letter-spacing: 0.4px;
      text-transform: uppercase; border: 1px solid rgba(165,0,80,0.25);
    }
    h1 { margin: 12px 0 4px; font-size: 22px; font-weight: 800; color: #181818; }
    .sub { margin: 0 0 18px; font-size: 13px; color: #666; }
    .details {
      background: #faf7f9; border: 1px solid rgba(0,0,0,0.08); border-radius: 16px;
      padding: 12px 14px; text-align: left; margin-bottom: 16px;
    }
    .row { display: flex; justify-content: space-between; gap: 10px; padding: 6px 0; font-size: 13px; }
    .row + .row { border-top: 1px dashed rgba(0,0,0,0.08); }
    .label { color: #666; font-weight: 600; }
    .val { color: #181818; font-weight: 700; text-align: right; }
    .amount-box {
      background: linear-gradient(135deg, #a50050, #6d0035); color: #ffffff;
      border-radius: 16px; padding: 14px; margin-bottom: 18px;
      border: 1px solid rgba(212,160,23,0.45);
    }
    .amount-box small { display: block; color: #fde68a; font-size: 11px; font-weight: 700; letter-spacing: 0.7px; }
    .amount-box strong { font-size: 32px; font-weight: 900; }
    .btn {
      width: 100%; border: none; border-radius: 14px; padding: 14px 18px;
      font-size: 15px; font-weight: 800; color: #ffffff; cursor: pointer;
      background: linear-gradient(135deg, #a50050, #840040);
      box-shadow: 0 10px 24px rgba(165,0,80,0.28);
    }
    .btn:disabled { opacity: 0.6; cursor: not-allowed; }
    .btn-return {
      background: linear-gradient(135deg, #16a34a, #15803d);
      text-decoration: none; display: inline-block; margin-top: 12px;
    }
    #status { margin-top: 14px; font-size: 13px; font-weight: 700; color: #555; min-height: 20px; }
    .ok { color: #15803d !important; }
    .err { color: #dc2626 !important; }
    .hidden { display: none; }
  </style>
</head>
<body>
  <div class="card">
    <span class="badge">IFDA Official Payment Gateway</span>
    <h1>Complete Your Payment</h1>
    <p class="sub">Institute of Fashion Design &amp; Art · Verified Razorpay Checkout</p>

    <div class="details">
      <div class="row"><span class="label">Category</span><span class="val">${escapeHtml(paymentType)}</span></div>
      <div class="row"><span class="label">Item</span><span class="val">${escapeHtml(itemTitle)}</span></div>
      ${studentName ? `<div class="row"><span class="label">Student</span><span class="val">${escapeHtml(studentName)}</span></div>` : ''}
      <div class="row"><span class="label">Reference</span><span class="val">${escapeHtml(orderRef)}</span></div>
    </div>

    <div class="amount-box">
      <small>TOTAL PAYABLE</small>
      <strong>&#8377;${amount.toLocaleString('en-IN')}</strong>
    </div>

    <button id="payBtn" class="btn" onclick="startIfdaPayment()">Pay &#8377;${amount.toLocaleString('en-IN')} Securely</button>
    <a id="returnBtn" class="btn btn-return hidden" href="#">Return to IFDA Student App</a>
    <div id="status">100% Encrypted Checkout · UPI / GPay / Cards / Netbanking</div>
  </div>

  <script>
    const DATA = ${safeData};
    const payBtn = document.getElementById("payBtn");
    const returnBtn = document.getElementById("returnBtn");
    const statusEl = document.getElementById("status");

    function setStatus(msg, cls) {
      statusEl.textContent = msg;
      statusEl.className = cls || "";
    }

    async function startIfdaPayment() {
      try {
        payBtn.disabled = true;
        setStatus("Creating secure IFDA Razorpay order...", "");

        const orderRes = await fetch("/ifda/create-order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(DATA),
        });
        const orderData = await orderRes.json();
        if (!orderRes.ok || !orderData.orderId) {
          throw new Error(orderData.error || "Order creation failed");
        }

        const rzp = new Razorpay({
          key: orderData.keyId,
          amount: orderData.amount,
          currency: orderData.currency || "INR",
          name: "IFDA – Institute of Fashion Design & Art",
          description: DATA.itemTitle,
          order_id: orderData.orderId,
          prefill: {
            name: DATA.studentName || "",
            email: DATA.studentEmail || "",
            contact: DATA.studentPhone || "",
          },
          theme: { color: "#A50050" },
          handler: async function (response) {
            try {
              setStatus("Verifying payment signature...", "");
              const verifyRes = await fetch("/ifda/verify-payment", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  orderRef: DATA.orderRef,
                  amount: DATA.amount,
                  paymentType: DATA.paymentType,
                  itemId: DATA.itemId,
                  courseId: DATA.courseId,
                  installmentNumber: DATA.installmentNumber,
                  itemTitle: DATA.itemTitle,
                  studentName: DATA.studentName,
                  studentEmail: DATA.studentEmail,
                  studentPhone: DATA.studentPhone,
                  userId: DATA.userId,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                }),
              });
              const verifyData = await verifyRes.json();
              if (!verifyRes.ok || !verifyData.verified) {
                throw new Error(verifyData.error || "Verification failed");
              }

              const targetUrl =
                DATA.returnUrl ||
                ("ifda://payment-result?status=success" +
                  "&orderRef=" + encodeURIComponent(DATA.orderRef) +
                  "&paymentId=" + encodeURIComponent(response.razorpay_payment_id) +
                  "&orderId=" + encodeURIComponent(response.razorpay_order_id) +
                  "&amount=" + encodeURIComponent(DATA.amount));

              payBtn.classList.add("hidden");
              returnBtn.href = targetUrl;
              returnBtn.classList.remove("hidden");
              setStatus("Payment Verified! Payment ID: " + response.razorpay_payment_id, "ok");
              if (DATA.returnUrl) {
                window.location.href = targetUrl;
              }
            } catch (err) {
              payBtn.disabled = false;
              setStatus("Verification error: " + err.message, "err");
            }
          },
          modal: {
            ondismiss: function () {
              payBtn.disabled = false;
              setStatus("Payment cancelled. Tap Pay again to retry.", "err");
            },
          },
        });
        rzp.on("payment.failed", function (resp) {
          payBtn.disabled = false;
          setStatus(
            "Payment failed: " +
              (resp.error && resp.error.description ? resp.error.description : "Try again"),
            "err"
          );
        });
        rzp.open();
      } catch (err) {
        payBtn.disabled = false;
        setStatus("Error: " + err.message, "err");
      }
    }
  </script>
</body>
</html>`);
}

app.get('/ifda/health', handleHealth);
app.get('/api/ifda/health', handleHealth);
app.post('/ifda/create-order', handleCreateOrder);
app.post('/api/ifda/create-order', handleCreateOrder);
app.post('/ifda/verify-payment', handleVerifyPayment);
app.post('/api/ifda/verify-payment', handleVerifyPayment);
app.get('/ifda/payment-status/:orderRef', handlePaymentStatus);
app.get('/api/ifda/payment-status/:orderRef', handlePaymentStatus);
app.get('/ifda/user-payments/:userId', handleUserPayments);
app.get('/api/ifda/user-payments/:userId', handleUserPayments);
app.get('/ifda/admin/transactions', handleAdminTransactions);
app.get('/api/ifda/admin/transactions', handleAdminTransactions);
app.get('/ifda-pay', handleHostedCheckoutPage);
app.get('/download/server.js', (_req: Request, res: Response) => {
  const filePath = path.resolve(__dirname, 'server.js');
  if (!fs.existsSync(filePath)) {
    return res.status(404).send('server.js not found');
  }
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="server.js"');
  res.setHeader('Cache-Control', 'no-store');
  return res.sendFile(filePath);
});

app.get('/raw/server.js', (_req: Request, res: Response) => {
  const filePath = path.resolve(__dirname, 'server.js');
  if (!fs.existsSync(filePath)) {
    return res.status(404).send('server.js not found');
  }
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  return res.sendFile(filePath);
});

app.get('/copy-server', (_req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Copy server.js (100% Exact)</title>
  <style>
    * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    body { margin: 0; padding: 16px; background: #140910; color: #fff; min-height: 100vh; }
    .wrap { max-width: 900px; margin: 0 auto; display: flex; flex-direction: column; gap: 12px; }
    .card { background: #ffffff; color: #181818; border-radius: 18px; padding: 18px; border: 1.5px solid #d4a017; }
    h1 { margin: 0 0 6px; font-size: 18px; color: #a50050; }
    .meta { font-size: 12px; color: #555; margin: 0 0 14px; }
    .actions { display: flex; flex-wrap: wrap; gap: 10px; }
    .btn {
      flex: 1 1 180px; border: none; border-radius: 12px; padding: 13px 16px; font-size: 14px; font-weight: 800;
      cursor: pointer; text-align: center; text-decoration: none; color: #fff; background: #a50050;
    }
    .btn.secondary { background: #181818; }
    .btn.outline { background: #f9e4ef; color: #a50050; }
    #msg { margin-top: 10px; font-size: 13px; font-weight: 700; color: #15803d; min-height: 18px; }
    textarea {
      width: 100%; height: 65vh; border-radius: 14px; border: 1px solid rgba(255,255,255,0.2);
      background: #0d0d10; color: #f4f4f5; padding: 12px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11.5px; line-height: 1.45; white-space: pre; overflow: auto;
    }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <h1>IFDA Multi-App server.js (100% Exact · Uncompressed)</h1>
      <p id="meta" class="meta">Loading exact server.js...</p>
      <div class="actions">
        <button id="copyBtn" class="btn" type="button" disabled>1-Tap Copy Full server.js</button>
        <a class="btn secondary" href="/download/server.js" download="server.js">Download server.js</a>
        <a class="btn outline" href="/raw/server.js">Open Raw Text</a>
      </div>
      <div id="msg"></div>
    </div>
    <textarea id="code" readonly spellcheck="false">Loading...</textarea>
  </div>
  <script>
    const codeEl = document.getElementById("code");
    const copyBtn = document.getElementById("copyBtn");
    const metaEl = document.getElementById("meta");
    const msgEl = document.getElementById("msg");
    let rawCode = "";

    fetch("/raw/server.js", { cache: "no-store" })
      .then((r) => {
        if (!r.ok) throw new Error("Could not load server.js");
        return r.text();
      })
      .then((text) => {
        rawCode = text;
        codeEl.value = text;
        const lines = text.split("\\n").length;
        metaEl.textContent = "Loaded exact uncompressed server.js · " + lines + " lines · " + text.length + " characters";
        copyBtn.disabled = false;
      })
      .catch((err) => {
        metaEl.textContent = "Error: " + err.message;
      });

    copyBtn.addEventListener("click", async () => {
      if (!rawCode) return;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(rawCode);
        } else {
          codeEl.focus();
          codeEl.select();
          codeEl.setSelectionRange(0, rawCode.length);
          document.execCommand("copy");
        }
        msgEl.textContent = "Copied 100% full server.js (" + rawCode.length + " characters)! Ab GitHub me paste kar dijiye.";
      } catch (_) {
        codeEl.focus();
        codeEl.select();
        codeEl.setSelectionRange(0, rawCode.length);
        try {
          document.execCommand("copy");
          msgEl.textContent = "Copied full server.js! Ab GitHub me paste kar dijiye.";
        } catch (e) {
          msgEl.textContent = "Text selected — tap Copy on your phone popup.";
        }
      }
    });
  </script>
</body>
</html>`);
});

const ANDROID_APK_DOWNLOAD_URL =
  'https://github.com/buildolive4-star/Fida/releases/latest/download/IFDA-Student-App.apk';

function handleIosProfileDownload(_req: Request, res: Response) {
  const candidates = [
    path.resolve(__dirname, 'public', 'IFDA-iOS-App.mobileconfig'),
    path.resolve(__dirname, 'dist', 'IFDA-iOS-App.mobileconfig'),
  ];
  const filePath = candidates.find((p) => fs.existsSync(p));
  if (!filePath) {
    return res.status(404).send('IFDA-iOS-App.mobileconfig not found');
  }
  res.setHeader('Content-Type', 'application/x-apple-aspen-config; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="IFDA-iOS-App.mobileconfig"');
  res.setHeader('Cache-Control', 'no-store');
  return res.sendFile(filePath);
}

app.get('/download/IFDA-iOS-App.mobileconfig', handleIosProfileDownload);
app.get('/IFDA-iOS-App.mobileconfig', handleIosProfileDownload);

app.get('/ios', (_req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="theme-color" content="#A50050" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="apple-mobile-web-app-title" content="IFDA App" />
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
  <title>Download IFDA App for iPhone (iOS)</title>
  <style>
    * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif; }
    body {
      margin: 0; padding: 20px 16px 36px; min-height: 100dvh;
      background: radial-gradient(circle at 20% 0%, #3a0b24 0%, #140910 55%, #0b090c 100%);
      color: #fff; display: flex; align-items: center; justify-content: center;
    }
    .card {
      width: 100%; max-width: 440px; background: #ffffff; color: #181818;
      border-radius: 26px; overflow: hidden; box-shadow: 0 24px 60px rgba(0,0,0,0.45);
      border: 1.5px solid rgba(212,160,23,0.45);
    }
    .hero {
      background: linear-gradient(135deg, #1b0a14 0%, #4d082b 65%, #a50050 100%);
      padding: 26px 22px 22px; text-align: center; color: #fff;
    }
    .icon-wrap {
      width: 82px; height: 82px; margin: 0 auto 14px; border-radius: 20px; overflow: hidden;
      border: 2px solid #d4a017; background: #0b090c; box-shadow: 0 12px 28px rgba(0,0,0,0.38);
    }
    .icon-wrap img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .hero h1 { margin: 0; font-size: 21px; font-weight: 800; letter-spacing: -0.01em; }
    .hero p { margin: 6px 0 0; font-size: 12.5px; color: rgba(255,255,255,0.82); }
    .body { padding: 20px; display: flex; flex-direction: column; gap: 16px; }
    .primary-btn {
      display: flex; align-items: center; justify-content: center; gap: 10px;
      width: 100%; padding: 15px 18px; border-radius: 15px; border: none; cursor: pointer;
      background: linear-gradient(135deg, #a50050 0%, #840040 100%);
      color: #fff; font-size: 15px; font-weight: 800; text-decoration: none;
      box-shadow: 0 10px 24px rgba(165,0,80,0.32);
    }
    .primary-btn:active { transform: scale(0.985); }
    .box {
      background: #faf7f9; border: 1px solid rgba(165,0,80,0.14); border-radius: 16px; padding: 14px 15px;
    }
    .box h2 { margin: 0 0 10px; font-size: 13px; font-weight: 800; color: #a50050; text-transform: uppercase; letter-spacing: 0.05em; }
    .steps { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 9px; font-size: 13px; color: #2b2b2b; line-height: 1.4; }
    .steps li { display: flex; gap: 10px; align-items: flex-start; }
    .num {
      flex: 0 0 22px; height: 22px; border-radius: 999px; background: #a50050; color: #fff;
      font-size: 11px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; margin-top: 1px;
    }
    .divider {
      display: flex; align-items: center; gap: 10px; font-size: 11px; font-weight: 700;
      color: #777; text-transform: uppercase; letter-spacing: 0.08em;
    }
    .divider::before, .divider::after { content: ""; flex: 1; height: 1px; background: rgba(0,0,0,0.1); }
    .secondary-btn {
      display: flex; align-items: center; justify-content: center; gap: 8px;
      width: 100%; padding: 13px 16px; border-radius: 14px;
      background: #181818; color: #fff; font-size: 13.5px; font-weight: 700; text-decoration: none;
    }
    .note {
      font-size: 11.5px; color: #555; text-align: center; line-height: 1.45; margin: 0;
    }
    .note strong { color: #181818; }
    .footer-link {
      text-align: center; font-size: 12px; color: #a50050; font-weight: 700; text-decoration: none;
    }
  </style>
</head>
<body>
  <main class="card">
    <header class="hero">
      <div class="icon-wrap">
        <img src="/apple-touch-icon.png" alt="IFDA App Icon" />
      </div>
      <h1>IFDA Student App for iPhone</h1>
      <p>Official Full-Screen iOS App &middot; Never Expires &middot; Razorpay Ready</p>
    </header>
    <div class="body">
      <a class="primary-btn" href="/download/IFDA-iOS-App.mobileconfig">
        <span>Download for iPhone (iOS Profile)</span>
      </a>

      <section class="box">
        <h2>3-Step iPhone Setup (Safari)</h2>
        <ol class="steps">
          <li><span class="num">1</span><span>Tap <strong>Download for iPhone</strong> above in <strong>Safari</strong>, then tap <strong>Allow</strong> when iOS asks to download the configuration profile.</span></li>
          <li><span class="num">2</span><span>Open iPhone <strong>Settings</strong> &rarr; tap <strong>Profile Downloaded</strong> (or <em>General &rarr; VPN &amp; Device Management</em>).</span></li>
          <li><span class="num">3</span><span>Tap <strong>Install</strong> (enter iPhone passcode) &rarr; the official <strong>IFDA App</strong> icon appears on your Home Screen.</span></li>
        </ol>
      </section>

      <div class="divider">or install directly in Safari</div>

      <a class="secondary-btn" href="/">
        <span>Open IFDA App &rarr; Share &rarr; Add to Home Screen</span>
      </a>

      <p class="note">
        <strong>Tip:</strong> For best results on iPhone/iPad, open this link in <strong>Apple Safari</strong>. Works on all iOS versions with zero 7-day expiry.
      </p>

      <a class="footer-link" href="/download">Looking for Android APK? View All Downloads &rarr;</a>
    </div>
  </main>
</body>
</html>`);
});

app.get('/download', (_req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="theme-color" content="#A50050" />
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
  <title>Download IFDA Student App (Android &amp; iOS)</title>
  <style>
    * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif; }
    body {
      margin: 0; padding: 20px 16px 36px; min-height: 100dvh;
      background: radial-gradient(circle at 20% 0%, #3a0b24 0%, #140910 55%, #0b090c 100%);
      color: #fff; display: flex; align-items: center; justify-content: center;
    }
    .card {
      width: 100%; max-width: 460px; background: #ffffff; color: #181818;
      border-radius: 26px; overflow: hidden; box-shadow: 0 24px 60px rgba(0,0,0,0.45);
      border: 1.5px solid rgba(212,160,23,0.45);
    }
    .hero {
      background: linear-gradient(135deg, #1b0a14 0%, #4d082b 65%, #a50050 100%);
      padding: 28px 22px 24px; text-align: center; color: #fff;
    }
    .icon-wrap {
      width: 84px; height: 84px; margin: 0 auto 14px; border-radius: 20px; overflow: hidden;
      border: 2px solid #d4a017; background: #0b090c; box-shadow: 0 12px 28px rgba(0,0,0,0.38);
    }
    .icon-wrap img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .hero h1 { margin: 0; font-size: 22px; font-weight: 800; }
    .hero p { margin: 6px 0 0; font-size: 12.5px; color: rgba(255,255,255,0.82); }
    .body { padding: 22px 20px; display: flex; flex-direction: column; gap: 13px; }
    .btn {
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px;
      width: 100%; padding: 15px 18px; border-radius: 16px; text-decoration: none;
      font-weight: 800; font-size: 15px; text-align: center;
    }
    .btn small { font-size: 11.5px; font-weight: 500; opacity: 0.88; }
    .btn.android {
      background: linear-gradient(135deg, #a50050 0%, #840040 100%); color: #fff;
      box-shadow: 0 10px 24px rgba(165,0,80,0.28);
    }
    .btn.ios {
      background: #181818; color: #fff; border: 1.5px solid #d4a017;
      box-shadow: 0 10px 24px rgba(0,0,0,0.18);
    }
    .btn.web {
      background: #f9e4ef; color: #a50050; font-size: 13.5px; padding: 12px 16px;
    }
    .ios-links {
      display: flex; justify-content: center; gap: 14px; font-size: 12px; margin-top: 2px;
    }
    .ios-links a { color: #a50050; font-weight: 700; text-decoration: none; }
    .meta { font-size: 11.5px; color: #555; text-align: center; margin: 4px 0 0; line-height: 1.45; }
  </style>
</head>
<body>
  <main class="card">
    <header class="hero">
      <div class="icon-wrap">
        <img src="/apple-touch-icon.png" alt="IFDA App Logo" />
      </div>
      <h1>IFDA Student App</h1>
      <p>Institute of Fashion Design &amp; Art &middot; Official Mobile App</p>
    </header>
    <div class="body">
      <a class="btn android" href="${ANDROID_APK_DOWNLOAD_URL}">
        <span>Download for Android (APK)</span>
        <small>Direct 1-Tap APK Download &middot; Android 8+</small>
      </a>

      <a class="btn ios" href="/download/IFDA-iOS-App.mobileconfig">
        <span>Download for iPhone (iOS)</span>
        <small>Official iOS Profile (.mobileconfig) &middot; Full-Screen App</small>
      </a>

      <div class="ios-links">
        <a href="/ios">iPhone Setup Guide (3 Steps) &rarr;</a>
      </div>

      <a class="btn web" href="/">
        <span>Open Web App (Safari / Chrome PWA)</span>
      </a>

      <p class="meta">
        Live Classes &middot; Courses &middot; Certificates &middot; Secure Razorpay Payments
      </p>
    </div>
  </main>
</body>
</html>`);
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`IFDA full-stack server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
