import 'dotenv/config';
import crypto from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import { createServer as createViteServer } from 'vite';
import {
  hashPassword,
  signSessionToken,
  verifyAdminEnvPasscode,
  verifyPassword,
  verifySessionToken,
  type TokenPayload,
} from './server/auth.ts';
import { loadStore, saveStore } from './server/store.ts';
import {
  calculateCartTotals,
  canTransitionOrderStatus,
  computeSalesAnalytics,
  formatIDR,
  getStatusLabel,
  validateOrderPayload,
} from './src/utils/commerce.ts';
import type {
  AppNotification,
  Order,
  OrderItem,
  OrderStatus,
  PaymentInvoice,
  PaymentMethod,
  Product,
  ShippingMethod,
} from './src/types/ezzic.ts';

interface AuthenticatedRequest extends express.Request {
  user?: TokenPayload;
}

interface WsClientMeta {
  ws: WebSocket;
  clientId: string;
  userId?: string;
  role?: string;
}

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

async function bootstrap() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '6mb' }));

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  const wsClients = new Set<WsClientMeta>();

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url ?? '/ws', `http://${req.headers.host ?? 'localhost'}`);
    const clientId = url.searchParams.get('clientId') ?? '';
    const token = url.searchParams.get('token') ?? '';
    const user = token ? verifySessionToken(token) : null;

    const meta: WsClientMeta = {
      ws,
      clientId,
      userId: user?.userId,
      role: user?.role,
    };
    wsClients.add(meta);

    ws.send(
      JSON.stringify({
        event: 'ws:connected',
        payload: { clientId, role: meta.role ?? 'guest' },
      })
    );

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw)) as { type?: string; token?: string; clientId?: string };
        if (msg.type === 'auth' && msg.token) {
          const updatedUser = verifySessionToken(msg.token);
          if (updatedUser) {
            meta.userId = updatedUser.userId;
            meta.role = updatedUser.role;
          }
        }
        if (msg.type === 'identify' && msg.clientId) {
          meta.clientId = msg.clientId;
        }
      } catch {
        // Ignore malformed WS payloads
      }
    });

    ws.on('close', () => {
      wsClients.delete(meta);
    });
  });

  function broadcastEvent(
    eventName: string,
    payload: unknown,
    scope: 'all' | 'admin' | string = 'all'
  ) {
    const serialized = JSON.stringify({ event: eventName, payload });
    for (const client of wsClients) {
      if (client.ws.readyState !== WebSocket.OPEN) continue;
      if (scope === 'all') {
        client.ws.send(serialized);
      } else if (scope === 'admin') {
        if (client.role === 'admin') client.ws.send(serialized);
      } else if (
        client.clientId === scope ||
        client.userId === scope ||
        client.role === 'admin'
      ) {
        client.ws.send(serialized);
      }
    }
  }

  function pushNotification(
    store: ReturnType<typeof loadStore>,
    input: Omit<AppNotification, 'id' | 'read' | 'createdAt'>
  ): AppNotification {
    const notification: AppNotification = {
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      read: false,
      createdAt: new Date().toISOString(),
      ...input,
    };
    store.notifications.unshift(notification);
    if (store.notifications.length > 100) {
      store.notifications = store.notifications.slice(0, 100);
    }
    broadcastEvent('notification:new', notification, input.recipientScope);
    return notification;
  }

  function extractBearerUser(req: express.Request): TokenPayload | null {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    return verifySessionToken(authHeader.slice(7).trim());
  }

  function requireAuth(req: AuthenticatedRequest, res: express.Response, next: express.NextFunction) {
    const user = extractBearerUser(req);
    if (!user) {
      res.status(401).json({ error: 'Autentikasi diperlukan. Silakan masuk terlebih dahulu.' });
      return;
    }
    req.user = user;
    next();
  }

  function requireAdmin(req: AuthenticatedRequest, res: express.Response, next: express.NextFunction) {
    const user = extractBearerUser(req);
    if (!user || user.role !== 'admin') {
      res.status(403).json({ error: 'Akses ditolak. Khusus administrator toko EZZIC.' });
      return;
    }
    req.user = user;
    next();
  }

  // =========================================================
  // AUTH ROUTES
  // =========================================================
  app.get('/api/auth/status', (req, res) => {
    const store = loadStore();
    const hasEnvPasscode = Boolean(process.env.ADMIN_PASSCODE?.trim());
    const hasAdminUser = store.users.some((u) => u.role === 'admin');
    const currentUser = extractBearerUser(req);
    res.json({
      adminNeedsSetup: !hasEnvPasscode && !hasAdminUser,
      hasEnvPasscode,
      user: currentUser
        ? {
            id: currentUser.userId,
            name: currentUser.name,
            email: currentUser.email,
            role: currentUser.role,
          }
        : null,
    });
  });

  app.post('/api/auth/claim-admin', (req, res) => {
    const store = loadStore();
    const hasEnvPasscode = Boolean(process.env.ADMIN_PASSCODE?.trim());
    const hasAdminUser = store.users.some((u) => u.role === 'admin');
    if (hasEnvPasscode || hasAdminUser) {
      res.status(409).json({ error: 'Akun admin toko sudah diaktivasi sebelumnya.' });
      return;
    }

    const { name, email, password } = req.body as {
      name?: string;
      email?: string;
      password?: string;
    };
    if (!name || name.trim().length < 2) {
      res.status(400).json({ error: 'Nama admin minimal 2 karakter.' });
      return;
    }
    if (!email || !email.includes('@')) {
      res.status(400).json({ error: 'Email admin tidak valid.' });
      return;
    }
    if (!password || password.length < 8) {
      res.status(400).json({ error: 'Password admin minimal 8 karakter.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const adminUser = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      name: name.trim(),
      email: normalizedEmail,
      role: 'admin' as const,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };
    store.users.push(adminUser);
    saveStore(store);

    const token = signSessionToken({
      userId: adminUser.id,
      email: adminUser.email,
      name: adminUser.name,
      role: 'admin',
    });

    res.status(201).json({
      token,
      user: {
        id: adminUser.id,
        name: adminUser.name,
        email: adminUser.email,
        role: adminUser.role,
      },
    });
  });

  app.post('/api/auth/register', (req, res) => {
    const store = loadStore();
    const { name, email, password } = req.body as {
      name?: string;
      email?: string;
      password?: string;
    };
    if (!name || name.trim().length < 2) {
      res.status(400).json({ error: 'Nama lengkap minimal 2 karakter.' });
      return;
    }
    if (!email || !email.includes('@')) {
      res.status(400).json({ error: 'Format email tidak valid.' });
      return;
    }
    if (!password || password.length < 6) {
      res.status(400).json({ error: 'Password minimal 6 karakter.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (store.users.some((u) => u.email === normalizedEmail)) {
      res.status(409).json({ error: 'Email sudah terdaftar. Silakan masuk.' });
      return;
    }

    const customer = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      name: name.trim(),
      email: normalizedEmail,
      role: 'customer' as const,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };
    store.users.push(customer);
    saveStore(store);

    const token = signSessionToken({
      userId: customer.id,
      email: customer.email,
      name: customer.name,
      role: 'customer',
    });

    res.status(201).json({
      token,
      user: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        role: customer.role,
      },
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const store = loadStore();
    const { email, password } = req.body as { email?: string; password?: string };
    if (!password) {
      res.status(400).json({ error: 'Email dan password wajib diisi.' });
      return;
    }

    // Check env ADMIN_PASSCODE login if email is empty or admin
    if ((!email || email.trim().toLowerCase() === 'admin@ezzic.id') && verifyAdminEnvPasscode(password)) {
      const token = signSessionToken({
        userId: 'env-admin',
        email: 'admin@ezzic.id',
        name: 'Administrator EZZIC',
        role: 'admin',
      });
      res.json({
        token,
        user: {
          id: 'env-admin',
          name: 'Administrator EZZIC',
          email: 'admin@ezzic.id',
          role: 'admin',
        },
      });
      return;
    }

    const normalizedEmail = (email ?? '').trim().toLowerCase();
    const user = store.users.find((u) => u.email === normalizedEmail);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Email atau password salah.' });
      return;
    }

    const token = signSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  });

  // =========================================================
  // STOREFRONT PUBLIC CATALOG & SLIDES
  // =========================================================
  app.get('/api/storefront', (_req, res) => {
    const store = loadStore();
    res.json({
      products: store.products.filter((p) => p.active),
      slides: store.slides,
    });
  });

  app.post('/api/products/:id/rate', (req, res) => {
    const store = loadStore();
    const product = store.products.find((p) => p.id === req.params.id && p.active);
    if (!product) {
      res.status(404).json({ error: 'Produk tidak ditemukan.' });
      return;
    }
    const { stars } = req.body as { stars?: number };
    if (typeof stars !== 'number' || !Number.isFinite(stars) || stars < 1 || stars > 5) {
      res.status(400).json({ error: 'Rating harus antara 1 sampai 5 bintang.' });
      return;
    }
    const currentRating = typeof product.rating === 'number' ? product.rating : 4.9;
    const currentCount = typeof product.reviewCount === 'number' ? product.reviewCount : 20;
    const nextCount = currentCount + 1;
    const nextRating = Math.round(((currentRating * currentCount + stars) / nextCount) * 10) / 10;
    product.rating = Math.min(5, Math.max(1, nextRating));
    product.reviewCount = nextCount;
    saveStore(store);
    broadcastEvent('products:updated', {}, 'all');
    res.json({ product });
  });

  app.get('/api/notifications', (req, res) => {
    const store = loadStore();
    const clientId = typeof req.query.clientId === 'string' ? req.query.clientId : '';
    const user = extractBearerUser(req);
    const filtered = store.notifications.filter((n) => {
      if (n.recipientScope === 'all') return true;
      if (user?.role === 'admin' && n.recipientScope === 'admin') return true;
      if (user && n.recipientScope === user.userId) return true;
      if (clientId && n.recipientScope === clientId) return true;
      return false;
    });
    res.json({ notifications: filtered.slice(0, 30) });
  });

  app.post('/api/notifications/read-all', (req, res) => {
    const store = loadStore();
    const clientId = typeof req.body?.clientId === 'string' ? req.body.clientId : '';
    const user = extractBearerUser(req);
    for (const n of store.notifications) {
      if (
        n.recipientScope === 'all' ||
        (user?.role === 'admin' && n.recipientScope === 'admin') ||
        (user && n.recipientScope === user.userId) ||
        (clientId && n.recipientScope === clientId)
      ) {
        n.read = true;
      }
    }
    saveStore(store);
    res.json({ ok: true });
  });

  // =========================================================
  // ORDERS & AUTOMATED PAYMENT INTEGRATION
  // =========================================================
  app.get('/api/orders/my', (req, res) => {
    const store = loadStore();
    const user = extractBearerUser(req);
    const clientId = typeof req.query.clientId === 'string' ? req.query.clientId : '';
    const orderNumber = typeof req.query.orderNumber === 'string' ? req.query.orderNumber.trim() : '';

    if (orderNumber) {
      const found = store.orders.filter(
        (o) =>
          o.orderNumber.toUpperCase() === orderNumber.toUpperCase() &&
          (user?.role === 'admin' ||
            (user && o.userId === user.userId) ||
            (clientId && o.clientId === clientId))
      );
      res.json({ orders: found });
      return;
    }

    const mine = store.orders.filter(
      (o) => (user && o.userId === user.userId) || (clientId && o.clientId === clientId)
    );
    res.json({ orders: mine });
  });

  app.post('/api/orders', (req, res) => {
    const store = loadStore();
    const user = extractBearerUser(req);
    const body = req.body as {
      clientId?: string;
      customerName: string;
      customerEmail?: string;
      customerPhone: string;
      shippingAddress: string;
      city: string;
      shippingMethod: ShippingMethod;
      paymentMethod: PaymentMethod;
      promoCode?: string;
      items: Array<{ productId: string; quantity: number; size: string; colorName: string }>;
    };

    const validation = validateOrderPayload(body);
    if (!validation.valid) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const resolvedItems: OrderItem[] = [];
    for (const reqItem of body.items) {
      const product = store.products.find((p) => p.id === reqItem.productId && p.active);
      if (!product) {
        res.status(404).json({ error: `Produk tidak ditemukan atau nonaktif.` });
        return;
      }
      if (product.stock < reqItem.quantity) {
        res.status(400).json({
          error: `Stok ${product.name} tersisa ${product.stock} pcs.`,
        });
        return;
      }
      resolvedItems.push({
        productId: product.id,
        name: product.name,
        category: product.category,
        size: reqItem.size || product.sizes[0] || 'L',
        colorName: reqItem.colorName || product.colors[0]?.name || 'Default',
        unitPrice: product.price,
        quantity: reqItem.quantity,
        lineTotal: product.price * reqItem.quantity,
      });
    }

    const totals = calculateCartTotals(
      resolvedItems.map((i) => ({ price: i.unitPrice, quantity: i.quantity })),
      body.shippingMethod,
      body.promoCode
    );

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 15 * 60 * 1000).toISOString();
    const orderSeq = 100 + store.orders.length + 1;
    const orderNumber = `EZZ-${now.getFullYear().toString().slice(-2)}${String(
      now.getMonth() + 1
    ).padStart(2, '0')}${orderSeq}`;
    const invoiceId = `INV-${orderNumber}`;
    const clientId = (body.clientId ?? '').trim() || `guest-${crypto.randomUUID().slice(0, 8)}`;

    const isCod = body.paymentMethod === 'COD';
    const initialStatus: OrderStatus = isCod ? 'processing' : 'pending_payment';

    const invoice: PaymentInvoice = {
      invoiceId,
      method: body.paymentMethod,
      amount: totals.total,
      status: isCod ? 'PENDING' : 'PENDING',
      qrPayload:
        body.paymentMethod === 'QRIS'
          ? `00020101021226580014ID.EZZIC.STORE0118936005030000087914520456915303360540${totals.total}5802ID5911EZZIC STORE6007JAKARTA6215${invoiceId}`
          : undefined,
      vaNumber:
        body.paymentMethod === 'VA_BCA'
          ? `8801${body.customerPhone.replace(/\D/g, '').slice(-10).padStart(10, '0')}`
          : body.paymentMethod === 'VA_MANDIRI'
            ? `8902${body.customerPhone.replace(/\D/g, '').slice(-10).padStart(10, '0')}`
            : undefined,
      ewalletDeeplink:
        body.paymentMethod === 'EWALLET_GOPAY'
          ? `gopay://pay?invoice=${invoiceId}&amount=${totals.total}`
          : undefined,
      expiresAt,
    };

    if (isCod) {
      for (const item of resolvedItems) {
        const product = store.products.find((p) => p.id === item.productId);
        if (product) product.stock = Math.max(0, product.stock - item.quantity);
      }
    }

    const newOrder: Order = {
      id: `ord-${crypto.randomUUID().slice(0, 8)}`,
      orderNumber,
      userId: user?.userId ?? null,
      clientId,
      customerName: body.customerName.trim(),
      customerEmail: (body.customerEmail ?? user?.email ?? '').trim(),
      customerPhone: body.customerPhone.trim(),
      shippingAddress: body.shippingAddress.trim(),
      city: body.city.trim(),
      shippingMethod: body.shippingMethod,
      promoCode: totals.appliedPromo ?? undefined,
      subtotal: totals.subtotal,
      shippingFee: totals.shippingFee,
      discount: totals.discount,
      total: totals.total,
      status: initialStatus,
      paymentMethod: body.paymentMethod,
      invoice,
      items: resolvedItems,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    store.orders.unshift(newOrder);

    pushNotification(store, {
      recipientScope: clientId,
      title: isCod
        ? `Pesanan ${orderNumber} Dikonfirmasi`
        : `Invoice ${invoiceId} Menunggu Pembayaran`,
      message: isCod
        ? `Pesanan COD senilai ${formatIDR(totals.total)} sedang dipersiapkan.`
        : `Selesaikan pembayaran ${formatIDR(totals.total)} sebelum batas waktu untuk verifikasi otomatis.`,
      type: 'order',
      orderId: newOrder.id,
    });

    pushNotification(store, {
      recipientScope: 'admin',
      title: `Pesanan Baru ${orderNumber}`,
      message: `${newOrder.customerName} (${newOrder.city}) memesan ${resolvedItems.length} item senilai ${formatIDR(totals.total)}.`,
      type: 'order',
      orderId: newOrder.id,
    });

    saveStore(store);
    broadcastEvent('orders:updated', { orderId: newOrder.id }, 'admin');
    res.status(201).json({ order: newOrder });
  });

  // Automated Payment Verification / Gateway Callback
  app.post('/api/payments/verify', (req, res) => {
    const store = loadStore();
    const { orderId, invoiceId, amount } = req.body as {
      orderId?: string;
      invoiceId?: string;
      amount?: number;
    };

    const order = store.orders.find(
      (o) => (orderId && o.id === orderId) || (invoiceId && o.invoice.invoiceId === invoiceId)
    );
    if (!order) {
      res.status(404).json({ error: 'Invoice pembayaran tidak ditemukan.' });
      return;
    }

    if (order.invoice.status === 'SETTLED') {
      res.json({ order, alreadySettled: true });
      return;
    }

    if (typeof amount === 'number' && Math.round(amount) !== Math.round(order.total)) {
      res.status(400).json({ error: 'Nominal pembayaran tidak sesuai dengan tagihan invoice.' });
      return;
    }

    if (!canTransitionOrderStatus(order.status, 'paid')) {
      res.status(400).json({ error: `Status pesanan saat ini (${order.status}) tidak dapat dibayar.` });
      return;
    }

    // Deduct stock atomically
    for (const item of order.items) {
      const product = store.products.find((p) => p.id === item.productId);
      if (product) {
        if (product.stock < item.quantity) {
          res.status(409).json({ error: `Stok ${product.name} tidak mencukupi.` });
          return;
        }
        product.stock = Math.max(0, product.stock - item.quantity);
        if (product.stock <= 5) {
          pushNotification(store, {
            recipientScope: 'admin',
            title: `Stok Menipis: ${product.name}`,
            message: `Sisa stok tinggal ${product.stock} pcs setelah pesanan ${order.orderNumber}.`,
            type: 'stock',
          });
        }
      }
    }

    const settledAt = new Date().toISOString();
    order.status = 'paid';
    order.updatedAt = settledAt;
    order.invoice.status = 'SETTLED';
    order.invoice.settledAt = settledAt;
    order.invoice.gatewayRef = `AUTO-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    pushNotification(store, {
      recipientScope: order.clientId,
      title: `Pembayaran ${order.orderNumber} Berhasil`,
      message: `Pembayaran ${formatIDR(order.total)} via ${order.paymentMethod} telah terverifikasi otomatis (Ref: ${order.invoice.gatewayRef}).`,
      type: 'payment',
      orderId: order.id,
    });

    pushNotification(store, {
      recipientScope: 'admin',
      title: `Pembayaran Otomatis Masuk`,
      message: `Order ${order.orderNumber} (${formatIDR(order.total)}) terverifikasi lunas otomatis.`,
      type: 'payment',
      orderId: order.id,
    });

    saveStore(store);
    broadcastEvent('payment:confirmed', { order }, order.clientId);
    broadcastEvent('orders:updated', { orderId: order.id }, 'admin');
    broadcastEvent('products:updated', {}, 'all');

    res.json({ order });
  });

  // =========================================================
  // ADMIN MANAGEMENT DASHBOARD ROUTES
  // =========================================================
  app.get('/api/admin/overview', requireAdmin, (req, res) => {
    const store = loadStore();
    const days = req.query.days === '14' ? 14 : 7;
    const analytics = computeSalesAnalytics(store.orders, store.products, new Date(), days);
    res.json({
      analytics,
      orders: store.orders,
      products: store.products,
      slides: store.slides,
    });
  });

  app.patch('/api/admin/orders/:id/status', requireAdmin, (req, res) => {
    const store = loadStore();
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
      return;
    }

    const { status, trackingNumber } = req.body as {
      status?: OrderStatus;
      trackingNumber?: string;
    };
    if (!status || !canTransitionOrderStatus(order.status, status)) {
      res.status(400).json({
        error: `Perubahan status dari "${getStatusLabel(order.status)}" ke "${status ?? '-'}" tidak valid.`,
      });
      return;
    }

    order.status = status;
    order.updatedAt = new Date().toISOString();
    if (trackingNumber && trackingNumber.trim()) {
      order.trackingNumber = trackingNumber.trim();
    } else if (status === 'shipped' && !order.trackingNumber) {
      order.trackingNumber = `JNE-EZZ-${Math.floor(10000 + Math.random() * 89999)}`;
    }

    pushNotification(store, {
      recipientScope: order.clientId,
      title: `Pesanan ${order.orderNumber}: ${getStatusLabel(status)}`,
      message:
        status === 'shipped' && order.trackingNumber
          ? `Paket Anda sedang dikirim dengan nomor resi ${order.trackingNumber}.`
          : `Status pesanan Anda telah diperbarui menjadi ${getStatusLabel(status)}.`,
      type: 'shipping',
      orderId: order.id,
    });

    saveStore(store);
    broadcastEvent('order:status_updated', { order }, order.clientId);
    broadcastEvent('orders:updated', { orderId: order.id }, 'admin');

    res.json({ order });
  });

  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const store = loadStore();
    const body = req.body as Partial<Product>;
    if (!body.name || body.name.trim().length < 2) {
      res.status(400).json({ error: 'Nama produk wajib diisi.' });
      return;
    }
    if (typeof body.price !== 'number' || body.price < 1000) {
      res.status(400).json({ error: 'Harga jual tidak valid.' });
      return;
    }

    const isAllowedProductImg = (src?: string) =>
      typeof src === 'string' &&
      (src.startsWith('/src/assets/') ||
        src.startsWith('data:image/') ||
        src.startsWith('https://'));

    const product: Product = {
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      sku: body.sku?.trim() || `EZZ-${Math.floor(100 + Math.random() * 899)}`,
      name: body.name.trim(),
      category: body.category || 'Fasion',
      price: Math.round(body.price),
      costPrice: Math.round(body.costPrice ?? body.price * 0.5),
      stock: Math.max(0, Math.round(body.stock ?? 10)),
      description: body.description?.trim() || 'Koleksi EZZIC Style modern.',
      image: isAllowedProductImg(body.image)
        ? body.image!
        : '/src/assets/images/product_fasion_koko_1795907585037.jpg',
      sizes: Array.isArray(body.sizes) && body.sizes.length > 0 ? body.sizes : ['M', 'L', 'XL'],
      colors:
        Array.isArray(body.colors) && body.colors.length > 0
          ? body.colors
          : [{ name: 'Hitam', hex: '#181818', filter: 'none' }],
      active: body.active ?? true,
      rating:
        typeof body.rating === 'number' && body.rating >= 1 && body.rating <= 5
          ? Math.round(body.rating * 10) / 10
          : 5.0,
      reviewCount:
        typeof body.reviewCount === 'number' && body.reviewCount >= 0
          ? Math.round(body.reviewCount)
          : 1,
      createdAt: new Date().toISOString(),
    };

    store.products.unshift(product);
    saveStore(store);
    broadcastEvent('products:updated', {}, 'all');
    res.status(201).json({ product });
  });

  app.patch('/api/admin/products/:id', requireAdmin, (req, res) => {
    const store = loadStore();
    const product = store.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Produk tidak ditemukan.' });
      return;
    }

    const body = req.body as Partial<Product>;
    if (typeof body.name === 'string' && body.name.trim().length >= 2) {
      product.name = body.name.trim();
    }
    if (body.category) product.category = body.category;
    if (typeof body.price === 'number' && body.price >= 1000) {
      product.price = Math.round(body.price);
    }
    if (typeof body.costPrice === 'number' && body.costPrice >= 0) {
      product.costPrice = Math.round(body.costPrice);
    }
    if (typeof body.stock === 'number' && body.stock >= 0) {
      product.stock = Math.round(body.stock);
    }
    if (typeof body.description === 'string') {
      product.description = body.description.trim();
    }
    if (typeof body.active === 'boolean') {
      product.active = body.active;
    }
    if (typeof body.rating === 'number' && body.rating >= 1 && body.rating <= 5) {
      product.rating = Math.round(body.rating * 10) / 10;
    }
    if (
      typeof body.image === 'string' &&
      (body.image.startsWith('/src/assets/') ||
        body.image.startsWith('data:image/') ||
        body.image.startsWith('https://'))
    ) {
      product.image = body.image;
    }

    saveStore(store);
    broadcastEvent('products:updated', {}, 'all');
    res.json({ product });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
    const store = loadStore();
    const idx = store.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Produk tidak ditemukan.' });
      return;
    }
    store.products.splice(idx, 1);
    saveStore(store);
    broadcastEvent('products:updated', {}, 'all');
    res.json({ ok: true });
  });

  app.patch('/api/admin/slides/:id', requireAdmin, (req, res) => {
    const store = loadStore();
    const slide = store.slides.find((s) => s.id === req.params.id);
    if (!slide) {
      res.status(404).json({ error: 'Slide banner tidak ditemukan.' });
      return;
    }
    const { desktopImage, mobileImage, title } = req.body as {
      desktopImage?: string;
      mobileImage?: string;
      title?: string;
    };
    const isAllowedImg = (src: string) =>
      src.startsWith('/src/assets/') || src.startsWith('data:image/');

    if (typeof desktopImage === 'string' && isAllowedImg(desktopImage)) {
      slide.desktopImage = desktopImage;
    }
    if (typeof mobileImage === 'string' && isAllowedImg(mobileImage)) {
      slide.mobileImage = mobileImage;
    }
    if (typeof title === 'string' && title.trim()) {
      slide.title = title.trim();
    }

    saveStore(store);
    broadcastEvent('slides:updated', { slides: store.slides }, 'all');
    res.json({ slide });
  });

  // Protected user profile route
  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.user });
  });

  // =========================================================
  // VITE / STATIC SERVING
  // =========================================================
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`EZZIC server running on http://0.0.0.0:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
