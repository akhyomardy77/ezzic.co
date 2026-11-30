import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  CreditCard,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import type {
  AuthUser,
  CartItem,
  Order,
  PaymentMethod,
  ShippingMethod,
} from '../types/ezzic';
import {
  calculateCartTotals,
  formatIDR,
  getPaymentMethodLabel,
  getStatusLabel,
} from '../utils/commerce';

interface CartCheckoutDrawerProps {
  open: boolean;
  items: CartItem[];
  user: AuthUser | null;
  clientId: string;
  activeInvoiceOrder: Order | null;
  onClose: () => void;
  onUpdateQty: (index: number, delta: number) => void;
  onRemoveItem: (index: number) => void;
  onOrderCreated: (order: Order) => void;
  onPaymentVerified: (order: Order) => void;
  onClearInvoiceOrder: () => void;
}

const PAYMENT_OPTIONS: Array<{
  id: PaymentMethod;
  title: string;
  desc: string;
}> = [
  { id: 'QRIS', title: 'QRIS Otomatis', desc: 'GoPay, OVO, DANA, ShopeePay & Mobile Banking' },
  { id: 'VA_BCA', title: 'BCA Virtual Account', desc: 'Verifikasi otomatis real-time' },
  { id: 'VA_MANDIRI', title: 'Mandiri Virtual Account', desc: 'Verifikasi otomatis real-time' },
  { id: 'EWALLET_GOPAY', title: 'GoPay / E-Wallet Instan', desc: 'Konfirmasi langsung via aplikasi' },
  { id: 'COD', title: 'Bayar di Tempat (COD)', desc: 'Bayar tunai saat kurir tiba' },
];

function buildQrGrid(seed: string): boolean[][] {
  const size = 15;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const edge = r === 0 || r === 4 || c === 0 || c === 4 || (r === 2 && c === 2);
        grid[r0 + r][c0 + c] = edge;
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 5);
  drawFinder(size - 5, 0);

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inFinder =
        (r < 6 && c < 6) || (r < 6 && c >= size - 6) || (r >= size - 6 && c < 6);
      if (inFinder) continue;
      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = (hash & 1) === 1;
    }
  }
  return grid;
}

