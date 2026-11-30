import React, { useEffect, useState } from 'react';
import {
  Bell,
  LayoutDashboard,
  LogIn,
  LogOut,
  Package,
  ShoppingBag,
  User,
  Home,
} from 'lucide-react';
import type { AuthUser } from '../types/ezzic';

export type AppView = 'home' | 'products' | 'dashboard';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView, sectionId?: string) => void;
  cartCount: number;
  unreadNotifications: number;
  user: AuthUser | null;
  onOpenCart: () => void;
  onOpenNotifications: () => void;
  onOpenOrders: () => void;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeView,
  onNavigate,
  cartCount,
  unreadNotifications,
  user,
  onOpenCart,
  onOpenNotifications,
  onOpenOrders,
  onOpenAuth,
  onLogout,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const isScrolled = window.scrollY > 40;
      setScrolled(isScrolled);
      if (!isScrolled) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLinkClick = (view: AppView, sectionId?: string) => {
    setMenuOpen(false);
    onNavigate(view, sectionId);
  };

  return (
    <>
      {/* Backdrop matching white SVG navbar at scroll top (preserved from home.html) */}
      <div
        id="navbar-backdrop"
        className={`fixed top-0 inset-x-0 h-[84px] sm:h-[118px] z-40 pointer-events-none ${
          scrolled || activeView !== 'home' ? 'scrolled' : ''
        }`}
        aria-hidden="true"
      />

      {/* Fixed White Diagonal-Cut SVG Navbar */}
      <header
        id="main-header"
        className="fixed top-3 sm:top-7 left-0 right-0 z-50 px-3 sm:px-10 md:px-14 pointer-events-none select-none"
      >
        <div
          id="nav-surface"
          className={`nav-surface-wrap relative mx-auto w-full max-w-[1280px] h-[52px] sm:h-[62px] pointer-events-auto ${
            scrolled || activeView !== 'home' ? 'is-blurred' : ''
          }`}
        >
          {/* SVG White Background with 3 Diagonal Cutouts (Exact Geometry from home.html) */}
          <svg
            className="absolute inset-0 w-full h-full drop-shadow-[0_10px_28px_rgba(0,0,0,0.28)]"
            viewBox="0 0 1280 62"
            preserveAspectRatio="none"
            fill="none"
            aria-hidden="true"
          >
            <polygon
              className="nav-poly transition-colors duration-300"
              points="0,0 326,0 374,62 0,62"
              fill="#FFFFFF"
            />
            <polygon
              className="nav-poly transition-colors duration-300"
              points="342,0 374,0 422,62 390,62"
              fill="#FFFFFF"
            />
            <path
              className="nav-poly transition-colors duration-300"
              d="M 390,0 L 1280,0 L 1280,62 L 486,62 L 456,23 L 439,23 L 469,62 L 422,62 L 407,43 L 424,43 Z"
              fill="#FFFFFF"
            />
          </svg>

          {/* Interactive Content Inside Navbar */}
          <div className="relative z-10 w-full h-full flex items-center justify-between px-4 sm:px-7">
            {/* Left: EZZIC Logo */}
            <button
              type="button"
              onClick={() => handleLinkClick('home', 'beranda')}
              className="flex items-center group cursor-pointer focus-visible:outline-2 focus-visible:outline-black rounded"
              aria-label="EZZIC Home"
            >
              <span className="font-logo text-black text-[26px] sm:text-[32px] leading-none tracking-[-0.02em] scale-y-[1.15] inline-block group-hover:opacity-75 transition-opacity whitespace-nowrap shrink-0">
                EZZIC
              </span>
            </button>

            {/* Right: Navigation Links + Essential Store Controls + Hamburger */}
            <div className="flex items-center gap-3 sm:gap-8 lg:gap-12 pr-0.5 sm:pr-2">
              <nav
                aria-label="Navigasi Utama"
                className="hidden md:flex items-center gap-7 lg:gap-11 text-[12px] font-medium tracking-normal text-[#111111]"
              >
                <button
                  type="button"
                  onClick={() => handleLinkClick('home', 'beranda')}
                  className={`hover:opacity-60 transition-opacity cursor-pointer whitespace-nowrap shrink-0 ${
                    activeView === 'home' ? 'font-bold underline underline-offset-4' : ''
                  }`}
                >
                  Home
                </button>
                <button
                  type="button"
                  onClick={() => handleLinkClick('products')}
                  className={`hover:opacity-60 transition-opacity cursor-pointer whitespace-nowrap shrink-0 ${
                    activeView === 'products' ? 'font-bold underline underline-offset-4' : ''
                  }`}
                >
                  Products
                </button>
                <button
                  type="button"
                  onClick={() => handleLinkClick('home', 'mengapa-ezzic')}
                  className="hover:opacity-60 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
                >
                  About US
                </button>
                {user?.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => handleLinkClick('dashboard')}
                    className={`hover:opacity-60 transition-opacity cursor-pointer whitespace-nowrap shrink-0 ${
                      activeView === 'dashboard' ? 'font-bold underline underline-offset-4' : ''
                    }`}
                  >
                    Dashboard
                  </button>
                )}
              </nav>

              <div className="flex items-center gap-1 sm:gap-2">
                {/* Real-time Notification Bell */}
                <button
                  type="button"
                  onClick={onOpenNotifications}
                  aria-label={`Notifikasi (${unreadNotifications} belum dibaca)`}
                  className="relative min-w-[40px] min-h-[40px] flex items-center justify-center text-[#111111] hover:opacity-65 transition-opacity cursor-pointer"
                >
                  <Bell className="w-[18px] h-[18px]" strokeWidth={2} />
                  {unreadNotifications > 0 && (
                    <span className="absolute top-1.5 right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#111111] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                      {unreadNotifications > 9 ? '9+' : unreadNotifications}
                    </span>
                  )}
                </button>

                {/* Shopping Cart Button */}
                <button
                  type="button"
                  onClick={onOpenCart}
                  aria-label={`Keranjang Belanja (${cartCount} item)`}
                  className="relative min-w-[40px] min-h-[40px] flex items-center justify-center text-[#111111] hover:opacity-65 transition-opacity cursor-pointer"
                >
                  <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={2} />
                  {cartCount > 0 && (
                    <span className="absolute top-1.5 right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#111111] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                      {cartCount}
                    </span>
                  )}
                </button>

                {/* Account / Login Trigger (Desktop) */}
                <button
                  type="button"
                  onClick={user ? onOpenOrders : onOpenAuth}
                  aria-label={user ? `Akun ${user.name}` : 'Masuk ke Akun'}
                  className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-[#111111] hover:bg-black/5 rounded transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>{user ? user.name.split(' ')[0] : 'Masuk'}</span>
                </button>

                {/* Preserved 3-Line Hamburger Menu Button */}
                <button
                  id="menuBtn"
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-label="Buka Menu"
                  aria-expanded={menuOpen}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#111111] hover:opacity-65 transition-opacity cursor-pointer"
                >
                  <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none">
                    <line x1="2" y1="6" x2="22" y2="6" stroke="#111111" strokeWidth="2" />
                    <line x1="2" y1="12" x2="22" y2="12" stroke="#111111" strokeWidth="2" />
                    <line x1="2" y1="18" x2="22" y2="18" stroke="#111111" strokeWidth="2" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* Quick Dropdown Drawer */}
          {menuOpen && (
            <div
              id="mobileMenu"
              className="mt-2 bg-white/95 backdrop-blur-md border border-neutral-200 px-5 py-4 shadow-2xl text-[#111111]"
            >
              <div className="flex flex-col space-y-2 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => handleLinkClick('home', 'beranda')}
                  className="text-left py-2 hover:opacity-65 flex items-center justify-between cursor-pointer"
                >
                  <span>Home</span>
                  <span className="text-[10px] text-neutral-500">Beranda Utama</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleLinkClick('products')}
                  className="text-left py-2 hover:opacity-65 flex items-center justify-between cursor-pointer"
                >
                  <span>Products</span>
                  <span className="text-[10px] text-neutral-500">Katalog E-Commerce</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleLinkClick('home', 'mengapa-ezzic')}
                  className="text-left py-2 hover:opacity-65 flex items-center justify-between cursor-pointer"
                >
                  <span>About US</span>
                  <span className="text-[10px] text-neutral-500">Tentang EZZIC</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenOrders();
                  }}
                  className="text-left py-2 hover:opacity-65 flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Package className="w-3.5 h-3.5" />
                    Lacak Pesanan Saya
                  </span>
                  <span className="text-[10px] text-neutral-500">Status & Resi</span>
                </button>

                <div className="pt-2 border-t border-neutral-200 flex flex-wrap items-center justify-between gap-2">
                  {user?.role === 'admin' ? (
                    <button
                      type="button"
                      onClick={() => handleLinkClick('dashboard')}
                      className="flex items-center gap-1.5 px-3 py-2 bg-[#111111] text-white rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                    >
                      <LayoutDashboard className="w-3.5 h-3.5" />
                      Dashboard Manajemen
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenAuth();
                      }}
                      className="flex items-center gap-1.5 px-3 py-2 bg-[#111111] text-white rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      {user ? 'Ganti Akun / Admin' : 'Masuk / Admin Toko'}
                    </button>
                  )}

                  {user && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onLogout();
                      }}
                      className="flex items-center gap-1 px-3 py-2 border border-neutral-300 text-neutral-700 hover:bg-neutral-100 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Keluar
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Mobile Bottom Thumb-Zone Navigation Bar (<= 56px tall so top + bottom <= 15% of 844px) */}
      <nav
        aria-label="Navigasi Mobile"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[56px] bg-[#141414]/95 backdrop-blur-md border-t border-white/10 grid grid-cols-5 items-center px-1"
      >
        <button
          type="button"
          onClick={() => handleLinkClick('home', 'beranda')}
          className={`flex flex-col items-center justify-center h-full text-[10px] font-medium transition-colors cursor-pointer ${
            activeView === 'home' ? 'text-[#f7f1e1]' : 'text-neutral-400'
          }`}
        >
          <Home className="w-4 h-4 mb-0.5" />
          <span>Beranda</span>
        </button>

        <button
          type="button"
          onClick={() => handleLinkClick('products')}
          className={`flex flex-col items-center justify-center h-full text-[10px] font-medium transition-colors cursor-pointer ${
            activeView === 'products' ? 'text-[#f7f1e1]' : 'text-neutral-400'
          }`}
        >
          <Package className="w-4 h-4 mb-0.5" />
          <span>Produk</span>
        </button>

        <button
          type="button"
          onClick={onOpenCart}
          className="relative flex flex-col items-center justify-center h-full text-[10px] font-medium text-neutral-300 cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4 mb-0.5" />
          <span>Keranjang</span>
          {cartCount > 0 && (
            <span className="absolute top-1.5 right-3 min-w-[15px] h-[15px] px-1 rounded-full bg-[#f7f1e1] text-[#141414] text-[9px] font-bold flex items-center justify-center tabular-nums">
              {cartCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenNotifications}
          className="relative flex flex-col items-center justify-center h-full text-[10px] font-medium text-neutral-300 cursor-pointer"
        >
          <Bell className="w-4 h-4 mb-0.5" />
          <span>Notif</span>
          {unreadNotifications > 0 && (
            <span className="absolute top-1.5 right-3 min-w-[15px] h-[15px] px-1 rounded-full bg-emerald-400 text-[#141414] text-[9px] font-bold flex items-center justify-center tabular-nums">
              {unreadNotifications}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            if (user?.role === 'admin') {
              handleLinkClick('dashboard');
            } else if (user) {
              onOpenOrders();
            } else {
              onOpenAuth();
            }
          }}
          className={`flex flex-col items-center justify-center h-full text-[10px] font-medium transition-colors cursor-pointer ${
            activeView === 'dashboard' ? 'text-[#f7f1e1]' : 'text-neutral-400'
          }`}
        >
          {user?.role === 'admin' ? (
            <LayoutDashboard className="w-4 h-4 mb-0.5" />
          ) : (
            <User className="w-4 h-4 mb-0.5" />
          )}
          <span>{user?.role === 'admin' ? 'Kelola' : user ? 'Pesanan' : 'Masuk'}</span>
        </button>
      </nav>
    </>
  );
};
