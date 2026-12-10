import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import express from 'express';
import type { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  extractAuth,
  hashPassword,
  requireAdmin,
  requireAuth,
  safeCompareSecret,
  signSessionToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './src/server/auth.ts';
import {
  computeAnalytics,
  loadStore,
  normalizePhone,
  recalculateProductMetrics,
  sanitizeProfile,
  saveStore,
} from './src/server/store.ts';
import {
  ORDER_STATUSES,
  SHOE_SIZES,
  type Order,
  type OrderStatus,
  type PaymentMethod,
  type Product,
  type ShoeSize,
  type StoreSettings,
} from './src/types.ts';

const PORT = 3000;
const UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads');
const PAYMENT_UPLOADS_DIR = path.join(UPLOADS_ROOT, 'payments');
const PRODUCT_UPLOADS_DIR = path.join(UPLOADS_ROOT, 'products');

fs.mkdirSync(PAYMENT_UPLOADS_DIR, { recursive: true });
fs.mkdirSync(PRODUCT_UPLOADS_DIR, { recursive: true });

const PAYMENT_ACCOUNT_DETAILS: Record<PaymentMethod, string> = {
  EasyPaisa: 'EasyPaisa Mobile Account: 03137864005 (SULMAN AJMAL)',
  JazzCash: 'JazzCash Mobile Account: 03009449651 (SULMAN AJMAL)',
  SadaPay: 'SadaPay Account: 03009449651 (SULMAN AJMAL)',
  NayaPay: 'NayaPay Account: 03009449651 (SULMAN AJMAL)',
  'Bank Transfer':
    'Account Title: SULMAN AJMAL | Account No: 09080103170980 | IBAN: PK66MEZN0009080103170980',
};

const sseClients = new Set<Response>();

function broadcastOrderEvent(payload: {
  type: 'order_created' | 'order_updated';
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: string;
  updatedAt: string;
}): void {
  const data = `data: ${JSON.stringify(payload)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(data);
    } catch {
      sseClients.delete(client);
    }
  }
}

function saveBase64Image(
  dataUrl: string,
  targetDir: string,
  publicPrefix: string
): { url: string } | { error: string } {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl.trim());
  if (!match) {
    return { error: 'Please upload a valid JPG, PNG, or WebP image.' };
  }
  const mime = match[1].toLowerCase();
  const base64Data = match[2];
  const buffer = Buffer.from(base64Data, 'base64');
  if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
    return { error: 'Image size must be under 5 MB.' };
  }
  const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
  const fileName = `${crypto.randomUUID()}.${ext}`;
  const resolvedBase = path.resolve(targetDir);
  const resolvedTarget = path.resolve(resolvedBase, fileName);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    return { error: 'Invalid upload destination.' };
  }
  fs.writeFileSync(resolvedTarget, buffer);
  return { url: `${publicPrefix}/${fileName}` };
}

function generateOrderNumber(existingOrders: Order[]): string {
  const year = new Date().getFullYear();
  const used = new Set(existingOrders.map((o) => o.orderNumber));
  let seq = 1041 + existingOrders.length;
  let candidate = `SL-${year}-${seq}`;
  while (used.has(candidate)) {
    seq += 1;
    candidate = `SL-${year}-${seq}`;
  }
  return candidate;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));
  app.use(extractAuth);

  // Serve uploaded images safely
  app.use('/uploads', express.static(UPLOADS_ROOT));

  // Public Storefront Boot Data
  app.get('/api/storefront', (_req: Request, res: Response) => {
    const store = loadStore();
    const products = store.products.map((p) => recalculateProductMetrics(p, store.reviews));
    res.json({
      categories: [...store.categories].sort((a, b) => a.displayOrder - b.displayOrder),
      products,
      reviews: store.reviews,
      settings: store.settings,
    });
  });

  // Public Single Product + Reviews
  app.get('/api/products/:slugOrId', (req: Request, res: Response) => {
    const store = loadStore();
    const param = String(req.params.slugOrId);
    const found = store.products.find((p) => p.id === param || p.slug === param);
    if (!found) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const reviews = store.reviews.filter((r) => r.productId === found.id);
    res.json({
      ...recalculateProductMetrics(found, store.reviews),
      reviews,
    });
  });

  // Submit Product Review
  app.post('/api/products/:id/reviews', (req: AuthenticatedRequest, res: Response) => {
    const store = loadStore();
    const product = store.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const { customerName, city, rating, comment } = req.body as {
      customerName?: string;
      city?: string;
      rating?: number;
      comment?: string;
    };

    const cleanName = (customerName || req.auth?.fullName || '').trim();
    const cleanComment = (comment || '').trim();
    const numRating = Number(rating);

    if (!cleanName || cleanComment.length < 6 || !Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
      res.status(400).json({ error: 'Please provide your name, a 1–5 star rating, and a brief review.' });
      return;
    }

    const review = {
      id: `rev-${crypto.randomUUID()}`,
      productId: product.id,
      userId: req.auth?.userId ?? null,
      customerName: cleanName.slice(0, 80),
      city: (city || 'Pakistan').trim().slice(0, 60),
      rating: numRating,
      comment: cleanComment.slice(0, 800),
      verifiedPurchase: Boolean(
        req.auth &&
          store.orders.some(
            (o) =>
              o.userId === req.auth?.userId &&
              o.status !== 'Cancelled' &&
              o.items.some((i) => i.productId === product.id)
          )
      ),
      createdAt: new Date().toISOString(),
    };

    store.reviews.unshift(review);
    saveStore(store);
    res.status(201).json(review);
  });

  // Validate Discount Coupon
  app.post('/api/coupons/validate', (req: Request, res: Response) => {
    const store = loadStore();
    const { code, subtotal } = req.body as { code?: string; subtotal?: number };
    const cleanCode = (code || '').trim().toUpperCase();
    const numericSubtotal = Number(subtotal) || 0;
    if (!cleanCode) {
      res.status(400).json({ error: 'Enter a coupon code.' });
      return;
    }
    const coupon = store.coupons.find((c) => c.code.toUpperCase() === cleanCode && c.isActive);
    if (!coupon) {
      res.status(404).json({ error: 'This discount code is invalid or expired.' });
      return;
    }
    if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
      res.status(400).json({ error: 'This discount code has expired.' });
      return;
    }
    if (numericSubtotal < coupon.minOrderAmount) {
      res.status(400).json({
        error: `Minimum order of PKR ${coupon.minOrderAmount.toLocaleString('en-PK')} required for ${coupon.code}.`,
      });
      return;
    }
    const discountAmount =
      coupon.discountType === 'percentage'
        ? Math.round((numericSubtotal * coupon.discountValue) / 100)
        : Math.min(coupon.discountValue, numericSubtotal);

    res.json({
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      discountAmount,
    });
  });

  // Upload Payment Screenshot Proof
  app.post('/api/uploads/payment-proof', (req: Request, res: Response) => {
    const { imageData } = req.body as { imageData?: string };
    if (!imageData || typeof imageData !== 'string') {
      res.status(400).json({ error: 'Payment screenshot file is required.' });
      return;
    }
    const saved = saveBase64Image(imageData, PAYMENT_UPLOADS_DIR, '/uploads/payments');
    if ('error' in saved) {
      res.status(400).json({ error: saved.error });
      return;
    }
    res.status(201).json(saved);
  });

  // Place Order (Manual Pakistani Payment)
  app.post('/api/orders', (req: AuthenticatedRequest, res: Response) => {
    const store = loadStore();
    const body = req.body as {
      customerName?: string;
      phone?: string;
      email?: string;
      city?: string;
      address?: string;
      postalCode?: string;
      orderNotes?: string;
      discountCode?: string;
      paymentMethod?: PaymentMethod;
      transactionRef?: string;
      screenshotUrl?: string;
      items?: Array<{
        productId: string;
        size: ShoeSize;
        color: string;
        quantity: number;
      }>;
    };

    const customerName = (body.customerName || '').trim();
    const phone = (body.phone || '').trim();
    const email = (body.email || req.auth?.email || '').trim();
    const city = (body.city || '').trim();
    const address = (body.address || '').trim();
    const postalCode = (body.postalCode || '').trim();
    const orderNotes = (body.orderNotes || '').trim();
    const paymentMethod = body.paymentMethod;
    const transactionRef = (body.transactionRef || '').trim();
    const screenshotUrl = (body.screenshotUrl || '').trim();

    if (!customerName || normalizePhone(phone).length < 10 || !city || !address) {
      res.status(400).json({ error: 'Please complete your full name, valid phone number, city, and delivery address.' });
      return;
    }

    if (!paymentMethod || !(paymentMethod in PAYMENT_ACCOUNT_DETAILS)) {
      res.status(400).json({ error: 'Please select a valid Pakistani payment method.' });
      return;
    }

    if (!screenshotUrl && !transactionRef) {
      res.status(400).json({ error: 'Please upload your payment screenshot or provide a transaction reference ID.' });
      return;
    }

    if (!Array.isArray(body.items) || body.items.length === 0) {
      res.status(400).json({ error: 'Your shopping bag is empty.' });
      return;
    }

    // Validate items & compute authoritative subtotal
    let subtotal = 0;
    const verifiedItems: Order['items'] = [];
    const orderId = `ord-${crypto.randomUUID()}`;

    for (const reqItem of body.items) {
      const product = store.products.find((p) => p.id === reqItem.productId);
      if (!product) {
        res.status(400).json({ error: 'One of the selected items is no longer available.' });
        return;
      }
      const qty = Math.floor(Number(reqItem.quantity));
      if (!Number.isFinite(qty) || qty < 1 || qty > 10) {
        res.status(400).json({ error: `Invalid quantity for ${product.name}.` });
        return;
      }
      const sizeNum = Number(reqItem.size) as ShoeSize;
      if (!SHOE_SIZES.includes(sizeNum)) {
        res.status(400).json({ error: `Invalid shoe size selected for ${product.name}.` });
        return;
      }
      const invEntry = product.inventory.find(
        (inv) => inv.size === sizeNum && inv.color.toLowerCase() === String(reqItem.color).toLowerCase()
      );
      if (!invEntry || invEntry.stockQuantity < qty) {
        res.status(409).json({
          error: `Insufficient stock for ${product.name} (${reqItem.color}, EU ${sizeNum}).`,
        });
        return;
      }

      const unitPrice = product.salePrice > 0 ? product.salePrice : product.originalPrice;
      subtotal += unitPrice * qty;
      verifiedItems.push({
        id: `item-${crypto.randomUUID()}`,
        orderId,
        productId: product.id,
        productName: product.name,
        productImage: product.images[0]?.imageUrl || '',
        size: sizeNum,
        color: invEntry.color,
        quantity: qty,
        unitPrice,
      });
    }

    // Apply coupon server-side if provided
    let discountCode: string | null = null;
    let discountAmount = 0;
    if (body.discountCode && body.discountCode.trim()) {
      const cleanCode = body.discountCode.trim().toUpperCase();
      const coupon = store.coupons.find((c) => c.code.toUpperCase() === cleanCode && c.isActive);
      if (coupon && subtotal >= coupon.minOrderAmount) {
        discountCode = coupon.code;
        discountAmount =
          coupon.discountType === 'percentage'
            ? Math.round((subtotal * coupon.discountValue) / 100)
            : Math.min(coupon.discountValue, subtotal);
        coupon.usageCount += 1;
      }
    }

    const discountedSubtotal = Math.max(0, subtotal - discountAmount);
    const shippingCharge =
      discountedSubtotal >= store.settings.freeDeliveryThreshold ? 0 : store.settings.shippingCharge;
    const totalAmount = discountedSubtotal + shippingCharge;

    // Deduct stock
    for (const item of verifiedItems) {
      const product = store.products.find((p) => p.id === item.productId);
      const invEntry = product?.inventory.find(
        (inv) => inv.size === item.size && inv.color === item.color
      );
      if (invEntry && product) {
        invEntry.stockQuantity = Math.max(0, invEntry.stockQuantity - item.quantity);
        product.stockQuantity = product.inventory.reduce((sum, e) => sum + e.stockQuantity, 0);
      }
    }

    const now = new Date().toISOString();
    const orderNumber = generateOrderNumber(store.orders);

    const newOrder: Order = {
      id: orderId,
      orderNumber,
      userId: req.auth?.userId ?? null,
      customerName: customerName.slice(0, 100),
      phone: phone.slice(0, 30),
      email: email.slice(0, 120),
      city: city.slice(0, 60),
      address: address.slice(0, 300),
      postalCode: postalCode.slice(0, 20),
      orderNotes: orderNotes.slice(0, 400),
      subtotal,
      shippingCharge,
      discountCode,
      discountAmount,
      totalAmount,
      status: 'Pending',
      items: verifiedItems,
      payment: {
        id: `pay-${crypto.randomUUID()}`,
        orderId,
        method: paymentMethod,
        accountDetails: PAYMENT_ACCOUNT_DETAILS[paymentMethod],
        transactionRef: transactionRef.slice(0, 100),
        screenshotUrl,
        status: 'Pending Verification',
        verifiedBy: null,
        verifiedAt: null,
        notes: '',
        createdAt: now,
      },
      createdAt: now,
      updatedAt: now,
    };

    store.orders.unshift(newOrder);
    saveStore(store);
    broadcastOrderEvent({
      type: 'order_created',
      orderNumber: newOrder.orderNumber,
      status: newOrder.status,
      paymentStatus: newOrder.payment.status,
      updatedAt: now,
    });

    res.status(201).json(newOrder);
  });

  // Public Order Tracking (requires exact orderNumber + matching phone suffix)
  app.get('/api/orders/track', (req: Request, res: Response) => {
    const store = loadStore();
    const orderNumber = String(req.query.orderNumber || '').trim().toUpperCase();
    const phone = normalizePhone(String(req.query.phone || ''));
    if (!orderNumber || phone.length < 7) {
      res.status(400).json({ error: 'Enter both your Order ID and phone number to track your parcel.' });
      return;
    }
    const order = store.orders.find((o) => o.orderNumber.toUpperCase() === orderNumber);
    if (!order || normalizePhone(order.phone).slice(-7) !== phone.slice(-7)) {
      res.status(404).json({ error: 'No matching order found. Please check your Order ID and phone number.' });
      return;
    }
    res.json(order);
  });

  // Real-Time Order Updates Stream (SSE)
  app.get('/api/orders/stream', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);
    sseClients.add(res);
    req.on('close', () => {
      sseClients.delete(res);
    });
  });

  // Customer Auth: Register
  app.post('/api/auth/register', (req: Request, res: Response) => {
    const store = loadStore();
    const { email, password, fullName, phone, city } = req.body as {
      email?: string;
      password?: string;
      fullName?: string;
      phone?: string;
      city?: string;
    };

    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanName = (fullName || '').trim();
    if (!cleanEmail || !cleanEmail.includes('@') || !cleanName || !password || password.length < 6) {
      res.status(400).json({ error: 'Provide your full name, valid email, and a password (min 6 characters).' });
      return;
    }

    if (store.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const newUser = {
      id: `usr-${crypto.randomUUID()}`,
      email: cleanEmail,
      fullName: cleanName.slice(0, 100),
      phone: (phone || '').trim().slice(0, 30),
      city: (city || '').trim().slice(0, 60),
      role: 'customer' as const,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };

    store.users.push(newUser);
    saveStore(store);

    const token = signSessionToken({
      userId: newUser.id,
      email: newUser.email,
      role: 'customer',
      fullName: newUser.fullName,
    });

    res.status(201).json({
      token,
      profile: sanitizeProfile(newUser),
    });
  });

  // Customer Auth: Login
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const store = loadStore();
    const { email, password } = req.body as { email?: string; password?: string };
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = store.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
    });

    res.json({
      token,
      profile: sanitizeProfile(user),
    });
  });

  // Current User Session + Private Orders + Saved Addresses
  app.get('/api/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const store = loadStore();
    if (req.auth?.role === 'admin' && req.auth.userId === 'admin-owner') {
      res.json({
        profile: {
          id: 'admin-owner',
          email: req.auth.email,
          fullName: 'SULMAN AJMAL',
          phone: '0320947334',
          city: 'Gujranwala',
          role: 'admin',
          createdAt: new Date().toISOString(),
        },
        orders: [],
        addresses: [],
      });
      return;
    }

    const user = store.users.find((u) => u.id === req.auth?.userId);
    if (!user) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }
    const orders = store.orders.filter((o) => o.userId === user.id);
    const addresses = store.addresses.filter((a) => a.userId === user.id);
    res.json({
      profile: sanitizeProfile(user),
      orders,
      addresses,
    });
  });

  app.put('/api/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const store = loadStore();
    const user = store.users.find((u) => u.id === req.auth?.userId);
    if (!user) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }
    const { fullName, phone, city } = req.body as { fullName?: string; phone?: string; city?: string };
    if (fullName?.trim()) user.fullName = fullName.trim().slice(0, 100);
    if (typeof phone === 'string') user.phone = phone.trim().slice(0, 30);
    if (typeof city === 'string') user.city = city.trim().slice(0, 60);
    saveStore(store);
    res.json(sanitizeProfile(user));
  });

  app.post('/api/addresses', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const store = loadStore();
    const { label, fullName, phone, city, streetAddress, postalCode } = req.body as {
      label?: string;
      fullName?: string;
      phone?: string;
      city?: string;
      streetAddress?: string;
      postalCode?: string;
    };
    if (!fullName?.trim() || !phone?.trim() || !city?.trim() || !streetAddress?.trim()) {
      res.status(400).json({ error: 'Complete all address fields.' });
      return;
    }
    const addr = {
      id: `addr-${crypto.randomUUID()}`,
      userId: req.auth!.userId,
      label: (label || 'Home').trim().slice(0, 40),
      fullName: fullName.trim().slice(0, 100),
      phone: phone.trim().slice(0, 30),
      city: city.trim().slice(0, 60),
      streetAddress: streetAddress.trim().slice(0, 250),
      postalCode: (postalCode || '').trim().slice(0, 20),
      isDefault: !store.addresses.some((a) => a.userId === req.auth!.userId),
    };
    store.addresses.push(addr);
    saveStore(store);
    res.status(201).json(addr);
  });

  app.delete('/api/addresses/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const store = loadStore();
    const idx = store.addresses.findIndex((a) => a.id === req.params.id && a.userId === req.auth!.userId);
    if (idx === -1) {
      res.status(404).json({ error: 'Address not found.' });
      return;
    }
    store.addresses.splice(idx, 1);
    saveStore(store);
    res.json({ deleted: true });
  });

  // Contact Inquiry & Newsletter
  app.post('/api/contact', (req: Request, res: Response) => {
    const store = loadStore();
    const { name, phone, email, subject, message } = req.body as {
      name?: string;
      phone?: string;
      email?: string;
      subject?: string;
      message?: string;
    };
    if (!name?.trim() || !message?.trim()) {
      res.status(400).json({ error: 'Please include your name and message.' });
      return;
    }
    const inquiry = {
      id: `inq-${crypto.randomUUID()}`,
      name: name.trim().slice(0, 100),
      phone: (phone || '').trim().slice(0, 30),
      email: (email || '').trim().slice(0, 120),
      subject: (subject || 'Customer Inquiry').trim().slice(0, 120),
      message: message.trim().slice(0, 1000),
      createdAt: new Date().toISOString(),
    };
    store.inquiries.unshift(inquiry);
    saveStore(store);
    res.status(201).json({ received: true, id: inquiry.id });
  });

  app.post('/api/newsletter', (req: Request, res: Response) => {
    const store = loadStore();
    const { email } = req.body as { email?: string };
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!store.newsletter.some((n) => n.email === cleanEmail)) {
      store.newsletter.unshift({
        id: `sub-${crypto.randomUUID()}`,
        email: cleanEmail,
        createdAt: new Date().toISOString(),
      });
      saveStore(store);
    }
    res.status(201).json({ subscribed: true });
  });

  // =========================================================
  // ADMIN AUTHENTICATION (First-Run Claim or ADMIN_PASSCODE)
  // =========================================================
  app.get('/api/admin/auth/status', (_req: Request, res: Response) => {
    const store = loadStore();
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    const envConfigured = Boolean(envPasscode && envPasscode.length > 0);
    const claimed = Boolean(store.adminCredentialHash);
    res.json({
      envConfigured,
      needsSetup: !envConfigured && !claimed,
    });
  });

  app.post('/api/admin/auth/claim', (req: Request, res: Response) => {
    const store = loadStore();
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode && envPasscode.length > 0) {
      res.status(403).json({ error: 'Admin passcode is managed via server environment configuration.' });
      return;
    }
    if (store.adminCredentialHash) {
      res.status(409).json({ error: 'Admin access has already been claimed. Please sign in.' });
      return;
    }
    const { passcode } = req.body as { passcode?: string };
    if (!passcode || passcode.trim().length < 6) {
      res.status(400).json({ error: 'Choose an admin password with at least 6 characters.' });
      return;
    }
    store.adminCredentialHash = hashPassword(passcode.trim());
    saveStore(store);

    const token = signSessionToken({
      userId: 'admin-owner',
      email: 'salmanajmal791@gmail.com',
      role: 'admin',
      fullName: 'SULMAN AJMAL',
    });

    res.status(201).json({
      token,
      profile: {
        id: 'admin-owner',
        email: 'salmanajmal791@gmail.com',
        fullName: 'SULMAN AJMAL',
        phone: '0320947334',
        city: 'Gujranwala',
        role: 'admin',
        createdAt: new Date().toISOString(),
      },
    });
  });

  app.post('/api/admin/auth/login', (req: Request, res: Response) => {
    const store = loadStore();
    const { passcode } = req.body as { passcode?: string };
    if (!passcode) {
      res.status(400).json({ error: 'Admin password is required.' });
      return;
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    let authorized = false;
    if (envPasscode && envPasscode.length > 0) {
      authorized = safeCompareSecret(passcode, envPasscode);
    } else if (store.adminCredentialHash) {
      authorized = verifyPassword(passcode, store.adminCredentialHash);
    } else {
      res.status(400).json({ error: 'Admin access has not been initialized yet.' });
      return;
    }

    if (!authorized) {
      res.status(401).json({ error: 'Incorrect admin password.' });
      return;
    }

    const token = signSessionToken({
      userId: 'admin-owner',
      email: 'salmanajmal791@gmail.com',
      role: 'admin',
      fullName: 'SULMAN AJMAL',
    });

    res.json({
      token,
      profile: {
        id: 'admin-owner',
        email: 'salmanajmal791@gmail.com',
        fullName: 'SULMAN AJMAL',
        phone: '0320947334',
        city: 'Gujranwala',
        role: 'admin',
        createdAt: new Date().toISOString(),
      },
    });
  });

  // =========================================================
  // ADMIN PROTECTED ROUTES
  // =========================================================
  app.get('/api/admin/dashboard', requireAdmin, (_req: Request, res: Response) => {
    const store = loadStore();
    const products = store.products.map((p) => recalculateProductMetrics(p, store.reviews));
    res.json({
      analytics: computeAnalytics(store),
      orders: store.orders,
      products,
      categories: store.categories,
      coupons: store.coupons,
      customers: store.users.filter((u) => u.role === 'customer').map(sanitizeProfile),
      settings: store.settings,
      inquiries: store.inquiries,
      newsletterCount: store.newsletter.length,
    });
  });

  app.post('/api/admin/uploads/product-image', requireAdmin, (req: Request, res: Response) => {
    const { imageData } = req.body as { imageData?: string };
    if (!imageData || typeof imageData !== 'string') {
      res.status(400).json({ error: 'Image file data is required.' });
      return;
    }
    const saved = saveBase64Image(imageData, PRODUCT_UPLOADS_DIR, '/uploads/products');
    if ('error' in saved) {
      res.status(400).json({ error: saved.error });
      return;
    }
    res.status(201).json(saved);
  });

  // Admin: Create Product
  app.post('/api/admin/products', requireAdmin, (req: Request, res: Response) => {
    const store = loadStore();
    const body = req.body as {
      name?: string;
      categoryId?: string;
      originalPrice?: number;
      salePrice?: number;
      description?: string;
      sizes?: ShoeSize[];
      colors?: Array<{ name: string; hex: string }>;
      imageUrls?: string[];
      isNewArrival?: boolean;
      isBestSeller?: boolean;
      defaultStockPerVariant?: number;
    };

    const name = (body.name || '').trim();
    const category = store.categories.find((c) => c.id === body.categoryId);
    const originalPrice = Math.max(0, Math.round(Number(body.originalPrice) || 0));
    const salePrice = Math.max(0, Math.round(Number(body.salePrice) || originalPrice));

    if (!name || !category || originalPrice <= 0) {
      res.status(400).json({ error: 'Product name, valid category, and price are required.' });
      return;
    }

    const sizes: ShoeSize[] =
      Array.isArray(body.sizes) && body.sizes.length
        ? body.sizes.filter((s): s is ShoeSize => SHOE_SIZES.includes(s))
        : [...SHOE_SIZES];

    const colors =
      Array.isArray(body.colors) && body.colors.length
        ? body.colors
        : [{ name: 'Blush Cream', hex: '#E8D5CE' }];

    const imageUrls =
      Array.isArray(body.imageUrls) && body.imageUrls.length
        ? body.imageUrls.filter((u) => typeof u === 'string' && u.trim().length > 0)
        : [category.imageUrl];

    const id = `prod-${crypto.randomUUID().slice(0, 8)}`;
    const slugBase = slugify(name);
    const slug = store.products.some((p) => p.slug === slugBase)
      ? `${slugBase}-${id.slice(-4)}`
      : slugBase;

    const perVariant = Math.max(0, Math.round(Number(body.defaultStockPerVariant) || 8));
    const inventory = [];
    for (const color of colors) {
      for (const size of sizes) {
        inventory.push({
          id: `inv-${id}-${slugify(color.name)}-${size}`,
          productId: id,
          size,
          color: color.name,
          stockQuantity: perVariant,
        });
      }
    }

    const product: Product = {
      id,
      slug,
      name,
      categoryId: category.id,
      categorySlug: category.slug,
      categoryName: category.name,
      originalPrice,
      salePrice,
      description: (body.description || 'Handcrafted Pakistani footwear tailored for comfort and poise.').trim(),
      sizes,
      colors,
      stockQuantity: inventory.reduce((s, e) => s + e.stockQuantity, 0),
      isNewArrival: Boolean(body.isNewArrival),
      isBestSeller: Boolean(body.isBestSeller),
      images: imageUrls.map((url, idx) => ({
        id: `img-${id}-${idx}`,
        productId: id,
        imageUrl: url,
        altText: `${name} — view ${idx + 1}`,
        sortOrder: idx,
      })),
      inventory,
      ratingAvg: 5.0,
      reviewCount: 0,
      createdAt: new Date().toISOString(),
    };

    store.products.unshift(product);
    saveStore(store);
    res.status(201).json(product);
  });

  // Admin: Update Product
  app.put('/api/admin/products/:id', requireAdmin, (req: Request, res: Response) => {
    const store = loadStore();
    const idx = store.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const existing = store.products[idx];
    const body = req.body as {
      name?: string;
      categoryId?: string;
      originalPrice?: number;
      salePrice?: number;
      description?: string;
      sizes?: ShoeSize[];
      colors?: Array<{ name: string; hex: string }>;
      imageUrls?: string[];
      isNewArrival?: boolean;
      isBestSeller?: boolean;
      inventory?: Array<{ size: ShoeSize; color: string; stockQuantity: number }>;
    };

    const category = body.categoryId
      ? store.categories.find((c) => c.id === body.categoryId) ?? {
          id: existing.categoryId,
          slug: existing.categorySlug,
          name: existing.categoryName,
          imageUrl: existing.images[0]?.imageUrl || '',
        }
      : {
          id: existing.categoryId,
          slug: existing.categorySlug,
          name: existing.categoryName,
          imageUrl: existing.images[0]?.imageUrl || '',
        };

    const nextSizes: ShoeSize[] =
      Array.isArray(body.sizes) && body.sizes.length
        ? body.sizes.filter((s): s is ShoeSize => SHOE_SIZES.includes(s))
        : existing.sizes;

    const nextColors =
      Array.isArray(body.colors) && body.colors.length ? body.colors : existing.colors;

    const nextInventory = Array.isArray(body.inventory)
      ? body.inventory.map((inv) => ({
          id: `inv-${existing.id}-${slugify(inv.color)}-${inv.size}`,
          productId: existing.id,
          size: inv.size,
          color: inv.color,
          stockQuantity: Math.max(0, Math.round(Number(inv.stockQuantity) || 0)),
        }))
      : (() => {
          const rebuilt = [];
          for (const color of nextColors) {
            for (const size of nextSizes) {
              const prev = existing.inventory.find(
                (i) => i.size === size && i.color.toLowerCase() === color.name.toLowerCase()
              );
              rebuilt.push({
                id: `inv-${existing.id}-${slugify(color.name)}-${size}`,
                productId: existing.id,
                size,
                color: color.name,
                stockQuantity: prev ? prev.stockQuantity : 6,
              });
            }
          }
          return rebuilt;
        })();

    const nextImages =
      Array.isArray(body.imageUrls) && body.imageUrls.length
        ? body.imageUrls
            .filter((u) => typeof u === 'string' && u.trim().length > 0)
            .map((url, sortOrder) => ({
              id: `img-${existing.id}-${sortOrder}`,
              productId: existing.id,
              imageUrl: url,
              altText: `${body.name?.trim() || existing.name} — view ${sortOrder + 1}`,
              sortOrder,
            }))
        : existing.images;

    const updated: Product = {
      ...existing,
      name: body.name?.trim() || existing.name,
      categoryId: category.id,
      categorySlug: category.slug,
      categoryName: category.name,
      originalPrice:
        body.originalPrice !== undefined ? Math.max(0, Math.round(Number(body.originalPrice))) : existing.originalPrice,
      salePrice:
        body.salePrice !== undefined ? Math.max(0, Math.round(Number(body.salePrice))) : existing.salePrice,
      description: body.description?.trim() || existing.description,
      sizes: nextSizes,
      colors: nextColors,
      images: nextImages,
      inventory: nextInventory,
      stockQuantity: nextInventory.reduce((s, e) => s + e.stockQuantity, 0),
      isNewArrival: body.isNewArrival !== undefined ? Boolean(body.isNewArrival) : existing.isNewArrival,
      isBestSeller: body.isBestSeller !== undefined ? Boolean(body.isBestSeller) : existing.isBestSeller,
    };

    store.products[idx] = recalculateProductMetrics(updated, store.reviews);
    saveStore(store);
    res.json(store.products[idx]);
  });

  // Admin: Delete Product
  app.delete('/api/admin/products/:id', requireAdmin, (req: Request, res: Response) => {
    const store = loadStore();
    const idx = store.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    store.products.splice(idx, 1);
    saveStore(store);
    res.json({ deleted: true });
  });

  // Admin: Verify Payment (Approve / Reject)
  app.patch('/api/admin/orders/:id/payment', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const store = loadStore();
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const { status, notes } = req.body as { status?: 'Approved' | 'Rejected'; notes?: string };
    if (status !== 'Approved' && status !== 'Rejected') {
      res.status(400).json({ error: 'Payment status must be Approved or Rejected.' });
      return;
    }

    const now = new Date().toISOString();
    order.payment.status = status;
    order.payment.verifiedBy = req.auth?.email || 'Admin';
    order.payment.verifiedAt = now;
    if (typeof notes === 'string') {
      order.payment.notes = notes.trim().slice(0, 300);
    }

    if (status === 'Approved' && order.status === 'Pending') {
      order.status = 'Confirmed';
    }
    order.updatedAt = now;
    saveStore(store);

    broadcastOrderEvent({
      type: 'order_updated',
      orderNumber: order.orderNumber,
      status: order.status,
      paymentStatus: order.payment.status,
      updatedAt: now,
    });

    res.json(order);
  });

  // Admin: Update Order Status
  app.patch('/api/admin/orders/:id/status', requireAdmin, (req: Request, res: Response) => {
    const store = loadStore();
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const { status } = req.body as { status?: OrderStatus };
    if (!status || !ORDER_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }

    const previousStatus = order.status;
    order.status = status;
    order.updatedAt = new Date().toISOString();

    // Restore stock if moving into Cancelled
    if (previousStatus !== 'Cancelled' && status === 'Cancelled') {
      for (const item of order.items) {
        const product = store.products.find((p) => p.id === item.productId);
        const inv = product?.inventory.find((i) => i.size === item.size && i.color === item.color);
        if (inv && product) {
          inv.stockQuantity += item.quantity;
          product.stockQuantity = product.inventory.reduce((s, e) => s + e.stockQuantity, 0);
        }
      }
    }

    saveStore(store);

    broadcastOrderEvent({
      type: 'order_updated',
      orderNumber: order.orderNumber,
      status: order.status,
      paymentStatus: order.payment.status,
      updatedAt: order.updatedAt,
    });

    res.json(order);
  });

  // Admin: Coupons CRUD
  app.post('/api/admin/coupons', requireAdmin, (req: Request, res: Response) => {
    const store = loadStore();
    const { code, discountType, discountValue, minOrderAmount } = req.body as {
      code?: string;
      discountType?: 'percentage' | 'fixed';
      discountValue?: number;
      minOrderAmount?: number;
    };

    const cleanCode = (code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const val = Math.round(Number(discountValue) || 0);
    if (!cleanCode || (discountType !== 'percentage' && discountType !== 'fixed') || val <= 0) {
      res.status(400).json({ error: 'Enter a valid coupon code, discount type, and value.' });
      return;
    }
    if (discountType === 'percentage' && val > 80) {
      res.status(400).json({ error: 'Percentage discount cannot exceed 80%.' });
      return;
    }
    if (store.coupons.some((c) => c.code.toUpperCase() === cleanCode)) {
      res.status(409).json({ error: 'A coupon with this code already exists.' });
      return;
    }

    const coupon = {
      id: `coup-${crypto.randomUUID().slice(0, 8)}`,
      code: cleanCode,
      discountType,
      discountValue: val,
      minOrderAmount: Math.max(0, Math.round(Number(minOrderAmount) || 0)),
      isActive: true,
      usageCount: 0,
      expiresAt: null,
      createdAt: new Date().toISOString(),
    };
    store.coupons.unshift(coupon);
    saveStore(store);
    res.status(201).json(coupon);
  });

  app.patch('/api/admin/coupons/:id', requireAdmin, (req: Request, res: Response) => {
    const store = loadStore();
    const coupon = store.coupons.find((c) => c.id === req.params.id);
    if (!coupon) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }
    coupon.isActive = !coupon.isActive;
    saveStore(store);
    res.json(coupon);
  });

  app.delete('/api/admin/coupons/:id', requireAdmin, (req: Request, res: Response) => {
    const store = loadStore();
    const idx = store.coupons.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }
    store.coupons.splice(idx, 1);
    saveStore(store);
    res.json({ deleted: true });
  });

  // Admin: Update Store Settings (Shipping, Free Delivery Threshold, Banners)
  app.put('/api/admin/settings', requireAdmin, (req: Request, res: Response) => {
    const store = loadStore();
    const body = req.body as Partial<StoreSettings>;
    store.settings = {
      shippingCharge:
        body.shippingCharge !== undefined
          ? Math.max(0, Math.round(Number(body.shippingCharge)))
          : store.settings.shippingCharge,
      freeDeliveryThreshold:
        body.freeDeliveryThreshold !== undefined
          ? Math.max(0, Math.round(Number(body.freeDeliveryThreshold)))
          : store.settings.freeDeliveryThreshold,
      heroTitle: body.heroTitle?.trim() || store.settings.heroTitle,
      heroSubtitle: body.heroSubtitle?.trim() || store.settings.heroSubtitle,
      heroImageUrl: body.heroImageUrl?.trim() || store.settings.heroImageUrl,
      announcementText: body.announcementText?.trim() || store.settings.announcementText,
      showAnnouncement:
        body.showAnnouncement !== undefined ? Boolean(body.showAnnouncement) : store.settings.showAnnouncement,
    };
    saveStore(store);
    res.json(store.settings);
  });

  // Frontend middleware (Vite in dev, dist/ in production)
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve('dist/index.html'));
  if (isProd) {
    const distDir = path.resolve('dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Smart Lady store running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
