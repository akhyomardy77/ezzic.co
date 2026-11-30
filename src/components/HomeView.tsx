import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Camera } from 'lucide-react';
import type { HeroSlide, Product } from '../types/ezzic';
import { formatIDR } from '../utils/commerce';

interface HomeViewProps {
  slides: HeroSlide[];
  products: Product[];
  isAdmin: boolean;
  onSelectCategory: (category: Product['category'] | 'Semua') => void;
  onSelectProduct: (product: Product) => void;
  onUpdateSlideImage: (slideId: string, field: 'desktopImage' | 'mobileImage', dataUrl: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  slides,
  products,
  isAdmin,
  onSelectCategory,
  onSelectProduct,
  onUpdateSlideImage,
}) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [cardFilters, setCardFilters] = useState<Record<string, string>>({});
  const touchStartX = useRef(0);
  const flightSvgRef = useRef<SVGSVGElement | null>(null);
  const flightPathRef = useRef<SVGPathElement | null>(null);
  const paperPlaneRef = useRef<HTMLDivElement | null>(null);

  const totalSlides = Math.max(1, slides.length);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % totalSlides);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [totalSlides]);

  useEffect(() => {
    const updatePaperPlanePosition = () => {
      const flightPath = flightPathRef.current;
      const flightSvg = flightSvgRef.current;
      const paperPlane = paperPlaneRef.current;
      if (!flightPath || !flightSvg || !paperPlane) return;

      const totalLength = flightPath.getTotalLength();
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const scrollProgress =
        docHeight > 0 ? Math.min(Math.max(window.scrollY / docHeight, 0), 1) : 0;

      const currentDistance = scrollProgress * totalLength;
      const point = flightPath.getPointAtLength(currentDistance);

      const delta = 2;
      const p1 = flightPath.getPointAtLength(Math.max(0, currentDistance - delta));
      const p2 = flightPath.getPointAtLength(Math.min(totalLength, currentDistance + delta));

      const svgRect = flightSvg.getBoundingClientRect();
      const scaleX = svgRect.width / 1000;
      const scaleY = svgRect.height / 2200;

      const screenX = svgRect.left + point.x * scaleX;
      const screenY = svgRect.top + point.y * scaleY;

      const dx = (p2.x - p1.x) * scaleX;
      const dy = (p2.y - p1.y) * scaleY;
      const angleDeg = Math.atan2(dy, dx) * (180 / Math.PI);

      paperPlane.style.transform = `translate3d(${screenX}px, ${screenY}px, 0) rotate(${angleDeg}deg)`;
    };

    const rafUpdate = () => window.requestAnimationFrame(updatePaperPlanePosition);
    window.addEventListener('scroll', rafUpdate, { passive: true });
    window.addEventListener('resize', rafUpdate);
    updatePaperPlanePosition();

    return () => {
      window.removeEventListener('scroll', rafUpdate);
      window.removeEventListener('resize', rafUpdate);
    };
  }, []);

  const handleSlideUpload = (
    slideId: string,
    field: 'desktopImage' | 'mobileImage',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result;
      if (typeof dataUrl === 'string') {
        onUpdateSlideImage(slideId, field, dataUrl);
      }
    };
    reader.readAsDataURL(file);
  };

  const fasionProd =
    products.find((p) => p.featuredSlot === 'fasion') ??
    products.find((p) => p.category === 'Fasion') ??
    products[0];
  const gamisLeftProd =
    products.find((p) => p.featuredSlot === 'gamis-left') ??
    products.find((p) => p.category === 'Gamis Arab') ??
    products[1] ??
    products[0];
  const gamisRightProd =
    products.find((p) => p.featuredSlot === 'gamis-right') ??
    products.filter((p) => p.category === 'Gamis Arab')[1] ??
    products[2] ??
    products[0];

  return (
    <div id="page-container" className="relative w-full min-h-screen bg-[#1d1d1d] overflow-hidden">
      {/* =========================================================
           HERO SECTION (FULL-WIDTH IMAGE SLIDER: PRESERVED FROM home.html)
      ========================================================== */}
      <section
        id="beranda"
        className="relative w-full h-[540px] sm:h-[600px] md:h-[690px] pt-[76px] sm:pt-[104px] bg-[#141414] overflow-hidden select-none group"
        onTouchStart={(e) => {
          touchStartX.current = e.changedTouches[0].screenX;
        }}
        onTouchEnd={(e) => {
          const touchEndX = e.changedTouches[0].screenX;
          if (touchStartX.current - touchEndX > 45) {
            setCurrentSlide((prev) => (prev + 1) % totalSlides);
          } else if (touchEndX - touchStartX.current > 45) {
            setCurrentSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
          }
        }}
      >
        <div
          id="hero-slider-track"
          className="flex w-full h-full transition-transform duration-700 ease-out"
          style={{ transform: `translateX(-${currentSlide * 100}%)` }}
        >
          {slides.map((slide, idx) => (
            <div
              key={slide.id}
              className="img-slot-wrapper relative w-full h-full flex-shrink-0 bg-[#141414]"
            >
              <picture className="w-full h-full block">
                <source media="(max-width: 767px)" srcSet={slide.mobileImage} />
                <img
                  src={slide.desktopImage}
                  alt={`EZZIC ${slide.title}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-[center_18%] brightness-[0.86] contrast-[1.08]"
                />
              </picture>
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/35 pointer-events-none" />

              {isAdmin && (
                <div className="img-upload-trigger absolute top-4 left-4 sm:left-6 z-30 flex flex-wrap items-center gap-2">
                  <label className="cursor-pointer bg-black/80 hover:bg-black text-white text-[10px] sm:text-[11px] font-semibold px-3 py-1.5 rounded border border-white/25 backdrop-blur-sm shadow-lg inline-flex items-center gap-1.5">
                    <Camera className="w-3 h-3" />
                    <span>Ganti Foto A (Laptop)</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleSlideUpload(slide.id, 'desktopImage', e)}
                    />
                  </label>
                  <label className="cursor-pointer bg-black/80 hover:bg-black text-white text-[10px] sm:text-[11px] font-semibold px-3 py-1.5 rounded border border-white/25 backdrop-blur-sm shadow-lg inline-flex items-center gap-1.5">
                    <Camera className="w-3 h-3" />
                    <span>Ganti Foto B (HP) #{idx + 1}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleSlideUpload(slide.id, 'mobileImage', e)}
                    />
                  </label>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Center Typography Overlay Preserved Exactly from home.html */}
        <div className="absolute inset-x-0 top-[76px] sm:top-[104px] bottom-0 z-20 flex flex-col items-center justify-center pointer-events-none px-4 text-center">
          <span className="font-display italic font-black text-[16px] sm:text-[23px] md:text-[26px] tracking-wider text-white/90 uppercase mb-1 drop-shadow">
            EZZIC
          </span>
          <div className="relative inline-block">
            <h1 className="font-display text-[32px] sm:text-[54px] md:text-[68px] lg:text-[78px] text-white tracking-[-0.03em] leading-[0.95] drop-shadow-[0_4px_18px_rgba(0,0,0,0.65)]">
              Moslem Wear
            </h1>
            <span className="font-script leading-none text-[38px] sm:text-[60px] md:text-[76px] lg:text-[88px] text-[#f5efe0] absolute -bottom-[28px] sm:-bottom-[44px] md:-bottom-[54px] left-[28px] sm:left-[48px] md:left-[64px] -rotate-[4deg] drop-shadow-[0_3px_12px_rgba(0,0,0,0.8)]">
              Style
            </span>
          </div>

          <button
            type="button"
            onClick={() => onSelectCategory('Semua')}
            className="pointer-events-auto mt-14 sm:mt-20 inline-flex items-center gap-2 px-5 py-2.5 bg-white text-[#111111] hover:bg-[#f7f1e1] text-xs font-bold tracking-wide transition-colors shadow-xl cursor-pointer whitespace-nowrap"
          >
            <span>Jelajahi Koleksi</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Left / Right Arrow Buttons */}
        <button
          id="prev-slide"
          type="button"
          onClick={() => setCurrentSlide((prev) => (prev - 1 + totalSlides) % totalSlides)}
          aria-label="Slide Sebelumnya"
          className="absolute left-3 sm:left-8 top-[72%] sm:top-[56%] -translate-y-1/2 z-30 w-10 h-10 sm:w-12 sm:h-12 bg-black/45 hover:bg-white text-white hover:text-black border border-white/25 backdrop-blur-sm flex items-center justify-center transition-all duration-300 cursor-pointer"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <button
          id="next-slide"
          type="button"
          onClick={() => setCurrentSlide((prev) => (prev + 1) % totalSlides)}
          aria-label="Slide Berikutnya"
          className="absolute right-3 sm:right-8 top-[72%] sm:top-[56%] -translate-y-1/2 z-30 w-10 h-10 sm:w-12 sm:h-12 bg-black/45 hover:bg-white text-white hover:text-black border border-white/25 backdrop-blur-sm flex items-center justify-center transition-all duration-300 cursor-pointer"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>

        {/* Bottom Indicator Dots */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2.5">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setCurrentSlide(idx)}
              aria-label={`Slide ${idx + 1}`}
              className={`h-1.5 transition-all duration-300 cursor-pointer ${
                idx === currentSlide ? 'w-8 bg-white' : 'w-4 bg-white/40 hover:bg-white/75'
              }`}
            />
          ))}
        </div>
      </section>

      {/* =========================================================
           DIAGONAL STRIPED DIVIDER BAR (PRESERVED)
      ========================================================== */}
      <div className="striped-divider relative z-20" />

      {/* =========================================================
           SVG CURVED DASHED PATH + SCROLL-FOLLOWING PAPER AIRPLANE
      ========================================================== */}
      <div id="flight-layer" className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        <svg
          ref={flightSvgRef}
          id="flight-svg"
          className="w-full h-full"
          viewBox="0 0 1000 2200"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            ref={flightPathRef}
            id="flight-path"
            d="M 730 220
               C 890 310, 910 490, 620 570
               C 340 645, 70 720, 75 860
               C 80 1010, 340 1110, 580 1190
               C 820 1270, 900 1390, 835 1480
               C 765 1575, 510 1550, 330 1615
               C 220 1655, 210 1720, 212 1765"
            fill="none"
            stroke="rgba(255, 255, 255, 0.72)"
            strokeWidth="2.4"
            strokeDasharray="7 8"
            strokeLinecap="round"
          />
        </svg>

        <div
          ref={paperPlaneRef}
          id="paper-plane"
          className="fixed top-0 left-0 z-30 pointer-events-none will-change-transform drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)]"
          style={{ width: '30px', height: '30px', marginLeft: '-15px', marginTop: '-15px' }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 32 32" fill="none" className="w-full h-full">
            <path d="M30 16L4 4L9.5 16L4 28L30 16Z" fill="#ffffff" />
            <path d="M9.5 16L30 16L6.5 22.5L9.5 16Z" fill="#cfd6df" />
            <path d="M9.5 16L30 16" stroke="#8f98a3" strokeWidth="0.9" />
          </svg>
        </div>
      </div>

      {/* =========================================================
           SECTION: AKSES CEPAT (PRESERVED ASYMMETRIC BENTO GRID)
      ========================================================== */}
      <section
        id="akses-cepat"
        className="relative z-20 max-w-[780px] mx-auto px-5 sm:px-8 pt-10 sm:pt-12 pb-16"
      >
        <h2 className="text-center text-white text-[13px] sm:text-[15px] font-extrabold tracking-wide mb-7 sm:mb-9">
          Akses Cepat
        </h2>

        <div className="relative grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          {/* Left Column: Two Stacked Square Cards */}
          <div className="flex flex-col gap-4 sm:gap-5">
            {/* Card 1: Fasion */}
            {fasionProd && (
              <article className="img-slot-wrapper card-bottom-fade group relative aspect-square w-full bg-[#e6e6e6] shadow-xl">
                <button
                  type="button"
                  onClick={() => onSelectCategory('Fasion')}
                  aria-label="Lihat Koleksi Fasion"
                  className="w-full h-full block cursor-pointer text-left"
                >
                  <img
                    id="card-fasion-img"
                    src={fasionProd.image}
                    alt={fasionProd.name}
                    referrerPolicy="no-referrer"
                    style={{ filter: cardFilters['fasion'] ?? 'none' }}
                    className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                  />
                </button>
                <div className="absolute bottom-7 left-5 z-10 pointer-events-auto">
                  <button
                    type="button"
                    onClick={() => onSelectCategory('Fasion')}
                    className="text-left cursor-pointer"
                  >
                    <h3 className="text-[#181818] text-[18px] sm:text-[20px] font-black tracking-tight leading-none mb-1">
                      Fasion
                    </h3>
                    <p className="text-[#4a4a4a] text-[11px] font-semibold mb-2 tabular-nums">
                      Mulai {formatIDR(fasionProd.price)}
                    </p>
                  </button>
                  <div className="flex items-center gap-2">
                    {fasionProd.colors.map((color) => (
                      <button
                        key={color.name}
                        type="button"
                        onClick={() =>
                          setCardFilters((prev) => ({ ...prev, fasion: color.filter }))
                        }
                        aria-label={`Warna ${color.name}`}
                        style={{ backgroundColor: color.hex }}
                        className="swatch-btn w-4 h-4 rounded-full ring-2 ring-black/20 hover:scale-110 transition cursor-pointer"
                      />
                    ))}
                  </div>
                </div>
              </article>
            )}

            {/* Card 2: Gamis Arab (Bottom Left) */}
            {gamisLeftProd && (
              <article className="img-slot-wrapper card-bottom-fade group relative aspect-square w-full bg-[#e6e6e6] shadow-xl">
                <button
                  type="button"
                  onClick={() => onSelectProduct(gamisLeftProd)}
                  aria-label={`Lihat ${gamisLeftProd.name}`}
                  className="w-full h-full block cursor-pointer text-left"
                >
                  <img
                    id="card-gamis-left-img"
                    src={gamisLeftProd.image}
                    alt={gamisLeftProd.name}
                    referrerPolicy="no-referrer"
                    style={{ filter: cardFilters['gamis-left'] ?? 'none' }}
                    className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                  />
                </button>
                <div className="absolute bottom-7 left-5 z-10 pointer-events-auto">
                  <button
                    type="button"
                    onClick={() => onSelectProduct(gamisLeftProd)}
                    className="text-left cursor-pointer"
                  >
                    <h3 className="text-[#181818] text-[18px] sm:text-[20px] font-black tracking-tight leading-none mb-1">
                      Gamis Arab
                    </h3>
                    <p className="text-[#4a4a4a] text-[11px] font-semibold mb-2 tabular-nums">
                      {formatIDR(gamisLeftProd.price)}
                    </p>
                  </button>
                  <div className="flex items-center gap-2">
                    {gamisLeftProd.colors.map((color) => (
                      <button
                        key={color.name}
                        type="button"
                        onClick={() =>
                          setCardFilters((prev) => ({ ...prev, 'gamis-left': color.filter }))
                        }
                        aria-label={`Warna ${color.name}`}
                        style={{ backgroundColor: color.hex }}
                        className="swatch-btn w-4 h-4 rounded-full ring-2 ring-black/20 hover:scale-110 transition cursor-pointer"
                      />
                    ))}
                  </div>
                </div>
              </article>
            )}
          </div>

          {/* Right Column: Tall Full-Height Card (Gamis Arab) */}
          {gamisRightProd && (
            <article className="img-slot-wrapper card-bottom-fade group relative min-h-[420px] sm:h-full w-full bg-[#dcdcdc] shadow-xl">
              <button
                type="button"
                onClick={() => onSelectProduct(gamisRightProd)}
                aria-label={`Lihat ${gamisRightProd.name}`}
                className="w-full h-full block cursor-pointer text-left"
              >
                <img
                  id="card-gamis-right-img"
                  src={gamisRightProd.image}
                  alt={gamisRightProd.name}
                  referrerPolicy="no-referrer"
                  style={{ filter: cardFilters['gamis-right'] ?? 'none' }}
                  className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                />
              </button>
              <div className="absolute bottom-7 left-5 z-10 pointer-events-auto">
                <button
                  type="button"
                  onClick={() => onSelectProduct(gamisRightProd)}
                  className="text-left cursor-pointer"
                >
                  <h3 className="text-[#181818] text-[18px] sm:text-[20px] font-black tracking-tight leading-none mb-1">
                    Gamis Arab
                  </h3>
                  <p className="text-[#4a4a4a] text-[11px] font-semibold mb-2 tabular-nums">
                    {formatIDR(gamisRightProd.price)}
                  </p>
                </button>
                <div className="flex items-center gap-2">
                  {gamisRightProd.colors.map((color) => (
                    <button
                      key={color.name}
                      type="button"
                      onClick={() =>
                        setCardFilters((prev) => ({ ...prev, 'gamis-right': color.filter }))
                      }
                      aria-label={`Warna ${color.name}`}
                      style={{ backgroundColor: color.hex }}
                      className="swatch-btn w-4 h-4 rounded-full ring-2 ring-black/25 hover:scale-110 transition cursor-pointer"
                    />
                  ))}
                </div>
              </div>
            </article>
          )}

          {/* Static Diagonal Striped Square #2 at Bottom Right Corner */}
          <div
            className="striped-square hidden sm:block absolute -bottom-11 -right-11 z-30 w-[92px] h-[92px] md:w-[106px] md:h-[106px]"
            aria-hidden="true"
          />
        </div>
      </section>

      {/* =========================================================
           SECTION: MENGAPA EZZIC? (PRESERVED MONO MOTIF + BRAND VALUE)
      ========================================================== */}
      <section
        id="mengapa-ezzic"
        className="relative z-20 max-w-[1180px] mx-auto px-5 sm:px-10 pt-10 sm:pt-14 pb-32 sm:pb-48"
      >
        <h2 className="text-center text-white text-[13px] sm:text-[15px] font-extrabold tracking-wide mb-10 sm:mb-12">
          Mengapa EZZIC?
        </h2>

        {/* Preserved Repeating Typographic Block */}
        <div className="font-mono-wide text-[10px] sm:text-[12px] md:text-[13.5px] leading-[1.45] tracking-[0.06em] text-white/90 break-all select-none mb-12">
          <p>
            Mengapa EZZIC?Mengapa EZZIC?%wQWEwateQWrMengapa EZZIC?Mengapa EZZIC?Mengapa EZZIC?
            Mengapa EZZIC?Mengapa EZZIC?Mengapa EZZIC?Mengapa EZZIC?Mengapa EZZIC?
            Mengapa EZZIC?Mengapa 12342513524328Lsfseyurseorgdarsog EZZIC?
            Mengapa EZZIC?Mengapasesegdht EZZIC?Mengapa EZZIC?Mengapa EZZIC?Mengapa EZZIC?
            Mengapa EZZICfsetshtjdyrswea?Mengapa EwerwerewZZIC?Menga
            pa<span className="inline-block w-[32%] sm:w-[44%]" />
            qwrwqqjngfdsaEZZIC?
          </p>
        </div>

        {/* Clean 3-Column Brand Trust Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-white/10 pt-10">
          <div>
            <p className="text-xs font-bold text-[#f7f1e1] mb-1.5">01. Material Premium Tropis</p>
            <p className="text-sm text-neutral-300 leading-relaxed">
              Katun Jepang, linen slub, dan kain anti-kusut yang sejuk untuk aktivitas ibadah maupun
              kerja sepanjang hari.
            </p>
          </div>
          <div>
            <p className="text-xs font-bold text-[#f7f1e1] mb-1.5">
              02. Pembayaran Otomatis Instan
            </p>
            <p className="text-sm text-neutral-300 leading-relaxed">
              Dukung QRIS, Virtual Account BCA &amp; Mandiri, serta E-Wallet dengan verifikasi
              tagihan otomatis tanpa tunggu konfirmasi manual.
            </p>
          </div>
          <div>
            <p className="text-xs font-bold text-[#f7f1e1] mb-1.5">
              03. Notifikasi Pesanan Real-Time
            </p>
            <p className="text-sm text-neutral-300 leading-relaxed">
              Pantau setiap tahap pesanan mulai dari pembayaran terverifikasi, pengemasan, hingga
              nomor resi pengiriman secara langsung.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
