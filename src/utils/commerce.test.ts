import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsAppUrl,
  calculateCartTotals,
  canTransitionOrderStatus,
  computeSalesAnalytics,
  formatIDR,
  normalizeRating,
  validateOrderPayload,
} from './commerce';
import type { Order, Product } from '../types/ezzic';

test('formatIDR formats Indonesian Rupiah cleanly', () => {
  assert.equal(formatIDR(385000), 'Rp 385.000');
  assert.equal(formatIDR(0), 'Rp 0');
});

test('buildWhatsAppUrl normalizes Indonesian local numbers and encodes text', () => {
  assert.equal(
    buildWhatsAppUrl('0895341225238', 'Halo EZZIC'),
    'https://wa.me/62895341225238?text=Halo%20EZZIC'
  );
  assert.equal(buildWhatsAppUrl('62895341225238', ''), 'https://wa.me/62895341225238');
});

test('normalizeRating defaults and clamps between 1 and 5', () => {
  assert.equal(normalizeRating(undefined), 4.9);
  assert.equal(normalizeRating(7), 5);
  assert.equal(normalizeRating(0), 1);
  assert.equal(normalizeRating(4.76), 4.8);
});

test('calculateCartTotals applies promo codes and free shipping threshold', () => {
  const belowThreshold = calculateCartTotals([{ price: 250_000, quantity: 1 }], 'reguler', 'EZZIC10');
  assert.equal(belowThreshold.subtotal, 250_000);
  assert.equal(belowThreshold.discount, 25_000);
  assert.equal(belowThreshold.shippingFee, 18_000);
  assert.equal(belowThreshold.total, 243_000);
  assert.equal(belowThreshold.appliedPromo, 'EZZIC10');

  const freeShipping = calculateCartTotals([{ price: 300_000, quantity: 2 }], 'reguler', 'BERKAH25');
  assert.equal(freeShipping.subtotal, 600_000);
  assert.equal(freeShipping.discount, 25_000);
  assert.equal(freeShipping.shippingFee, 0);
  assert.equal(freeShipping.total, 575_000);
});

test('validateOrderPayload rejects invalid customer or empty cart inputs', () => {
  const badPhone = validateOrderPayload({
    customerName: 'Rafi Ahmad',
    customerPhone: '123',
    shippingAddress: 'Jl. Kemang Raya No. 12',
    city: 'Jakarta Selatan',
    paymentMethod: 'QRIS',
    shippingMethod: 'reguler',
    items: [{ productId: 'p1', quantity: 1, size: 'L', colorName: 'Hitam' }],
  });
  assert.equal(badPhone.valid, false);

  const valid = validateOrderPayload({
    customerName: 'Rafi Ahmad',
    customerPhone: '081234567890',
    shippingAddress: 'Jl. Kemang Raya No. 12, Jakarta',
    city: 'Jakarta Selatan',
    paymentMethod: 'QRIS',
    shippingMethod: 'reguler',
    items: [{ productId: 'p1', quantity: 2, size: 'L', colorName: 'Hitam' }],
  });
  assert.equal(valid.valid, true);
});

test('canTransitionOrderStatus enforces valid lifecycle transitions', () => {
  assert.equal(canTransitionOrderStatus('pending_payment', 'paid'), true);
  assert.equal(canTransitionOrderStatus('pending_payment', 'shipped'), false);
  assert.equal(canTransitionOrderStatus('paid', 'processing'), true);
  assert.equal(canTransitionOrderStatus('completed', 'cancelled'), false);
});

test('computeSalesAnalytics excludes cancelled orders and computes revenue, profit, and low stock', () => {
  const refDate = new Date('2026-11-28T12:00:00.000Z');
  const products: Product[] = [
    {
      id: 'p1',
      sku: 'EZ-01',
      name: 'Koko Modern',
      category: 'Fasion',
      price: 300_000,
      costPrice: 150_000,
      stock: 3,
      description: 'Test',
      image: '/img1.jpg',
      sizes: ['M', 'L'],
      colors: [{ name: 'Charcoal', hex: '#333', filter: 'none' }],
      active: true,
      createdAt: '2026-11-20T00:00:00.000Z',
    },
  ];

  const orders: Order[] = [
    {
      id: 'o1',
      orderNumber: 'EZZ-1001',
      userId: null,
      clientId: 'c1',
      customerName: 'A',
      customerEmail: 'a@test.com',
      customerPhone: '08123456789',
      shippingAddress: 'Jakarta',
      city: 'Jakarta',
      shippingMethod: 'reguler',
      subtotal: 600_000,
      shippingFee: 0,
      discount: 0,
      total: 600_000,
      status: 'paid',
      paymentMethod: 'QRIS',
      invoice: {
        invoiceId: 'INV-1',
        method: 'QRIS',
        amount: 600_000,
        status: 'SETTLED',
        expiresAt: '2026-11-29T00:00:00.000Z',
      },
      items: [
        {
          productId: 'p1',
          name: 'Koko Modern',
          category: 'Fasion',
          size: 'L',
          colorName: 'Charcoal',
          unitPrice: 300_000,
          quantity: 2,
          lineTotal: 600_000,
        },
      ],
      createdAt: '2026-11-28T08:00:00.000Z',
      updatedAt: '2026-11-28T08:00:00.000Z',
    },
    {
      id: 'o2',
      orderNumber: 'EZZ-1002',
      userId: null,
      clientId: 'c2',
      customerName: 'B',
      customerEmail: 'b@test.com',
      customerPhone: '08123456788',
      shippingAddress: 'Bandung',
      city: 'Bandung',
      shippingMethod: 'reguler',
      subtotal: 300_000,
      shippingFee: 18_000,
      discount: 0,
      total: 318_000,
      status: 'cancelled',
      paymentMethod: 'COD',
      invoice: {
        invoiceId: 'INV-2',
        method: 'COD',
        amount: 318_000,
        status: 'EXPIRED',
        expiresAt: '2026-11-28T00:00:00.000Z',
      },
      items: [
        {
          productId: 'p1',
          name: 'Koko Modern',
          category: 'Fasion',
          size: 'M',
          colorName: 'Charcoal',
          unitPrice: 300_000,
          quantity: 1,
          lineTotal: 300_000,
        },
      ],
      createdAt: '2026-11-28T07:00:00.000Z',
      updatedAt: '2026-11-28T07:00:00.000Z',
    },
  ];

  const analytics = computeSalesAnalytics(orders, products, refDate, 7);
  assert.equal(analytics.totalRevenue, 600_000);
  assert.equal(analytics.estimatedProfit, 300_000);
  assert.equal(analytics.paidOrdersCount, 1);
  assert.equal(analytics.totalUnitsSold, 2);
  assert.equal(analytics.lowStockProducts.length, 1);
  assert.equal(analytics.dailySeries.length, 7);
  assert.equal(analytics.dailySeries[6].revenue, 600_000);
});
