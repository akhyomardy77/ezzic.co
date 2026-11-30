import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Edit3,
  Image as ImageIcon,
  Package,
  Plus,
  RefreshCw,
  ShoppingCart,
  Trash2,
  TrendingUp,
  Truck,
  X,
} from 'lucide-react';
import type { HeroSlide, Order, OrderStatus, Product, SalesAnalytics } from '../types/ezzic';
import { formatIDR, getPaymentMethodLabel, getStatusLabel } from '../utils/commerce';

interface AdminDashboardProps {
  token: string;
  onSlidesUpdated: (slides: HeroSlide[]) => void;
  onProductsUpdated: () => void;
}

type DashTab = 'analytics' | 'orders' | 'products' | 'banners';

const PRESET_IMAGES = [
  { label: 'Koko Mandarin Slate', url: '/src/assets/images/product_fasion_koko_1795907585037.jpg' },
  { label: 'Gamis Arab Noir', url: '/src/assets/images/product_gamis_black_1795907584737.jpg' },
  { label: 'Gamis Arab Ivory', url: '/src/assets/images/product_gamis_white_1795907586079.jpg' },
  { label: 'Kurta Olive & Peci', url: '/src/assets/images/product_kurta_olive_1795907585665.jpg' },
  { label: 'Hero Lookbook Utama', url: '/src/assets/images/ezzic_hero_1.png' },
  { label: 'Kurta Galeri Concrete', url: '/src/assets/images/ezzic_hero_2_1795907583716.jpg' },
  { label: 'Thobe Linen Cream', url: '/src/assets/images/ezzic_hero_3_1795907584401.jpg' },
];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  token,
  onSlidesUpdated,
  onProductsUpdated,
}) => {
  const [tab, setTab] = useState<DashTab>('analytics');
  const [daysWindow, setDaysWindow] = useState<7 | 14>(7);
  const [analytics, setAnalytics] = useState<SalesAnalytics | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null);
  const [orderStatusFilter, setOrderStatusFilter] = useState<OrderStatus | 'all'>('all');

  // Product Form Modal
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodSku, setProdSku] = useState('');
  const [prodCategory, setProdCategory] = useState<Product['category']>('Fasion');
  const [prodPrice, setProdPrice] = useState('299000');
  const [prodCost, setProdCost] = useState('150000');
  const [prodStock, setProdStock] = useState('15');
  const [prodImage, setProdImage] = useState(PRESET_IMAGES[0].url);
  const [prodDesc, setProdDesc] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/overview?days=${daysWindow}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Gagal memuat data dashboard.');
        return;
      }
      setAnalytics(data.analytics);
      setOrders(data.orders);
      setProducts(data.products);
      setSlides(data.slides);
    } catch {
      setError('Gagal terhubung ke server dashboard.');
    } finally {
      setLoading(false);
    }
  }, [token, daysWindow]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const handleOrderTransition = async (orderId: string, nextStatus: OrderStatus) => {
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        await fetchOverview();
      }
    } catch {
      setError('Gagal memperbarui status pesanan.');
    }
  };

  const openNewProduct = () => {
    setEditingProduct(null);
    setProdName('');
    setProdSku(`EZZ-${Math.floor(100 + Math.random() * 899)}`);
    setProdCategory('Fasion');
    setProdPrice('299000');
    setProdCost('150000');
    setProdStock('15');
    setProdImage(PRESET_IMAGES[0].url);
    setProdDesc('');
    setProductModalOpen(true);
  };

  const openEditProduct = (product: Product) => {
    setEditingProduct(product);
    setProdName(product.name);
    setProdSku(product.sku);
    setProdCategory(product.category);
    setProdPrice(String(product.price));
    setProdCost(String(product.costPrice));
    setProdStock(String(product.stock));
    setProdImage(product.image);
    setProdDesc(product.description);
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    try {
      const payload = {
        name: prodName,
        sku: prodSku,
        category: prodCategory,
        price: Number(prodPrice),
        costPrice: Number(prodCost),
        stock: Number(prodStock),
        image: prodImage,
        description: prodDesc,
      };
      const url = editingProduct
        ? `/api/admin/products/${editingProduct.id}`
        : '/api/admin/products';
      const method = editingProduct ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setProductModalOpen(false);
        await fetchOverview();
        onProductsUpdated();
      }
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    const res = await fetch(`/api/admin/products/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await fetchOverview();
      onProductsUpdated();
    }
  };

  const handleBannerUpload = (
    slideId: string,
    field: 'desktopImage' | 'mobileImage',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const dataUrl = ev.target?.result;
      if (typeof dataUrl !== 'string') return;
      const res = await fetch(`/api/admin/slides/${slideId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ [field]: dataUrl }),
      });
      if (res.ok) {
        const updated = slides.map((s) =>
          s.id === slideId ? { ...s, [field]: dataUrl } : s
        );
        setSlides(updated);
        onSlidesUpdated(updated);
      }
    };
    reader.readAsDataURL(file);
  };

  const filteredOrders =
    orderStatusFilter === 'all'
      ? orders
      : orders.filter((o) => o.status === orderStatusFilter);

  const maxDailyRevenue = Math.max(
    1,
    ...(analytics?.dailySeries.map((d) => d.revenue) ?? [1])
  );

  return (
    <section className="min-h-screen bg-[#1d1d1d] pt-24 sm:pt-32 pb-28 px-4 sm:px-8 lg:px-12">
      <div className="max-w-[1280px] mx-auto space-y-6">
        {/* Dashboard Top Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p className="text-xs font-semibold text-[#f7f1e1] mb-1">
              Manajemen Bisnis · EZZIC Store
            </p>
            <h1 className="font-display text-2xl sm:text-3xl text-white tracking-tight">
              Dashboard Penjualan &amp; Operasional
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={fetchOverview}
              className="h-9 px-3.5 border border-white/15 bg-[#141414] hover:border-white/35 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Segarkan</span>
            </button>
            <button
              type="button"
              onClick={openNewProduct}
              className="h-9 px-4 bg-white hover:bg-[#f7f1e1] text-[#111111] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Produk</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 p-1 bg-[#141414] border border-white/10 rounded-lg w-full sm:w-fit">
          {(
            [
              { id: 'analytics', label: 'Analitik Penjualan', icon: BarChart3 },
              { id: 'orders', label: `Pesanan (${orders.length})`, icon: ShoppingCart },
              { id: 'products', label: `Produk (${products.length})`, icon: Package },
              { id: 'banners', label: 'Banner Hero', icon: ImageIcon },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-white text-[#111111]'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/30 text-xs text-red-300">
            {error}
          </div>
        )}

        {/* TAB 1: ANALITIK PENJUALAN */}
        {tab === 'analytics' && analytics && (
          <div className="space-y-6">
            {/* KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 bg-[#141414] border border-white/10">
                <p className="text-xs text-neutral-400">Total Pendapatan Terbayar</p>
                <p className="text-2xl font-bold text-[#f7f1e1] mt-1.5 tabular-nums">
                  {formatIDR(analytics.totalRevenue)}
                </p>
                <p className="text-[11px] text-emerald-400 mt-1 tabular-nums">
                  Estimasi Margin Bersih: {formatIDR(analytics.estimatedProfit)}
                </p>
              </div>

              <div className="p-5 bg-[#141414] border border-white/10">
                <p className="text-xs text-neutral-400">Pesanan Lunas &amp; Aktif</p>
                <p className="text-2xl font-bold text-white mt-1.5 tabular-nums">
                  {analytics.paidOrdersCount}{' '}
                  <span className="text-sm font-normal text-neutral-400">
                    / {analytics.totalOrders}
                  </span>
                </p>
                <p className="text-[11px] text-neutral-400 mt-1 tabular-nums">
                  Menunggu Bayar: {analytics.pendingPaymentCount} pesanan
                </p>
              </div>

              <div className="p-5 bg-[#141414] border border-white/10">
                <p className="text-xs text-neutral-400">Rata-Rata Nilai Pesanan</p>
                <p className="text-2xl font-bold text-white mt-1.5 tabular-nums">
                  {formatIDR(analytics.averageOrderValue)}
                </p>
                <p className="text-[11px] text-emerald-400 mt-1 tabular-nums">
                  Tingkat Konversi Bayar: {analytics.conversionRate}%
                </p>
              </div>

              <div className="p-5 bg-[#141414] border border-white/10">
                <p className="text-xs text-neutral-400">Total Produk Terjual</p>
                <p className="text-2xl font-bold text-white mt-1.5 tabular-nums">
                  {analytics.totalUnitsSold} pcs
                </p>
                <p className="text-[11px] text-amber-300 mt-1 tabular-nums">
                  {analytics.lowStockProducts.length} produk stok menipis (&le; 5)
                </p>
              </div>
            </div>

            {/* Revenue Chart + Category Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 p-5 bg-[#141414] border border-white/10 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-white flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-[#f7f1e1]" />
                      <span>Tren Pertumbuhan Pendapatan</span>
                    </h2>
                    <p className="text-[11px] text-neutral-400">
                      Arahkan kursor atau ketuk batang grafik untuk rincian harian
                    </p>
                  </div>

                  <div className="flex gap-1 p-1 bg-[#1d1d1d] border border-white/10 rounded">
                    {([7, 14] as const).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDaysWindow(d)}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded cursor-pointer ${
                          daysWindow === d
                            ? 'bg-white text-[#111111]'
                            : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        {d} Hari
                      </button>
                    ))}
                  </div>
                </div>

                {/* Interactive SVG Bar Chart */}
                <div className="relative pt-4">
                  <div className="h-56 flex items-end gap-2 sm:gap-3 border-b border-white/10 pb-2">
                    {analytics.dailySeries.map((day, idx) => {
                      const heightPct = Math.max(4, Math.round((day.revenue / maxDailyRevenue) * 100));
                      const isHovered = hoveredDayIdx === idx;
                      return (
                        <button
                          key={day.date}
                          type="button"
                          onMouseEnter={() => setHoveredDayIdx(idx)}
                          onMouseLeave={() => setHoveredDayIdx(null)}
                          onClick={() => setHoveredDayIdx(idx)}
                          className="flex-1 h-full flex flex-col items-center justify-end group cursor-pointer focus:outline-none"
                          aria-label={`${day.label}: ${formatIDR(day.revenue)}, ${day.orders} pesanan`}
                        >
                          {isHovered && (
                            <div className="mb-2 px-2 py-1 bg-white text-[#111111] text-[10px] font-bold rounded shadow-lg whitespace-nowrap tabular-nums">
                              {formatIDR(day.revenue)} · {day.orders} order
                            </div>
                          )}
                          <div
                            style={{ height: `${heightPct}%` }}
                            className={`w-full max-w-[40px] transition-all duration-200 ${
                              day.revenue > 0
                                ? isHovered
                                  ? 'bg-[#f7f1e1]'
                                  : 'bg-[#f7f1e1]/75 group-hover:bg-[#f7f1e1]'
                                : 'bg-white/10'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex gap-2 sm:gap-3 pt-2">
                    {analytics.dailySeries.map((day) => (
                      <span
                        key={day.date}
                        className="flex-1 text-center text-[10px] text-neutral-400 tabular-nums"
                      >
                        {day.label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Category Breakdown */}
              <div className="p-5 bg-[#141414] border border-white/10 space-y-4">
                <h2 className="text-sm font-bold text-white">Performa per Kategori</h2>
                <div className="space-y-3.5">
                  {analytics.categoryBreakdown.map((cat) => (
                    <div key={cat.category} className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-white">
                          {cat.category}{' '}
                          <span className="text-neutral-400 font-normal">({cat.units} pcs)</span>
                        </span>
                        <span className="text-[#f7f1e1] font-bold tabular-nums">
                          {cat.sharePercent}%
                        </span>
                      </div>
                      <div className="h-2 bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-[#f7f1e1]"
                          style={{ width: `${Math.max(4, cat.sharePercent)}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-neutral-400 tabular-nums">
                        {formatIDR(cat.revenue)}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Payment Method Distribution */}
                <div className="pt-4 border-t border-white/10 space-y-2">
                  <p className="text-xs font-bold text-white">Metode Pembayaran Populer</p>
                  {analytics.paymentBreakdown.map((pm) => (
                    <div key={pm.method} className="flex justify-between text-xs">
                      <span className="text-neutral-300">{getPaymentMethodLabel(pm.method)}</span>
                      <span className="text-white font-semibold tabular-nums">
                        {pm.count}x · {formatIDR(pm.revenue)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Top Products + Low Stock Alerts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="p-5 bg-[#141414] border border-white/10 space-y-3">
                <h2 className="text-sm font-bold text-white">Produk Terlaris</h2>
                <div className="divide-y divide-white/10">
                  {analytics.topProducts.map((tp, idx) => (
                    <div key={tp.productId} className="py-2.5 flex items-center justify-between text-xs">
                      <div className="min-w-0 pr-3">
                        <p className="font-semibold text-white truncate">
                          0{idx + 1}. {tp.name}
                        </p>
                        <p className="text-[11px] text-neutral-400">
                          {tp.category} · {tp.units} terjual
                        </p>
                      </div>
                      <span className="font-bold text-[#f7f1e1] tabular-nums shrink-0">
                        {formatIDR(tp.revenue)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-5 bg-[#141414] border border-white/10 space-y-3">
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  <span>Peringatan Stok Menipis</span>
                </h2>
                {analytics.lowStockProducts.length === 0 ? (
                  <p className="text-xs text-emerald-400 py-4">
                    Semua stok produk aktif dalam kondisi aman (&gt; 5 pcs).
                  </p>
                ) : (
                  <div className="divide-y divide-white/10">
                    {analytics.lowStockProducts.map((lp) => (
                      <div key={lp.id} className="py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-semibold text-white">{lp.name}</p>
                          <p className="text-[11px] text-neutral-400">{lp.sku}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-amber-300 tabular-nums">
                            Sisa {lp.stock} pcs
                          </span>
                          <button
                            type="button"
                            onClick={() => openEditProduct(lp)}
                            className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-[11px] text-white cursor-pointer"
                          >
                            Isi Stok
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: KELOLA PESANAN */}
        {tab === 'orders' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'pending_payment', label: 'Menunggu Bayar' },
                  { id: 'paid', label: 'Dibayar Otomatis' },
                  { id: 'processing', label: 'Diproses' },
                  { id: 'shipped', label: 'Dikirim' },
                  { id: 'completed', label: 'Selesai' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setOrderStatusFilter(f.id)}
                  className={`px-3 py-1.5 text-xs font-semibold border cursor-pointer ${
                    orderStatusFilter === f.id
                      ? 'bg-white text-[#111111] border-white'
                      : 'bg-[#141414] text-neutral-300 border-white/15 hover:border-white/35'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="bg-[#141414] border border-white/10 overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[760px]">
                <thead>
                  <tr className="border-b border-white/10 text-[11px] text-neutral-400">
                    <th className="py-3 px-4 font-semibold">Order</th>
                    <th className="py-3 px-4 font-semibold">Pelanggan</th>
                    <th className="py-3 px-4 font-semibold">Item</th>
                    <th className="py-3 px-4 font-semibold">Pembayaran</th>
                    <th className="py-3 px-4 font-semibold text-right">Total</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 text-xs">
                  {filteredOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-4 align-top">
                        <p className="font-mono font-bold text-[#f7f1e1]">{o.orderNumber}</p>
                        <p className="text-[11px] text-neutral-400 tabular-nums">
                          {new Date(o.createdAt).toLocaleDateString('id-ID')}
                        </p>
                      </td>
                      <td className="py-3 px-4 align-top">
                        <p className="font-semibold text-white">{o.customerName}</p>
                        <p className="text-[11px] text-neutral-400">
                          {o.city} · {o.customerPhone}
                        </p>
                      </td>
                      <td className="py-3 px-4 align-top text-neutral-300">
                        {o.items.map((it, idx) => (
                          <p key={idx} className="truncate max-w-[200px]">
                            {it.quantity}× {it.name} ({it.size})
                          </p>
                        ))}
                      </td>
                      <td className="py-3 px-4 align-top">
                        <p className="text-white">{getPaymentMethodLabel(o.paymentMethod)}</p>
                        <p className="text-[11px] text-neutral-400">{o.invoice.status}</p>
                      </td>
                      <td className="py-3 px-4 align-top text-right font-bold text-white tabular-nums">
                        {formatIDR(o.total)}
                      </td>
                      <td className="py-3 px-4 align-top">
                        <span
                          className={`font-semibold ${
                            o.status === 'cancelled'
                              ? 'text-red-400'
                              : o.status === 'pending_payment'
                                ? 'text-amber-300'
                                : 'text-emerald-400'
                          }`}
                        >
                          {getStatusLabel(o.status)}
                        </span>
                        {o.trackingNumber && (
                          <p className="text-[10px] font-mono text-sky-400 mt-0.5">
                            {o.trackingNumber}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 align-top text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {o.status === 'paid' && (
                            <button
                              type="button"
                              onClick={() => handleOrderTransition(o.id, 'processing')}
                              className="px-2.5 py-1.5 bg-white text-[#111111] text-[11px] font-bold cursor-pointer whitespace-nowrap"
                            >
                              Proses
                            </button>
                          )}
                          {o.status === 'processing' && (
                            <button
                              type="button"
                              onClick={() => handleOrderTransition(o.id, 'shipped')}
                              className="px-2.5 py-1.5 bg-[#f7f1e1] text-[#111111] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              <Truck className="w-3 h-3" />
                              <span>Kirim + Resi</span>
                            </button>
                          )}
                          {o.status === 'shipped' && (
                            <button
                              type="button"
                              onClick={() => handleOrderTransition(o.id, 'completed')}
                              className="px-2.5 py-1.5 bg-emerald-400 text-[#111111] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Selesai</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: PRODUK & STOK */}
        {tab === 'products' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.map((p) => (
              <div
                key={p.id}
                className="bg-[#141414] border border-white/10 p-4 flex gap-4 justify-between"
              >
                <img
                  src={p.image}
                  alt={p.name}
                  referrerPolicy="no-referrer"
                  className="w-20 h-24 object-cover bg-[#e6e6e6] shrink-0"
                />
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <p className="text-[11px] text-neutral-400">
                      {p.category} · {p.sku}
                    </p>
                    <h3 className="text-sm font-bold text-white truncate">{p.name}</h3>
                    <p className="text-xs font-bold text-[#f7f1e1] mt-1 tabular-nums">
                      {formatIDR(p.price)}{' '}
                      <span className="text-neutral-400 font-normal">
                        · Stok: {p.stock}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => openEditProduct(p)}
                      className="px-2.5 py-1.5 bg-white/10 hover:bg-white/20 text-xs text-white inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p.id)}
                      aria-label={`Hapus ${p.name}`}
                      className="px-2.5 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-xs text-red-400 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 4: BANNER HERO */}
        {tab === 'banners' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {slides.map((slide, idx) => (
              <div key={slide.id} className="bg-[#141414] border border-white/10 p-4 space-y-3">
                <p className="text-xs font-bold text-[#f7f1e1]">
                  Slide {idx + 1} · {slide.title}
                </p>
                <div className="aspect-video bg-[#191919] overflow-hidden">
                  <img
                    src={slide.desktopImage}
                    alt={slide.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <label className="flex-1 text-center cursor-pointer py-2 px-3 bg-white text-[#111111] text-[11px] font-bold">
                    Ganti Foto A (Laptop)
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleBannerUpload(slide.id, 'desktopImage', e)}
                    />
                  </label>
                  <label className="flex-1 text-center cursor-pointer py-2 px-3 border border-white/20 text-white text-[11px] font-semibold">
                    Ganti Foto B (HP)
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleBannerUpload(slide.id, 'mobileImage', e)}
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ADD / EDIT PRODUCT MODAL */}
      {productModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingProduct ? 'Edit Produk' : 'Tambah Produk Baru'}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-[#141414] border border-white/15 w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-bold text-white">
                {editingProduct ? 'Edit Produk EZZIC' : 'Tambah Produk Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                aria-label="Tutup form produk"
                className="text-neutral-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div>
                <label className="block text-xs text-neutral-300 mb-1">Nama Produk *</label>
                <input
                  required
                  type="text"
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  className="w-full h-10 px-3 bg-[#191919] border border-white/15 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-neutral-300 mb-1">SKU</label>
                  <input
                    required
                    type="text"
                    value={prodSku}
                    onChange={(e) => setProdSku(e.target.value)}
                    className="w-full h-10 px-3 bg-[#191919] border border-white/15 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-300 mb-1">Kategori</label>
                  <select
                    value={prodCategory}
                    onChange={(e) => setProdCategory(e.target.value as Product['category'])}
                    className="w-full h-10 px-3 bg-[#191919] border border-white/15 text-xs text-white"
                  >
                    <option value="Fasion">Fasion</option>
                    <option value="Gamis Arab">Gamis Arab</option>
                    <option value="Kurta">Kurta</option>
                    <option value="Aksesoris">Aksesoris</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-neutral-300 mb-1">Harga Jual</label>
                  <input
                    required
                    type="number"
                    min={1000}
                    value={prodPrice}
                    onChange={(e) => setProdPrice(e.target.value)}
                    className="w-full h-10 px-3 bg-[#191919] border border-white/15 text-xs text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-300 mb-1">Modal (HPP)</label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={prodCost}
                    onChange={(e) => setProdCost(e.target.value)}
                    className="w-full h-10 px-3 bg-[#191919] border border-white/15 text-xs text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-300 mb-1">Stok</label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={prodStock}
                    onChange={(e) => setProdStock(e.target.value)}
                    className="w-full h-10 px-3 bg-[#191919] border border-white/15 text-xs text-white tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-neutral-300 mb-1">Pilih Foto Studio</label>
                <select
                  value={prodImage}
                  onChange={(e) => setProdImage(e.target.value)}
                  className="w-full h-10 px-3 bg-[#191919] border border-white/15 text-xs text-white"
                >
                  {PRESET_IMAGES.map((img) => (
                    <option key={img.url} value={img.url}>
                      {img.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-neutral-300 mb-1">Deskripsi Produk</label>
                <textarea
                  rows={3}
                  value={prodDesc}
                  onChange={(e) => setProdDesc(e.target.value)}
                  className="w-full p-3 bg-[#191919] border border-white/15 text-xs text-white"
                />
              </div>

              <button
                type="submit"
                disabled={savingProduct}
                className="w-full h-11 bg-white hover:bg-[#f7f1e1] text-[#111111] text-xs font-bold cursor-pointer"
              >
                {savingProduct ? 'Menyimpan...' : 'Simpan Produk'}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
