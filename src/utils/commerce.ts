import type {
  CartItem,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  SalesAnalytics,
  ShippingMethod,
} from '../types/ezzic.ts';

export const FREE_SHIPPING_THRESHOLD = 500_000;

const SHIPPING_RATES: Record<ShippingMethod, number> = {
  reguler: 18_000,
  ekspres: 32_000,
  instant: 45_000,
};

export interface CartTotals {
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
  freeShippingRemaining: number;
  appliedPromo: string | null;
}

export function formatIDR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rp ${safe.toLocaleString('id-ID')}`;
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const digits = (phone ?? '').replace(/\D/g, '');
  let normalized = digits;
  if (normalized.startsWith('0')) {
    normalized = `62${normalized.slice(1)}`;
  } else if (normalized && !normalized.startsWith('62')) {
    normalized = `62${normalized}`;
  }
  const encodedText = encodeURIComponent((message ?? '').trim());
  return encodedText ? `https://wa.me/${normalized}?text=${encodedText}` : `https://wa.me/${normalized}`;
}

export function normalizeRating(rating?: number): number {
  if (typeof rating !== 'number' || !Number.isFinite(rating)) return 4.9;
  const clamped = Math.min(5, Math.max(1, rating));
  return Math.round(clamped * 10) / 10;
}

export function calculateCartTotals(
  items: Pick<CartItem, 'price' | 'quantity'>[],
  shippingMethod: ShippingMethod = 'reguler',
  promoCode?: string
): CartTotals {
  const subtotal = items.reduce(
    (sum, item) => sum + Math.max(0, item.price) * Math.max(0, Math.floor(item.quantity)),
    0
  );

  const normalizedPromo = (promoCode ?? '').trim().toUpperCase();
  let discount = 0;
  let appliedPromo: string | null = null;

  if (subtotal > 0) {
    if (normalizedPromo === 'EZZIC10') {
      discount = Math.round(subtotal * 0.1);
      appliedPromo = 'EZZIC10';
    } else if (normalizedPromo === 'BERKAH25' && subtotal >= 200_000) {
      discount = 25_000;
      appliedPromo = 'BERKAH25';
    }
  }

  const baseShipping = subtotal === 0 ? 0 : SHIPPING_RATES[shippingMethod] ?? SHIPPING_RATES.reguler;
  const qualifiesFreeShipping =
    subtotal >= FREE_SHIPPING_THRESHOLD && shippingMethod === 'reguler';
  const shippingFee = qualifiesFreeShipping ? 0 : baseShipping;

  const total = Math.max(0, subtotal - discount + shippingFee);
  const freeShippingRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  return {
    subtotal,
    shippingFee,
    discount,
    total,
    freeShippingRemaining,
    appliedPromo,
  };
}

export interface OrderValidationInput {
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  shippingAddress: string;
  city: string;
  paymentMethod: string;
  shippingMethod: string;
  items: Array<{ productId: string; quantity: number; size: string; colorName: string }>;
}

const VALID_PAYMENT_METHODS: PaymentMethod[] = [
  'QRIS',
  'VA_BCA',
  'VA_MANDIRI',
  'EWALLET_GOPAY',
  'COD',
];

const VALID_SHIPPING_METHODS: ShippingMethod[] = ['reguler', 'ekspres', 'instant'];

export function validateOrderPayload(
  input: OrderValidationInput
): { valid: true } | { valid: false; error: string } {
  if (!input.customerName || input.customerName.trim().length < 2) {
    return { valid: false, error: 'Nama lengkap minimal 2 karakter.' };
  }
  const phoneDigits = (input.customerPhone ?? '').replace(/\D/g, '');
  if (phoneDigits.length < 9 || phoneDigits.length > 15) {
    return { valid: false, error: 'Nomor WhatsApp/HP harus 9–15 digit.' };
  }
  if (!input.shippingAddress || input.shippingAddress.trim().length < 8) {
    return { valid: false, error: 'Alamat pengiriman lengkap wajib diisi.' };
  }
  if (!input.city || input.city.trim().length < 2) {
    return { valid: false, error: 'Kota/Kabupaten wajib diisi.' };
  }
  if (!VALID_PAYMENT_METHODS.includes(input.paymentMethod as PaymentMethod)) {
    return { valid: false, error: 'Metode pembayaran tidak valid.' };
  }
  if (!VALID_SHIPPING_METHODS.includes(input.shippingMethod as ShippingMethod)) {
    return { valid: false, error: 'Metode pengiriman tidak valid.' };
  }
  if (!Array.isArray(input.items) || input.items.length === 0) {
    return { valid: false, error: 'Keranjang belanja masih kosong.' };
  }
  for (const item of input.items) {
    if (!item.productId || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99) {
      return { valid: false, error: 'Jumlah produk tidak valid (1–99).' };
    }
  }
  return { valid: true };
}

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: ['paid', 'cancelled'],
  paid: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['completed'],
  completed: [],
  cancelled: [],
};

export function canTransitionOrderStatus(current: OrderStatus, next: OrderStatus): boolean {
  if (current === next) return false;
  return ALLOWED_TRANSITIONS[current]?.includes(next) ?? false;
}

export function getStatusLabel(status: OrderStatus): string {
  switch (status) {
    case 'pending_payment':
      return 'Menunggu Bayar';
    case 'paid':
      return 'Dibayar Otomatis';
    case 'processing':
      return 'Diproses';
    case 'shipped':
      return 'Dikirim';
    case 'completed':
      return 'Selesai';
    case 'cancelled':
      return 'Dibatalkan';
  }
}