export const CartCheckoutDrawer: React.FC<CartCheckoutDrawerProps> = ({
  open,
  items,
  user,
  clientId,
  activeInvoiceOrder,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onOrderCreated,
  onPaymentVerified,
  onClearInvoiceOrder,
}) => {
  const [step, setStep] = useState<'cart' | 'checkout'>('cart');
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>('reguler');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('QRIS');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [customerName, setCustomerName] = useState(user?.name ?? '');
  const [customerEmail, setCustomerEmail] = useState(user?.email ?? '');
  const [customerPhone, setCustomerPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [city, setCity] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const totals = useMemo(
    () => calculateCartTotals(items, shippingMethod, appliedPromo),
    [items, shippingMethod, appliedPromo]
  );

  const qrGrid = useMemo(
    () => buildQrGrid(activeInvoiceOrder?.invoice.qrPayload ?? activeInvoiceOrder?.orderNumber ?? 'EZZIC'),
    [activeInvoiceOrder]
  );

  if (!open) return null;

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId,
          customerName: customerName || user?.name || '',
          customerEmail: customerEmail || user?.email || '',
          customerPhone,
          shippingAddress,
          city,
          shippingMethod,
          paymentMethod,
          promoCode: appliedPromo || undefined,
          items: items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            size: i.size,
            colorName: i.colorName,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Gagal membuat pesanan.');
        return;
      }
      onOrderCreated(data.order as Order);
      setStep('cart');
    } catch {
      setError('Gagal terhubung ke server pembayaran.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyPayment = async (order: Order) => {
    setError(null);
    setVerifying(true);
    try {
      const res = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          invoiceId: order.invoice.invoiceId,
          amount: order.total,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Verifikasi pembayaran gagal.');
        return;
      }
      onPaymentVerified(data.order as Order);
    } catch {
      setError('Gagal menghubungi gateway verifikasi.');
    } finally {
      setVerifying(false);
    }
  };

  const copyValue = (val: string) => {
    navigator.clipboard?.writeText(val).catch(() => undefined);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Keranjang dan Pembayaran Otomatis"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex justify-end"
    >
      <div className="w-full max-w-lg bg-[#141414] border-l border-white/15 h-full flex flex-col shadow-2xl">
        {/* Drawer Header */}
        <div className="p-5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {step === 'checkout' && !activeInvoiceOrder && (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep('cart');
                }}
                aria-label="Kembali ke keranjang"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center text-neutral-300 hover:text-white cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <ShoppingBag className="w-4 h-4 text-[#f7f1e1]" />
            <h2 className="text-base font-bold text-white">
              {activeInvoiceOrder
                ? 'Invoice Pembayaran Otomatis'
                : step === 'checkout'
                  ? 'Pengiriman & Pembayaran'
                  : 'Keranjang Belanja'}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              onClearInvoiceOrder();
              onClose();
            }}
            aria-label="Tutup keranjang"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-neutral-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* BODY: ACTIVE INVOICE VIEW */}
        {activeInvoiceOrder ? (
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            <div className="p-4 border border-white/15 bg-[#191919] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-neutral-400">No. Pesanan</span>
                <span className="font-mono font-bold text-white">
                  {activeInvoiceOrder.orderNumber}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-neutral-400">Metode</span>
                <span className="font-semibold text-[#f7f1e1]">
                  {getPaymentMethodLabel(activeInvoiceOrder.paymentMethod)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-neutral-400">Status</span>
                <span
                  className={`font-bold ${
                    activeInvoiceOrder.status === 'paid' ||
                    activeInvoiceOrder.status === 'processing'
                      ? 'text-emerald-400'
                      : 'text-amber-300'
                  }`}
                >
                  {getStatusLabel(activeInvoiceOrder.status)}
                </span>
              </div>
              <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                <span className="text-xs text-neutral-300">Total Tagihan</span>
                <span className="text-lg font-bold text-[#f7f1e1] tabular-nums">
                  {formatIDR(activeInvoiceOrder.total)}
                </span>
              </div>
            </div>

            {activeInvoiceOrder.invoice.status === 'SETTLED' ||
            activeInvoiceOrder.status === 'paid' ||
            activeInvoiceOrder.status === 'processing' ? (
              <div className="p-5 border border-emerald-500/30 bg-emerald-500/10 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                <h3 className="text-base font-bold text-white">
                  {activeInvoiceOrder.paymentMethod === 'COD'
                    ? 'Pesanan COD Diterima'
                    : 'Pembayaran Terverifikasi Otomatis'}
                </h3>
                <p className="text-xs text-neutral-300 leading-relaxed">
                  {activeInvoiceOrder.invoice.gatewayRef
                    ? `Referensi Gateway: ${activeInvoiceOrder.invoice.gatewayRef}. `
                    : ''}
                  Pesanan Anda telah masuk antrean pengemasan dan notifikasi real-time telah dikirim.
                </p>
              </div>
            ) : (
              <div className="p-5 border border-white/15 bg-[#191919] space-y-4">
                {activeInvoiceOrder.paymentMethod === 'QRIS' && (
                  <div className="text-center space-y-3">
                    <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#f7f1e1]">
                      <QrCode className="w-4 h-4" />
                      <span>Pindai QRIS untuk Pembayaran Instan</span>
                    </div>
                    <div className="inline-block bg-white p-3 rounded-lg">
                      <svg width="165" height="165" viewBox="0 0 15 15" aria-label="Kode QRIS">
                        {qrGrid.map((row, r) =>
                          row.map((filled, c) =>
                            filled ? (
                              <rect
                                key={`${r}-${c}`}
                                x={c}
                                y={r}
                                width={1}
                                height={1}
                                fill="#111111"
                              />
                            ) : null
                          )
                        )}
                      </svg>
                    </div>
                    <p className="text-[11px] text-neutral-400">
                      Mendukung semua aplikasi QRIS Indonesia · Verifikasi otomatis dalam hitungan detik
                    </p>
                  </div>
                )}

                {activeInvoiceOrder.invoice.vaNumber && (
                  <div className="space-y-2">
                    <p className="text-xs text-neutral-400">Nomor Virtual Account</p>
                    <div className="flex items-center justify-between bg-[#141414] border border-white/15 px-3.5 py-2.5">
                      <span className="font-mono text-base font-bold text-white tracking-wider tabular-nums">
                        {activeInvoiceOrder.invoice.vaNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyValue(activeInvoiceOrder.invoice.vaNumber ?? '')}
                        className="text-xs font-semibold text-[#f7f1e1] flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>{copied ? 'Disalin' : 'Salin'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {activeInvoiceOrder.paymentMethod === 'EWALLET_GOPAY' && (
                  <div className="space-y-2 text-center">
                    <Wallet className="w-8 h-8 text-[#f7f1e1] mx-auto" />
                    <p className="text-xs text-neutral-300">
                      Tagihan E-Wallet <span className="font-mono">{activeInvoiceOrder.invoice.invoiceId}</span> siap dibayar otomatis.
                    </p>
                  </div>
                )}

                {error && (
                  <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 p-3">
                    {error}
                  </p>
                )}

                <button
                  type="button"
                  disabled={verifying}
                  onClick={() => handleVerifyPayment(activeInvoiceOrder)}
                  className="w-full h-11 bg-white hover:bg-[#f7f1e1] disabled:opacity-60 text-[#111111] text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {verifying
                      ? 'Memverifikasi dengan Gateway...'
                      : 'Konfirmasi Pembayaran Otomatis Sekarang'}
                  </span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                onClearInvoiceOrder();
                onClose();
              }}
              className="w-full h-11 border border-white/20 hover:border-white/40 text-xs font-semibold text-white cursor-pointer"
            >
              Selesai &amp; Kembali Belanja
            </button>
          </div>
        ) : items.length === 0 ? (
          /* EMPTY CART STATE */
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <ShoppingBag className="w-10 h-10 text-neutral-600 mb-3" />
            <p className="text-sm font-bold text-white mb-1">Keranjang Anda masih kosong</p>
            <p className="text-xs text-neutral-400 mb-5">
              Pilih Koko, Kurta, atau Gamis Arab EZZIC favorit Anda terlebih dahulu.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 bg-white text-[#111111] text-xs font-bold cursor-pointer"
            >
              Lihat Koleksi
            </button>
          </div>
        ) : step === 'cart' ? (
          /* CART ITEMS LIST */
          <>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {totals.freeShippingRemaining > 0 ? (
                <div className="p-3 bg-[#191919] border border-white/10 text-xs text-neutral-300">
                  Tambah belanja{' '}
                  <span className="font-bold text-[#f7f1e1] tabular-nums">
                    {formatIDR(totals.freeShippingRemaining)}
                  </span>{' '}
                  lagi untuk gratis ongkir Reguler.
                </div>
              ) : (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-300 font-medium">
                  Selamat! Anda mendapatkan gratis ongkos kirim Reguler.
                </div>
              )}

              {items.map((item, idx) => (
                <div
                  key={`${item.productId}-${item.size}-${item.colorName}`}
                  className="flex gap-3.5 pb-4 border-b border-white/10"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="w-20 h-24 object-cover bg-[#e6e6e6] shrink-0"
                  />
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-xs font-bold text-white truncate">{item.name}</h3>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(idx)}
                          aria-label={`Hapus ${item.name}`}
                          className="text-neutral-500 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-[11px] text-neutral-400 mt-0.5">
                        {item.size} · {item.colorName}
                      </p>
                      <p className="text-xs font-bold text-[#f7f1e1] mt-1 tabular-nums">
                        {formatIDR(item.price)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center border border-white/15">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(idx, -1)}
                          aria-label={`Kurangi jumlah ${item.name}`}
                          className="w-7 h-7 text-xs text-white hover:bg-white/10 cursor-pointer"
                        >
                          −
                        </button>
                        <span className="w-7 text-center text-xs font-bold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(idx, 1)}
                          aria-label={`Tambah jumlah ${item.name}`}
                          className="w-7 h-7 text-xs text-white hover:bg-white/10 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                      <span className="text-xs font-bold text-white tabular-nums">
                        {formatIDR(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {/* Promo Code */}
              <div className="pt-1">
                <label className="block text-[11px] text-neutral-400 mb-1.5">
                  Kode Promo (coba <span className="text-[#f7f1e1] font-mono">EZZIC10</span>)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Masukkan kode promo"
                    className="flex-1 h-9 px-3 bg-[#191919] border border-white/15 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#f7f1e1]"
                  />
                  <button
                    type="button"
                    onClick={() => setAppliedPromo(promoInput)}
                    className="px-4 h-9 bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer"
                  >
                    Pakai
                  </button>
                </div>
                {totals.appliedPromo && (
                  <p className="text-[11px] text-emerald-400 mt-1">
                    Promo {totals.appliedPromo} aktif (-{formatIDR(totals.discount)})
                  </p>
                )}
              </div>
            </div>

            <div className="p-5 border-t border-white/10 bg-[#191919] space-y-3">
              <div className="flex justify-between text-xs text-neutral-300">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatIDR(totals.subtotal)}</span>
              </div>
              {totals.discount > 0 && (
                <div className="flex justify-between text-xs text-emerald-400">
                  <span>Diskon Promo</span>
                  <span className="tabular-nums">-{formatIDR(totals.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-white pt-2 border-t border-white/10">
                <span>Estimasi Total</span>
                <span className="text-[#f7f1e1] tabular-nums">{formatIDR(totals.total)}</span>
              </div>
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full h-11 bg-white hover:bg-[#f7f1e1] text-[#111111] text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                <span>Lanjut ke Pembayaran Otomatis</span>
              </button>
            </div>
          </>
        ) : (
          /* CHECKOUT FORM */
          <form onSubmit={handleCheckoutSubmit} className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {error && (
                <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 p-3">
                  {error}
                </p>
              )}

              <div className="space-y-3">
                <p className="text-xs font-bold text-[#f7f1e1]">1. Data Penerima</p>
                <div>
                  <label className="block text-[11px] text-neutral-400 mb-1">Nama Lengkap *</label>
                  <input
                    required
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Contoh: Ahmad Fauzan"
                    className="w-full h-10 px-3 bg-[#191919] border border-white/15 text-xs text-white focus:outline-none focus:border-[#f7f1e1]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-neutral-400 mb-1">No. WhatsApp / HP *</label>
                    <input
                      required
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="081234567890"
                      className="w-full h-10 px-3 bg-[#191919] border border-white/15 text-xs text-white focus:outline-none focus:border-[#f7f1e1]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-neutral-400 mb-1">Email (Opsional)</label>
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="w-full h-10 px-3 bg-[#191919] border border-white/15 text-xs text-white focus:outline-none focus:border-[#f7f1e1]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] text-neutral-400 mb-1">Alamat Lengkap *</label>
                  <textarea
                    required
                    rows={2}
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="Nama jalan, nomor rumah, kecamatan..."
                    className="w-full p-3 bg-[#191919] border border-white/15 text-xs text-white focus:outline-none focus:border-[#f7f1e1]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-neutral-400 mb-1">Kota / Kabupaten *</label>
                  <input
                    required
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Jakarta Selatan"
                    className="w-full h-10 px-3 bg-[#191919] border border-white/15 text-xs text-white focus:outline-none focus:border-[#f7f1e1]"
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-white/10">
                <p className="text-xs font-bold text-[#f7f1e1] flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5" />
                  <span>2. Layanan Pengiriman</span>
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'reguler', label: 'Reguler', fee: totals.subtotal >= 500_000 ? 'Gratis' : 'Rp 18.000' },
                      { id: 'ekspres', label: 'Ekspres', fee: 'Rp 32.000' },
                      { id: 'instant', label: 'Instan', fee: 'Rp 45.000' },
                    ] as const
                  ).map((ship) => (
                    <button
                      key={ship.id}
                      type="button"
                      onClick={() => setShippingMethod(ship.id)}
                      className={`p-2.5 border text-left transition-colors cursor-pointer ${
                        shippingMethod === ship.id
                          ? 'border-[#f7f1e1] bg-white/10'
                          : 'border-white/15 bg-[#191919] hover:border-white/30'
                      }`}
                    >
                      <p className="text-xs font-bold text-white">{ship.label}</p>
                      <p className="text-[11px] text-[#f7f1e1] tabular-nums">{ship.fee}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-white/10">
                <p className="text-xs font-bold text-[#f7f1e1] flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>3. Pembayaran Otomatis</span>
                </p>
                <div className="space-y-2">
                  {PAYMENT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPaymentMethod(opt.id)}
                      className={`w-full p-3 border text-left flex items-center justify-between transition-colors cursor-pointer ${
                        paymentMethod === opt.id
                          ? 'border-[#f7f1e1] bg-white/10'
                          : 'border-white/15 bg-[#191919] hover:border-white/30'
                      }`}
                    >
                      <div>
                        <p className="text-xs font-bold text-white">{opt.title}</p>
                        <p className="text-[11px] text-neutral-400">{opt.desc}</p>
                      </div>
                      <span
                        className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                          paymentMethod === opt.id ? 'border-[#f7f1e1]' : 'border-neutral-600'
                        }`}
                      >
                        {paymentMethod === opt.id && (
                          <span className="w-2 h-2 rounded-full bg-[#f7f1e1]" />
                        )}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-5 border-t border-white/10 bg-[#191919] space-y-3">
              <div className="flex justify-between text-xs text-neutral-400">
                <span>Ongkos Kirim</span>
                <span className="tabular-nums">
                  {totals.shippingFee === 0 ? 'Gratis' : formatIDR(totals.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between text-sm font-bold text-white">
                <span>Total Pembayaran</span>
                <span className="text-[#f7f1e1] tabular-nums">{formatIDR(totals.total)}</span>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 bg-white hover:bg-[#f7f1e1] disabled:opacity-60 text-[#111111] text-xs font-bold cursor-pointer transition-colors"
              >
                {submitting ? 'Membuat Invoice...' : `Buat Pesanan & Bayar · ${formatIDR(totals.total)}`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
