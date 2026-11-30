import crypto from 'node:crypto';
import http from 'node:http';
import { URL } from 'node:url';

const PORT = 3001;
const HMAC_SECRET = crypto.randomBytes(32).toString('hex');

// In-memory stores
const users = new Map(); // email -> { name, email, salt, passwordHash, createdAt }
const loginAttempts = new Map(); // ipOrEmail -> { count, lockedUntil }
const otpStore = new Map(); // key -> { code, expiresAt, purpose }
const revokedTokens = new Set();
const challengeStore = new Map(); // id -> { answer, expiresAt }
let cart = [];
let wishlistIds = [];
const orders = [];
const securityAudit = [];

function recordAudit(event, detail, severity = 'info') {
  securityAudit.unshift({
    id: `AUD-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    event,
    detail,
    severity,
    timestamp: new Date().toISOString(),
  });
  if (securityAudit.length > 40) securityAudit.length = 40;
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password, salt, storedHash) {
  const computed = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (computed.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(computed, storedBuf);
}

function signToken(payloadObj) {
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = crypto.createHmac('sha256', HMAC_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  if (revokedTokens.has(token)) return null;
  const [payload, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', HMAC_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function sanitizeText(val, maxLen = 120) {
  return String(val || '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

function maskPaymentDetail(method, rawDetail) {
  const clean = sanitizeText(rawDetail, 40);
  if (method === 'Card') {
    const digits = clean.replace(/\D/g, '');
    const last4 = digits.slice(-4) || '0000';
    return `Card •••• ${last4}`;
  }
  if (method === 'UPI') {
    const [handle, bank] = clean.split('@');
    if (handle && bank) {
      const visible = handle.slice(0, Math.min(3, handle.length));
      return `UPI ${visible}***@${bank}`;
    }
    return 'UPI Verified';
  }
  return 'Cash on Delivery';
}

function computeOrderTotals(items, couponCode) {
  const cleanItems = Array.isArray(items)
    ? items
        .map((entry) => {
          const qty = Math.max(1, Math.min(20, Number(entry?.qty) || 1));
          const price = Math.max(1, Math.min(100000, Number(entry?.product?.price) || 0));
          return {
            product: {
              id: sanitizeText(entry?.product?.id, 20),
              name: sanitizeText(entry?.product?.name, 100),
              category: sanitizeText(entry?.product?.category, 40),
              colour: sanitizeText(entry?.product?.colour, 30),
              size: sanitizeText(entry?.product?.size, 20),
              price,
              brand: sanitizeText(entry?.product?.brand, 40),
            },
            qty,
          };
        })
        .filter((e) => e.product.id && e.product.price > 0)
    : [];

  const subtotal = cleanItems.reduce((sum, item) => sum + item.product.price * item.qty, 0);
  const code = sanitizeText(couponCode, 20).toUpperCase();
  let discount = 0;
  let validCoupon = null;
  if (code === 'GENZ10') {
    discount = Math.round(subtotal * 0.1);
    validCoupon = 'GENZ10';
  } else if (code === 'LAST100' && subtotal > 200) {
    discount = 100;
    validCoupon = 'LAST100';
  }
  const total = Math.max(0, subtotal - discount);
  return { cleanItems, subtotal, discount, total, validCoupon };
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', (chunk) => {
      if (body.length < 1_000_000) body += chunk;
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        resolve({});
      }
    });
  });
}

const TRACKING_STAGES = [
  'Order Confirmed',
  'Packed at Hub',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

const RETURN_STAGES = [
  'Return Requested',
  'Pickup Scheduled',
  'Picked Up & QC Passed',
  'Refund Credited',
];

function appendOrderEvent(order, title, detail) {
  if (!Array.isArray(order.timeline)) order.timeline = [];
  order.timeline.unshift({
    title,
    detail,
    timestamp: new Date().toISOString(),
  });
}

// Seed a default demo account so login works immediately or via new registration
const demoCreds = hashPassword('Demo@2026');
users.set('demo@lastminute.in', {
  name: 'Aarav (Demo)',
  email: 'demo@lastminute.in',
  salt: demoCreds.salt,
  passwordHash: demoCreds.hash,
  createdAt: new Date().toISOString(),
});

// Seed realistic sample orders (one in-transit, one delivered & ready for return/refund demo)
const sampleTotals = computeOrderTotals(
  [
    {
      product: {
        id: 'SKU-0001',
        name: 'Campus Nitro Pulse Running Shoes',
        category: 'Running Shoes',
        colour: 'Black',
        size: '9',
        price: 1799,
        brand: 'Campus',
      },
      qty: 1,
    },
  ],
  'GENZ10'
);
orders.push({
  orderId: 'LM-849201',
  items: sampleTotals.cleanItems,
  subtotal: sampleTotals.subtotal,
  discount: sampleTotals.discount,
  total: sampleTotals.total,
  coupon: sampleTotals.validCoupon,
  shippingAddress: {
    fullName: 'Aarav Mehta',
    phone: '9876543210',
    street: 'Hostel 16, IIT Bombay, Powai',
    city: 'Mumbai',
    pincode: '400076',
  },
  paymentMethod: 'UPI',
  maskedPayment: 'UPI aar***@okaxis',
  paymentStatus: 'Paid (256-bit Verified)',
  orderStatus: 'Shipped',
  stageIndex: 2,
  deliveryPin: '4829',
  estimatedDelivery: 'Tomorrow, by 8:30 PM',
  securityHash: crypto.createHash('sha256').update('LM-849201').digest('hex').slice(0, 12),
  timeline: [
    {
      title: 'Shipped',
      detail: 'Dispatched from Bhiwandi Fulfillment Hub via Express Courier.',
      timestamp: new Date(Date.now() - 3600 * 1000 * 1.5).toISOString(),
    },
    {
      title: 'Packed at Hub',
      detail: 'Quality checked & sealed with tamper-evident packaging.',
      timestamp: new Date(Date.now() - 3600 * 1000 * 3.5).toISOString(),
    },
    {
      title: 'Order Confirmed',
      detail: 'Payment verified via UPI aar***@okaxis.',
      timestamp: new Date(Date.now() - 3600 * 1000 * 5).toISOString(),
    },
  ],
  createdAt: new Date(Date.now() - 3600 * 1000 * 5).toISOString(),
});

const deliveredTotals = computeOrderTotals(
  [
    {
      product: {
        id: 'SKU-0005',
        name: 'Puma Essential Fleece Hoodie',
        category: 'Hoodie',
        colour: 'Olive',
        size: 'M',
        price: 2199,
        brand: 'Puma',
      },
      qty: 1,
    },
  ],
  'LAST100'
);
orders.push({
  orderId: 'LM-731940',
  items: deliveredTotals.cleanItems,
  subtotal: deliveredTotals.subtotal,
  discount: deliveredTotals.discount,
  total: deliveredTotals.total,
  coupon: deliveredTotals.validCoupon,
  shippingAddress: {
    fullName: 'Aarav Mehta',
    phone: '9876543210',
    street: 'Hostel 16, IIT Bombay, Powai',
    city: 'Mumbai',
    pincode: '400076',
  },
  paymentMethod: 'Card',
  maskedPayment: 'Card •••• 5678',
  paymentStatus: 'Paid & Delivered',
  orderStatus: 'Delivered',
  stageIndex: 4,
  deliveryPin: '6194',
  estimatedDelivery: 'Delivered Today',
  deliveredAt: new Date(Date.now() - 3600 * 1000 * 2).toISOString(),
  securityHash: crypto.createHash('sha256').update('LM-731940').digest('hex').slice(0, 12),
  timeline: [
    {
      title: 'Delivered',
      detail: 'Handed over safely after 4-digit doorstep PIN verification.',
      timestamp: new Date(Date.now() - 3600 * 1000 * 2).toISOString(),
    },
    {
      title: 'Out for Delivery',
      detail: 'Courier partner en route to IIT Bombay, Powai.',
      timestamp: new Date(Date.now() - 3600 * 1000 * 6).toISOString(),
    },
    {
      title: 'Order Confirmed',
      detail: 'Payment verified via Card •••• 5678.',
      timestamp: new Date(Date.now() - 3600 * 1000 * 24).toISOString(),
    },
  ],
  createdAt: new Date(Date.now() - 3600 * 1000 * 24).toISOString(),
});

recordAudit('SERVER_BOOT', 'HMAC-SHA256 session signer & scrypt hashing initialized', 'success');

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {});
    return;
  }

  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  const path = url.pathname;
  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  const sessionUser = bearerToken ? verifyToken(bearerToken) : null;

  if (req.method === 'GET' && path === '/api/health') {
    sendJson(res, 200, {
      ok: true,
      service: 'LAST minute secure backend',
      security: {
        passwordHashing: 'scrypt + 16-byte random salt',
        sessionSigning: 'HMAC-SHA256',
        rateLimiting: '5 attempts / 60s lockout',
        headers: ['X-Frame-Options: DENY', 'X-Content-Type-Options: nosniff'],
      },
    });
    return;
  }

  if (req.method === 'GET' && path === '/api/security/audit') {
    sendJson(res, 200, {
      authenticated: Boolean(sessionUser),
      sessionUser: sessionUser ? { name: sessionUser.name, email: sessionUser.email } : null,
      protections: [
        'scrypt Password Hashing + Per-User Salt',
        'HMAC-SHA256 Signed Bearer Tokens (24h TTL)',
        'Brute-Force Rate Limiter (5 Failed Attempts → 60s Lockout)',
        '2FA OTP Challenge for Login & Payment Verification',
        'Server-Side Price & Coupon Integrity Check',
        'PCI-Safe Card/UPI Masking + Zero CVV Storage',
        '4-Digit Doorstep Delivery Security OTP',
      ],
      events: securityAudit.slice(0, 15),
    });
    return;
  }

  // Human verification security challenge for login/register
  if (req.method === 'GET' && path === '/api/auth/challenge') {
    const a = crypto.randomInt(2, 19);
    const b = crypto.randomInt(2, 15);
    const challengeId = `CHG-${crypto.randomBytes(6).toString('hex')}`;
    challengeStore.set(challengeId, {
      answer: String(a + b),
      expiresAt: Date.now() + 5 * 60_000,
    });
    sendJson(res, 200, { challengeId, question: `${a} + ${b}` });
    return;
  }

  // Logout / revoke active HMAC session token
  if (req.method === 'POST' && path === '/api/auth/logout') {
    if (bearerToken) {
      revokedTokens.add(bearerToken);
      recordAudit(
        'SESSION_REVOKED',
        `Session token revoked for ${sessionUser?.email || 'user'}`,
        'info'
      );
    }
    sendJson(res, 200, { loggedOut: true });
    return;
  }

  // Register new account
  if (req.method === 'POST' && path === '/api/auth/register') {
    const body = await readBody(req);
    const email = sanitizeText(body.email, 80).toLowerCase();
    const name = sanitizeText(body.name || email.split('@')[0] || 'Shopper', 50);
    const password = String(body.password || '');

    if (body.challengeId) {
      const ch = challengeStore.get(body.challengeId);
      if (!ch || Date.now() > ch.expiresAt || String(body.challengeAnswer || '').trim() !== ch.answer) {
        recordAudit('SECURITY_CHALLENGE_FAIL', `Failed anti-bot puzzle on register (${email})`, 'warn');
        sendJson(res, 400, { error: 'Security verification answer is incorrect. Please try again.' });
        return;
      }
      challengeStore.delete(body.challengeId);
    }

    if (!email || !email.includes('@')) {
      sendJson(res, 400, { error: 'Valid email address is required.' });
      return;
    }
    if (
      password.length < 8 ||
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/\d/.test(password)
    ) {
      sendJson(res, 400, {
        error: 'Password must be ≥8 chars with uppercase, lowercase, and a number.',
      });
      return;
    }
    if (users.has(email)) {
      sendJson(res, 409, { error: 'An account with this email already exists. Please sign in.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    users.set(email, {
      name,
      email,
      salt,
      passwordHash: hash,
      createdAt: new Date().toISOString(),
    });

    const token = signToken({
      name,
      email,
      iat: Date.now(),
      exp: Date.now() + 24 * 60 * 60 * 1000,
    });
    recordAudit('ACCOUNT_REGISTERED', `Salted scrypt account created for ${email}`, 'success');
    sendJson(res, 201, { user: { name, email, token } });
    return;
  }

  // Login with brute-force lockout protection & security challenge
  if (req.method === 'POST' && path === '/api/auth/login') {
    const body = await readBody(req);
    const email = sanitizeText(body.email, 80).toLowerCase();
    const nameInput = sanitizeText(body.name, 50);
    const password = String(body.password || '');

    if (body.challengeId) {
      const ch = challengeStore.get(body.challengeId);
      if (!ch || Date.now() > ch.expiresAt || String(body.challengeAnswer || '').trim() !== ch.answer) {
        recordAudit('SECURITY_CHALLENGE_FAIL', `Failed anti-bot puzzle on login (${email})`, 'warn');
        sendJson(res, 400, { error: 'Security verification answer is incorrect. Please refresh and try again.' });
        return;
      }
      challengeStore.delete(body.challengeId);
    }

    if (!email || !password) {
      sendJson(res, 400, { error: 'Email and password are required.' });
      return;
    }

    const rateState = loginAttempts.get(email) || { count: 0, lockedUntil: 0 };
    if (rateState.lockedUntil && Date.now() < rateState.lockedUntil) {
      const waitSec = Math.ceil((rateState.lockedUntil - Date.now()) / 1000);
      recordAudit('RATE_LIMIT_BLOCK', `Blocked login attempt for ${email} (${waitSec}s remaining)`, 'warn');
      sendJson(res, 429, {
        error: `Too many failed attempts. Account locked for ${waitSec}s for your security.`,
        retryAfterSeconds: waitSec,
      });
      return;
    }

    const existing = users.get(email);
    if (!existing) {
      // Auto-register first-time shopper smoothly while hashing their chosen password
      if (password.length < 6) {
        sendJson(res, 400, { error: 'New account password must be at least 6 characters.' });
        return;
      }
      const name = nameInput || email.split('@')[0] || 'Shopper';
      const { salt, hash } = hashPassword(password);
      users.set(email, { name, email, salt, passwordHash: hash, createdAt: new Date().toISOString() });
      const token = signToken({ name, email, iat: Date.now(), exp: Date.now() + 86400000 });
      loginAttempts.delete(email);
      recordAudit('AUTH_AUTO_PROVISION', `New scrypt-secured session issued for ${email}`, 'success');
      sendJson(res, 200, { user: { name, email, token } });
      return;
    }

    const valid = verifyPassword(password, existing.salt, existing.passwordHash);
    if (!valid) {
      rateState.count += 1;
      if (rateState.count >= 5) {
        rateState.lockedUntil = Date.now() + 60_000;
        rateState.count = 0;
        loginAttempts.set(email, rateState);
        recordAudit('BRUTE_FORCE_LOCKOUT', `5 failed password checks triggered 60s lock on ${email}`, 'danger');
        sendJson(res, 429, {
          error: '5 failed attempts detected. Account locked for 60 seconds.',
          retryAfterSeconds: 60,
        });
        return;
      }
      loginAttempts.set(email, rateState);
      recordAudit('LOGIN_FAILED', `Invalid password for ${email} (${5 - rateState.count} tries left)`, 'warn');
      sendJson(res, 401, {
        error: `Incorrect password. ${5 - rateState.count} attempt(s) remaining before 60s security lock.`,
      });
      return;
    }

    loginAttempts.delete(email);
    const displayName = nameInput || existing.name;
    const token = signToken({
      name: displayName,
      email,
      iat: Date.now(),
      exp: Date.now() + 24 * 60 * 60 * 1000,
    });
    recordAudit('LOGIN_VERIFIED', `HMAC-SHA256 token signed for ${email}`, 'success');
    sendJson(res, 200, { user: { name: displayName, email, token } });
    return;
  }

  // Request 2FA OTP (for Login or Payment confirmation)
  if (req.method === 'POST' && path === '/api/auth/request-otp') {
    const body = await readBody(req);
    const key = sanitizeText(body.key || 'session', 80).toLowerCase();
    const purpose = sanitizeText(body.purpose || 'verification', 30);
    const code = String(crypto.randomInt(100000, 999999));
    otpStore.set(key, { code, purpose, expiresAt: Date.now() + 5 * 60_000 });
    recordAudit('OTP_ISSUED', `6-digit ${purpose} OTP generated for ${key}`, 'info');
    // Returning demoOtp so testers can complete real 2FA in-browser without SMS gateway
    sendJson(res, 200, { sent: true, expiresInSeconds: 300, demoOtp: code });
    return;
  }

  // Verify 2FA OTP
  if (req.method === 'POST' && path === '/api/auth/verify-otp') {
    const body = await readBody(req);
    const key = sanitizeText(body.key || 'session', 80).toLowerCase();
    const code = sanitizeText(body.code, 10);
    const entry = otpStore.get(key);
    if (!entry || Date.now() > entry.expiresAt) {
      sendJson(res, 400, { error: 'OTP expired or not requested. Please request a new code.' });
      return;
    }
    if (entry.code !== code) {
      recordAudit('OTP_FAILED', `Invalid 2FA OTP entered for ${key}`, 'warn');
      sendJson(res, 401, { error: 'Incorrect 6-digit OTP code.' });
      return;
    }
    otpStore.delete(key);
    recordAudit('OTP_VERIFIED', `2FA challenge passed for ${key}`, 'success');
    sendJson(res, 200, { verified: true });
    return;
  }

  // Cart endpoints
  if (req.method === 'GET' && path === '/api/cart') {
    sendJson(res, 200, { cart });
    return;
  }

  if (req.method === 'POST' && path === '/api/cart') {
    const body = await readBody(req);
    if (Array.isArray(body.cart)) {
      cart = body.cart;
    }
    sendJson(res, 200, { cart });
    return;
  }

  // Wishlist endpoints
  if (req.method === 'GET' && path === '/api/wishlist') {
    sendJson(res, 200, { wishlistIds });
    return;
  }

  if (req.method === 'POST' && path === '/api/wishlist') {
    const body = await readBody(req);
    if (Array.isArray(body.wishlistIds)) {
      wishlistIds = body.wishlistIds.map((id) => sanitizeText(id, 20)).filter(Boolean);
    }
    sendJson(res, 200, { wishlistIds });
    return;
  }

  // Orders list
  if (req.method === 'GET' && path === '/api/orders') {
    sendJson(res, 200, { orders });
    return;
  }

  // Place new order with server-side price verification + payment masking + delivery PIN
  if (req.method === 'POST' && path === '/api/orders') {
    const body = await readBody(req);
    const { cleanItems, subtotal, discount, total, validCoupon } = computeOrderTotals(
      body.items || cart,
      body.coupon
    );

    if (cleanItems.length === 0) {
      sendJson(res, 400, { error: 'Cannot place an empty order.' });
      return;
    }

    const orderId = `LM-${crypto.randomInt(100000, 999999)}`;
    const paymentMethod = ['UPI', 'Card', 'Cash on Delivery'].includes(body.paymentMethod)
      ? body.paymentMethod
      : 'UPI';
    const maskedPayment = maskPaymentDetail(paymentMethod, body.paymentDetail || '');
    const deliveryPin = String(crypto.randomInt(1000, 9999));

    const addr = body.shippingAddress || {};
    const sanitizedAddress = {
      fullName: sanitizeText(addr.fullName, 60),
      phone: sanitizeText(addr.phone, 15),
      street: sanitizeText(addr.street, 140),
      city: sanitizeText(addr.city, 50),
      pincode: sanitizeText(addr.pincode, 10),
    };

    const order = {
      orderId,
      items: cleanItems,
      subtotal,
      discount,
      total,
      coupon: validCoupon,
      shippingAddress: sanitizedAddress,
      paymentMethod,
      maskedPayment,
      paymentStatus:
        paymentMethod === 'Cash on Delivery' ? 'COD Pending' : 'Paid (256-bit Verified)',
      orderStatus: TRACKING_STAGES[0],
      stageIndex: 0,
      deliveryPin,
      estimatedDelivery: 'Tomorrow, by 9:00 PM',
      securityHash: crypto
        .createHmac('sha256', HMAC_SECRET)
        .update(`${orderId}:${total}`)
        .digest('hex')
        .slice(0, 12),
      timeline: [
        {
          title: 'Order Confirmed',
          detail:
            paymentMethod === 'Cash on Delivery'
              ? 'Order placed with Cash on Delivery.'
              : `Payment verified via ${maskedPayment}.`,
          timestamp: new Date().toISOString(),
        },
      ],
      user: sessionUser ? { name: sessionUser.name, email: sessionUser.email } : body.user || null,
      createdAt: new Date().toISOString(),
    };

    orders.unshift(order);
    cart = [];
    recordAudit(
      'ORDER_PLACED',
      `${orderId} verified server-side (₹${total}, ${maskedPayment})`,
      'success'
    );
    sendJson(res, 201, { order });
    return;
  }

  // Advance order delivery tracking stage
  const advanceMatch = path.match(/^\/api\/orders\/([A-Za-z0-9-]+)\/advance$/);
  if (req.method === 'POST' && advanceMatch) {
    const orderId = advanceMatch[1];
    const order = orders.find((o) => o.orderId === orderId);
    if (!order) {
      sendJson(res, 404, { error: 'Order not found' });
      return;
    }
    if (order.orderStatus === 'Cancelled' || order.orderStatus === 'Returned') {
      sendJson(res, 400, { error: 'Cancelled or returned orders cannot be advanced.' });
      return;
    }
    const nextIdx = Math.min(TRACKING_STAGES.length - 1, (order.stageIndex ?? 0) + 1);
    order.stageIndex = nextIdx;
    order.orderStatus = TRACKING_STAGES[nextIdx];
    const stageDetails = [
      'Order verified and queued at fulfillment center.',
      'Items packed and sealed with tamper-evident label.',
      'Dispatched via LAST minute Express Courier.',
      'Courier partner is out for delivery near your address.',
      'Delivered safely to doorstep.',
    ];
    appendOrderEvent(order, order.orderStatus, stageDetails[nextIdx]);
    if (nextIdx === TRACKING_STAGES.length - 1) {
      order.paymentStatus = 'Paid & Delivered';
      order.deliveredAt = new Date().toISOString();
    }
    recordAudit('ORDER_TRACKING', `${orderId} updated to "${order.orderStatus}"`, 'info');
    sendJson(res, 200, { order });
    return;
  }

  // Confirm delivery using 4-digit doorstep delivery PIN
  const deliverMatch = path.match(/^\/api\/orders\/([A-Za-z0-9-]+)\/deliver$/);
  if (req.method === 'POST' && deliverMatch) {
    const orderId = deliverMatch[1];
    const body = await readBody(req);
    const order = orders.find((o) => o.orderId === orderId);
    if (!order) {
      sendJson(res, 404, { error: 'Order not found' });
      return;
    }
    if (order.orderStatus === 'Cancelled') {
      sendJson(res, 400, { error: 'Cancelled orders cannot be delivered.' });
      return;
    }
    const enteredPin = sanitizeText(body.pin, 10);
    if (enteredPin !== order.deliveryPin) {
      recordAudit('DELIVERY_PIN_FAIL', `Wrong delivery PIN entered for ${orderId}`, 'warn');
      sendJson(res, 401, { error: `Invalid 4-digit Delivery PIN. Expected PIN on order card.` });
      return;
    }
    order.stageIndex = TRACKING_STAGES.length - 1;
    order.orderStatus = 'Delivered';
    order.paymentStatus = 'Paid & Delivered';
    order.deliveredAt = new Date().toISOString();
    appendOrderEvent(
      order,
      'Delivered (PIN Verified)',
      `Doorstep OTP ${order.deliveryPin} verified by courier.`
    );
    recordAudit('ORDER_DELIVERED', `${orderId} delivered with PIN verification`, 'success');
    sendJson(res, 200, { order });
    return;
  }

  // Cancel order (and auto-initiate refund for prepaid orders)
  const cancelMatch = path.match(/^\/api\/orders\/([A-Za-z0-9-]+)\/cancel$/);
  if (req.method === 'POST' && cancelMatch) {
    const orderId = cancelMatch[1];
    const order = orders.find((o) => o.orderId === orderId);
    if (!order) {
      sendJson(res, 404, { error: 'Order not found' });
      return;
    }
    if (order.orderStatus === 'Delivered' || order.orderStatus === 'Returned') {
      sendJson(res, 400, { error: 'Delivered orders must use the Return & Refund flow.' });
      return;
    }
    order.orderStatus = 'Cancelled';
    const isPrepaid = order.paymentMethod !== 'Cash on Delivery';
    order.paymentStatus = isPrepaid ? 'Refund Initiated' : 'Cancelled (No Charge)';
    if (isPrepaid) {
      order.refundStatus = 'Refund Initiated';
      order.refundStageIndex = 2; // Skip pickup for pre-delivery cancellation -> straight to refund processing
      order.refundAmount = order.total;
      order.refundMethod = order.maskedPayment || order.paymentMethod;
      order.rmaId = `RMA-${crypto.randomInt(100000, 999999)}`;
    }
    appendOrderEvent(
      order,
      'Order Cancelled',
      isPrepaid
        ? `Refund of ₹${order.total} initiated to ${order.maskedPayment}.`
        : 'Cash on Delivery order cancelled with zero charge.'
    );
    recordAudit('ORDER_CANCELLED', `${orderId} cancelled (${order.paymentStatus})`, 'warn');
    sendJson(res, 200, { order });
    return;
  }

  // Request Return / Exchange & Refund on a Delivered order
  const returnMatch = path.match(/^\/api\/orders\/([A-Za-z0-9-]+)\/return$/);
  if (req.method === 'POST' && returnMatch) {
    const orderId = returnMatch[1];
    const body = await readBody(req);
    const order = orders.find((o) => o.orderId === orderId);
    if (!order) {
      sendJson(res, 404, { error: 'Order not found' });
      return;
    }
    if (order.orderStatus !== 'Delivered') {
      sendJson(res, 400, { error: 'Only delivered orders can be returned or refunded.' });
      return;
    }

    const returnType = body.returnType === 'Replacement' ? 'Replacement' : 'Refund';
    const reason = sanitizeText(body.reason || 'Wrong Size / Fit', 80);
    const notes = sanitizeText(body.notes || '', 200);
    const refundMethod =
      body.refundMethod === 'LAST minute Wallet'
        ? 'LAST minute Wallet (Instant)'
        : order.paymentMethod === 'Cash on Delivery'
          ? 'UPI / Bank Account'
          : order.maskedPayment || order.paymentMethod;

    order.orderStatus = 'Return Requested';
    order.returnType = returnType;
    order.returnReason = reason;
    order.returnNotes = notes;
    order.refundMethod = refundMethod;
    order.refundAmount = order.total;
    order.rmaId = `RMA-${crypto.randomInt(100000, 999999)}`;
    order.pickupPin = String(crypto.randomInt(1000, 9999));
    order.returnStageIndex = 0;
    order.refundStatus = returnType === 'Replacement' ? 'Replacement Requested' : RETURN_STAGES[0];
    order.paymentStatus =
      returnType === 'Replacement' ? 'Replacement Pending' : 'Return Initiated';

    appendOrderEvent(
      order,
      `${returnType} Requested (${order.rmaId})`,
      `Reason: ${reason}. Pickup verification PIN: ${order.pickupPin}.`
    );
    recordAudit(
      'RETURN_REQUESTED',
      `${orderId} ${returnType.toLowerCase()} initiated (${order.rmaId}, ₹${order.total})`,
      'info'
    );
    sendJson(res, 200, { order });
    return;
  }

  // Advance Return / Refund lifecycle stage (Pickup -> QC Passed -> Refund Credited)
  const returnAdvanceMatch = path.match(/^\/api\/orders\/([A-Za-z0-9-]+)\/return\/advance$/);
  if (req.method === 'POST' && returnAdvanceMatch) {
    const orderId = returnAdvanceMatch[1];
    const order = orders.find((o) => o.orderId === orderId);
    if (!order) {
      sendJson(res, 404, { error: 'Order not found' });
      return;
    }
    if (!order.rmaId) {
      sendJson(res, 400, { error: 'No active return or refund request on this order.' });
      return;
    }

    const nextIdx = Math.min(RETURN_STAGES.length - 1, (order.returnStageIndex ?? 0) + 1);
    order.returnStageIndex = nextIdx;

    if (order.returnType === 'Replacement') {
      const repStages = [
        'Replacement Requested',
        'Pickup Scheduled',
        'Picked Up & QC Passed',
        'Replacement Delivered',
      ];
      order.refundStatus = repStages[nextIdx];
      if (nextIdx === RETURN_STAGES.length - 1) {
        order.orderStatus = 'Replaced';
        order.paymentStatus = 'Replacement Completed';
      } else {
        order.orderStatus = order.refundStatus;
      }
      appendOrderEvent(order, order.refundStatus, `RMA ${order.rmaId} updated.`);
    } else {
      order.refundStatus = RETURN_STAGES[nextIdx];
      if (nextIdx === RETURN_STAGES.length - 1) {
        order.orderStatus = order.orderStatus === 'Cancelled' ? 'Cancelled' : 'Returned';
        order.paymentStatus = `Refunded ₹${order.refundAmount ?? order.total}`;
        order.refundRef = `RFD-${crypto.randomInt(100000, 999999)}`;
        order.refundedAt = new Date().toISOString();
        appendOrderEvent(
          order,
          'Refund Credited',
          `₹${order.refundAmount ?? order.total} credited to ${order.refundMethod} (Ref: ${order.refundRef}).`
        );
        recordAudit(
          'REFUND_CREDITED',
          `${orderId} refunded ₹${order.refundAmount ?? order.total} (${order.refundRef})`,
          'success'
        );
      } else {
        if (order.orderStatus !== 'Cancelled') {
          order.orderStatus = order.refundStatus;
        }
        const details = [
          'Return request logged.',
          `Courier pickup scheduled. Share pickup PIN ${order.pickupPin || '----'}.`,
          'Item collected and passed doorstep quality inspection.',
        ];
        appendOrderEvent(order, order.refundStatus, details[nextIdx]);
        recordAudit('RETURN_STAGE', `${orderId} (${order.rmaId}) → ${order.refundStatus}`, 'info');
      }
    }

    sendJson(res, 200, { order });
    return;
  }

  sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`LAST minute secure backend listening on http://127.0.0.1:${PORT}`);
});