export function getPaymentMethodLabel(method: PaymentMethod): string {
  switch (method) {
    case 'QRIS':
      return 'QRIS Otomatis';
    case 'VA_BCA':
      return 'BCA Virtual Account';
    case 'VA_MANDIRI':
      return 'Mandiri Virtual Account';
    case 'EWALLET_GOPAY':
      return 'GoPay / E-Wallet';
    case 'COD':
      return 'Bayar di Tempat (COD)';
  }
}

const REVENUE_ELIGIBLE_STATUSES = new Set<OrderStatus>([
  'paid',
  'processing',
  'shipped',
  'completed',
]);

export function computeSalesAnalytics(
  orders: Order[],
  products: Product[],
  referenceDate: Date = new Date(),
  daysWindow: 7 | 14 = 7
): SalesAnalytics {
  const productCostMap = new Map<string, number>();
  for (const product of products) {
    productCostMap.set(product.id, product.costPrice);
  }

  const activeOrders = orders.filter((o) => o.status !== 'cancelled');
  const paidOrders = orders.filter((o) => REVENUE_ELIGIBLE_STATUSES.has(o.status));
  const pendingPaymentCount = orders.filter((o) => o.status === 'pending_payment').length;

  const totalRevenue = paidOrders.reduce((sum, o) => sum + o.total, 0);

  let totalCost = 0;
  let totalUnitsSold = 0;
  const categoryStats = new Map<string, { revenue: number; units: number }>();
  const productStats = new Map<
    string,
    { productId: string; name: string; category: string; units: number; revenue: number }
  >();
  const paymentStats = new Map<PaymentMethod, { count: number; revenue: number }>();

  for (const order of paidOrders) {
    const pStat = paymentStats.get(order.paymentMethod) ?? { count: 0, revenue: 0 };
    pStat.count += 1;
    pStat.revenue += order.total;
    paymentStats.set(order.paymentMethod, pStat);

    for (const item of order.items) {
      totalUnitsSold += item.quantity;
      const unitCost = productCostMap.get(item.productId) ?? Math.round(item.unitPrice * 0.55);
      totalCost += unitCost * item.quantity;

      const catEntry = categoryStats.get(item.category) ?? { revenue: 0, units: 0 };
      catEntry.revenue += item.lineTotal;
      catEntry.units += item.quantity;
      categoryStats.set(item.category, catEntry);

      const prodEntry = productStats.get(item.productId) ?? {
        productId: item.productId,
        name: item.name,
        category: item.category,
        units: 0,
        revenue: 0,
      };
      prodEntry.units += item.quantity;
      prodEntry.revenue += item.lineTotal;
      productStats.set(item.productId, prodEntry);
    }
  }

  const paidRevenueSubtotal = paidOrders.reduce((sum, o) => sum + o.subtotal - o.discount, 0);
  const estimatedProfit = Math.max(0, paidRevenueSubtotal - totalCost);
  const averageOrderValue = paidOrders.length > 0 ? Math.round(totalRevenue / paidOrders.length) : 0;
  const conversionRate =
    activeOrders.length > 0 ? Math.round((paidOrders.length / activeOrders.length) * 100) : 0;

  // Daily series for the past N days
  const dailyMap = new Map<string, { revenue: number; orders: number }>();
  const orderedDates: string[] = [];
  for (let i = daysWindow - 1; i >= 0; i--) {
    const d = new Date(referenceDate);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    orderedDates.push(key);
    dailyMap.set(key, { revenue: 0, orders: 0 });
  }

  for (const order of paidOrders) {
    const dateKey = order.createdAt.slice(0, 10);
    const bucket = dailyMap.get(dateKey);
    if (bucket) {
      bucket.revenue += order.total;
      bucket.orders += 1;
    }
  }

  const dailySeries = orderedDates.map((date) => {
    const [, month, day] = date.split('-');
    const bucket = dailyMap.get(date)!;
    return {
      date,
      label: `${day}/${month}`,
      revenue: bucket.revenue,
      orders: bucket.orders,
    };
  });

  const totalCategoryRevenue = Array.from(categoryStats.values()).reduce(
    (s, c) => s + c.revenue,
    0
  );
  const categoryBreakdown = Array.from(categoryStats.entries())
    .map(([category, stats]) => ({
      category,
      revenue: stats.revenue,
      units: stats.units,
      sharePercent:
        totalCategoryRevenue > 0 ? Math.round((stats.revenue / totalCategoryRevenue) * 100) : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);

  const paymentBreakdown = Array.from(paymentStats.entries())
    .map(([method, stats]) => ({
      method,
      count: stats.count,
      revenue: stats.revenue,
    }))
    .sort((a, b) => b.revenue - a.revenue);

  const topProducts = Array.from(productStats.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  const lowStockProducts = products
    .filter((p) => p.active && p.stock <= 5)
    .sort((a, b) => a.stock - b.stock);

  return {
    totalRevenue,
    estimatedProfit,
    totalOrders: orders.length,
    paidOrdersCount: paidOrders.length,
    pendingPaymentCount,
    averageOrderValue,
    conversionRate,
    totalUnitsSold,
    dailySeries,
    categoryBreakdown,
    paymentBreakdown,
    topProducts,
    lowStockProducts,
  };
}
