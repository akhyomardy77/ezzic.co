import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bell, X } from 'lucide-react';
import { Navbar, type AppView } from './components/Navbar';
import { HomeView } from './components/HomeView';
import { ProductsView } from './components/ProductsView';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { OrdersModal } from './components/OrdersModal';
import { AuthModal } from './components/AuthModal';
import { AdminDashboard } from './components/AdminDashboard';
import { WhatsAppWidget } from './components/WhatsAppWidget';
import type {
  AppNotification,
  AuthUser,
  CartItem,
  HeroSlide,
  Order,
  Product,
} from './types/ezzic';

import { FALLBACK_PRODUCTS, FALLBACK_SLIDES, resolveAssetUrl } from './utils/assets';

function getOrCreateClientId(): string {
  try {
    const existing = window.sessionStorage.getItem('ezzic_client_id');
    if (existing) return existing;
    const generated = `cli-${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem('ezzic_client_id', generated);
    return generated;
  } catch {
    return `cli-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export default function App() {
  const [clientId] = useState<string>(() => getOrCreateClientId());
  const [activeView, setActiveView] = useState<AppView>('home');
  const [selectedCategory, setSelectedCategory] = useState<Product['category'] | 'Semua'>('Semua');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const [products, setProducts] = useState<Product[]>(FALLBACK_PRODUCTS);
  const [slides, setSlides] = useState<HeroSlide[]>(FALLBACK_SLIDES);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  // Auth held strictly in memory
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [adminNeedsSetup, setAdminNeedsSetup] = useState(false);

  // Drawers & Modals
  const [cartOpen, setCartOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [activeInvoiceOrder, setActiveInvoiceOrder] = useState<Order | null>(null);

  // Live WebSocket state & toast
  const [wsConnected, setWsConnected] = useState(false);
  const [toast, setToast] = useState<{ title: string; message: string } | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((title: string, message: string) => {
    setToast({ title, message });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4500);
  }, []);

  const loadStorefront = useCallback(async () => {
    try {
      const res = await fetch('/api/storefront');
      if (!res.ok) return;
      const contentType = res.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) return;
      const data = await res.json();
      if (Array.isArray(data.products) && data.products.length > 0) {
        setProducts(
          (data.products as Product[]).map((p) => ({
            ...p,
            image: resolveAssetUrl(p.image),
          }))
        );
      }
      if (Array.isArray(data.slides) && data.slides.length > 0) {
        setSlides(
          (data.slides as HeroSlide[]).map((s) => ({
            ...s,
            desktopImage: resolveAssetUrl(s.desktopImage),
            mobileImage: resolveAssetUrl(s.mobileImage),
          }))
        );
      }
    } catch {
      // Fall back to bundled static catalog & slides
    }
  }, []);

  const loadAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/status');
      if (!res.ok) return;
      if (!(res.headers.get('content-type') ?? '').includes('application/json')) return;
      const data = await res.json();
      setAdminNeedsSetup(Boolean(data.adminNeedsSetup));
    } catch {
      // ignore
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await fetch(`/api/notifications?clientId=${encodeURIComponent(clientId)}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (!res.ok) return;
      if (!(res.headers.get('content-type') ?? '').includes('application/json')) return;
      const data = await res.json();
      setNotifications(data.notifications ?? []);
    } catch {
      // ignore
    }
  }, [clientId, token]);

  const loadMyOrders = useCallback(async () => {
    try {
      const res = await fetch(`/api/orders/my?clientId=${encodeURIComponent(clientId)}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (!res.ok) return;
      if (!(res.headers.get('content-type') ?? '').includes('application/json')) return;
      const data = await res.json();
      setOrders(data.orders ?? []);
    } catch {
      // ignore
    }
  }, [clientId, token]);

  useEffect(() => {
    loadStorefront();
    loadAuthStatus();
    loadNotifications();
    loadMyOrders();
  }, [loadStorefront, loadAuthStatus, loadNotifications, loadMyOrders]);

  // Real-Time WebSocket Connection
  useEffect(() => {
    if (window.location.hostname.endsWith('github.io')) return;

    let closed = false;
    let reconnectTimer: number | null = null;
    let failedAttempts = 0;

    const connect = () => {
      if (closed || failedAttempts >= 3) return;
      try {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const qs = new URLSearchParams({ clientId });
        if (token) qs.set('token', token);
        const ws = new WebSocket(`${protocol}//${window.location.host}/ws?${qs.toString()}`);
        wsRef.current = ws;

        ws.onopen = () => {
          failedAttempts = 0;
          setWsConnected(true);
        };

        ws.onmessage = (event) => {
          try {
            const parsed = JSON.parse(event.data) as {
              event: string;
              payload: Record<string, unknown>;
            };

            if (parsed.event === 'notification:new') {
              const notif = parsed.payload as unknown as AppNotification;
              setNotifications((prev) =>
                prev.some((n) => n.id === notif.id) ? prev : [notif, ...prev]
              );
              showToast(notif.title, notif.message);
            } else if (parsed.event === 'payment:confirmed') {
              const updatedOrder = (parsed.payload as { order: Order }).order;
              setOrders((prev) =>
                prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o))
              );
              setActiveInvoiceOrder((curr) =>
                curr && curr.id === updatedOrder.id ? updatedOrder : curr
              );
              loadStorefront();
            } else if (parsed.event === 'order:status_updated') {
              const updatedOrder = (parsed.payload as { order: Order }).order;
              setOrders((prev) =>
                prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o))
              );
            } else if (parsed.event === 'products:updated') {
              loadStorefront();
            } else if (parsed.event === 'slides:updated') {
              const nextSlides = (parsed.payload as { slides: HeroSlide[] }).slides;
              if (Array.isArray(nextSlides)) {
                setSlides(
                  nextSlides.map((s) => ({
                    ...s,
                    desktopImage: resolveAssetUrl(s.desktopImage),
                    mobileImage: resolveAssetUrl(s.mobileImage),
                  }))
                );
              }
            }
          } catch {
            // ignore malformed WS messages
          }
        };

        ws.onclose = () => {
          setWsConnected(false);
          failedAttempts += 1;
          if (!closed && failedAttempts < 3) {
            reconnectTimer = window.setTimeout(connect, 3000);
          }
        };
      } catch {
        // ignore if WebSocket unavailable
      }
    };

    connect();

    return () => {
      closed = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [clientId, token, showToast, loadStorefront]);

  const handleNavigate = (view: AppView, sectionId?: string) => {
    setActiveView(view);
    if (view === 'home' && sectionId) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAddToCart = (
    product: Product,
    size: string,
    colorName: string,
    colorHex: string,
    quantity: number
  ) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (i) => i.productId === product.id && i.size === size && i.colorName === colorName
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: Math.min(product.stock, next[idx].quantity + quantity),
        };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          category: product.category,
          image: product.image,
          price: product.price,
          size,
          colorName,
          colorHex,
          quantity,
        },
      ];
    });
    showToast('Ditambahkan ke Keranjang', `${product.name} (${size} · ${colorName})`);
  };

  const handleUpdateCartQty = (index: number, delta: number) => {
    setCart((prev) => {
      const next = [...prev];
      const item = next[index];
      if (!item) return prev;
      const newQty = item.quantity + delta;
      if (newQty <= 0) {
        next.splice(index, 1);
      } else {
        next[index] = { ...item, quantity: newQty };
      }
      return next;
    });
  };

  const handleRemoveCartItem = (index: number) => {
    setCart((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleOrderCreated = (order: Order) => {
    setCart([]);
    setOrders((prev) => [order, ...prev]);
    setActiveInvoiceOrder(order);
    loadStorefront();
    loadNotifications();
  };

  const handlePaymentVerified = (order: Order) => {
    setOrders((prev) => prev.map((o) => (o.id === order.id ? order : o)));
    setActiveInvoiceOrder(order);
    loadStorefront();
    loadNotifications();
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    await fetch('/api/notifications/read-all', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ clientId }),
    });
  };

  const handleUpdateSlideImage = async (
    slideId: string,
    field: 'desktopImage' | 'mobileImage',
    dataUrl: string
  ) => {
    if (!token || user?.role !== 'admin') return;
    const res = await fetch(`/api/admin/slides/${slideId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ [field]: dataUrl }),
    });
    if (res.ok) {
      setSlides((prev) =>
        prev.map((s) => (s.id === slideId ? { ...s, [field]: dataUrl } : s))
      );
      showToast('Banner Diperbarui', 'Foto slide hero berhasil disimpan.');
    }
  };

  const handleRateProduct = async (productId: string, stars: number) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== productId) return p;
        const currRating = typeof p.rating === 'number' ? p.rating : 4.9;
        const currCount = typeof p.reviewCount === 'number' ? p.reviewCount : 20;
        const nextCount = currCount + 1;
        const nextRating = Math.round(((currRating * currCount + stars) / nextCount) * 10) / 10;
        return { ...p, rating: Math.min(5, Math.max(1, nextRating)), reviewCount: nextCount };
      })
    );
    setSelectedProduct((curr) => {
      if (!curr || curr.id !== productId) return curr;
      const currRating = typeof curr.rating === 'number' ? curr.rating : 4.9;
      const currCount = typeof curr.reviewCount === 'number' ? curr.reviewCount : 20;
      const nextCount = currCount + 1;
      const nextRating = Math.round(((currRating * currCount + stars) / nextCount) * 10) / 10;
      return { ...curr, rating: Math.min(5, Math.max(1, nextRating)), reviewCount: nextCount };
    });
    showToast('Terima Kasih', `Anda memberi rating ${stars} bintang.`);

    try {
      const res = await fetch(`/api/products/${productId}/rate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stars }),
      });
      if (res.ok && (res.headers.get('content-type') ?? '').includes('application/json')) {
        const data = (await res.json()) as { product?: Product };
        if (data.product) {
          const updated = { ...data.product, image: resolveAssetUrl(data.product.image) };
          setProducts((prev) => prev.map((p) => (p.id === productId ? updated : p)));
          setSelectedProduct((curr) => (curr && curr.id === productId ? updated : curr));
        }
      }
    } catch {
      // Static mode keeps optimistic rating
    }
  };

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  return (
    <div className="min-h-screen bg-[#1d1d1d] text-white flex flex-col pb-14 md:pb-0">
      <Navbar
        activeView={activeView}
        onNavigate={handleNavigate}
        cartCount={cartCount}
        unreadNotifications={unreadNotifications}
        user={user}
        onOpenCart={() => setCartOpen(true)}
        onOpenNotifications={() => setNotificationsOpen(true)}
        onOpenOrders={() => setOrdersOpen(true)}
        onOpenAuth={() => setAuthOpen(true)}
        onLogout={() => {
          setToken(null);
          setUser(null);
          if (activeView === 'dashboard') setActiveView('home');
          showToast('Sesi Berakhir', 'Anda telah keluar dari akun EZZIC.');
        }}
      />

      <main className="flex-1">
        {activeView === 'home' && (
          <HomeView
            slides={slides}
            products={products}
            isAdmin={user?.role === 'admin'}
            onSelectCategory={(category) => {
              setSelectedCategory(category);
              setActiveView('products');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectProduct={(product) => {
              setSelectedCategory(product.category);
              setSelectedProduct(product);
              setActiveView('products');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onUpdateSlideImage={handleUpdateSlideImage}
          />
        )}

        {activeView === 'products' && (
          <ProductsView
            products={products}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            selectedProduct={selectedProduct}
            onSelectProduct={setSelectedProduct}
            onAddToCart={handleAddToCart}
            onRateProduct={handleRateProduct}
          />
        )}

        {activeView === 'dashboard' && user?.role === 'admin' && token && (
          <AdminDashboard
            token={token}
            onSlidesUpdated={(nextSlides) => setSlides(nextSlides)}
            onProductsUpdated={loadStorefront}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-white/10 bg-[#141414] py-8 px-5 sm:px-10">
        <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-400">
          <div className="flex items-center gap-3">
            <span className="font-logo text-white text-xl tracking-tight">EZZIC</span>
            <span>·</span>
            <span>Moslem Wear Style</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => handleNavigate('products')}
              className="hover:text-white cursor-pointer"
            >
              Katalog Produk
            </button>
            <button
              type="button"
              onClick={() => setOrdersOpen(true)}
              className="hover:text-white cursor-pointer"
            >
              Lacak Pesanan
            </button>
            <button
              type="button"
              onClick={() => {
                if (user?.role === 'admin') {
                  handleNavigate('dashboard');
                } else {
                  setAuthOpen(true);
                }
              }}
              className="hover:text-white cursor-pointer"
            >
              {user?.role === 'admin' ? 'Dashboard Admin' : 'Portal Bisnis'}
            </button>
          </div>
          <p>&copy; {new Date().getFullYear()} EZZIC Indonesia.</p>
        </div>
      </footer>

      {/* Real-Time Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[118px] md:bottom-[72px] right-4 sm:right-6 z-50 max-w-sm bg-[#141414] border border-[#f7f1e1]/40 p-4 shadow-2xl flex items-start gap-3"
        >
          <Bell className="w-4 h-4 text-[#f7f1e1] shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-white">{toast.title}</p>
            <p className="text-xs text-neutral-300 mt-0.5 leading-relaxed">{toast.message}</p>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Tutup notifikasi"
            className="text-neutral-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Compact WhatsApp Chat Widget */}
      <WhatsAppWidget />

      {/* Drawers & Modals */}
      <CartCheckoutDrawer
        open={cartOpen}
        items={cart}
        user={user}
        clientId={clientId}
        activeInvoiceOrder={activeInvoiceOrder}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onOrderCreated={handleOrderCreated}
        onPaymentVerified={handlePaymentVerified}
        onClearInvoiceOrder={() => setActiveInvoiceOrder(null)}
      />

      <NotificationsDrawer
        open={notificationsOpen}
        notifications={notifications}
        wsConnected={wsConnected}
        onClose={() => setNotificationsOpen(false)}
        onMarkAllRead={handleMarkAllRead}
        onInspectOrder={() => setOrdersOpen(true)}
      />

      <OrdersModal
        open={ordersOpen}
        orders={orders}
        clientId={clientId}
        onClose={() => setOrdersOpen(false)}
        onPayOrder={(order) => {
          setActiveInvoiceOrder(order);
          setCartOpen(true);
        }}
      />

      <AuthModal
        open={authOpen}
        adminNeedsSetup={adminNeedsSetup}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={(newToken, newUser) => {
          setToken(newToken);
          setUser(newUser);
          setAdminNeedsSetup(false);
          if (newUser.role === 'admin') {
            setActiveView('dashboard');
            showToast('Selamat Datang Admin', `Masuk sebagai ${newUser.name}.`);
          } else {
            showToast('Berhasil Masuk', `Selamat berbelanja, ${newUser.name}.`);
          }
        }}
      />
    </div>
  );
}
