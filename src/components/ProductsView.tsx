import React, { useMemo, useState } from 'react';
import { Search, ShoppingBag, SlidersHorizontal, Star, X } from 'lucide-react';
import type { Product } from '../types/ezzic';
import { formatIDR, normalizeRating } from '../utils/commerce';

interface ProductsViewProps {
  products: Product[];
  selectedCategory: Product['category'] | 'Semua';
  onCategoryChange: (category: Product['category'] | 'Semua') => void;
  selectedProduct: Product | null;
  onSelectProduct: (product: Product | null) => void;
  onAddToCart: (
    product: Product,
    size: string,
    colorName: string,
    colorHex: string,
    quantity: number
  ) => void;
  onRateProduct?: (productId: string, stars: number) => void;
}

const CATEGORIES: Array<Product['category'] | 'Semua'> = [
  'Semua',
  'Fasion',
  'Gamis Arab',
  'Kurta',
  'Aksesoris',
];

export const ProductsView: React.FC<ProductsViewProps> = ({
  products,
  selectedCategory,
  onCategoryChange,
  selectedProduct,
  onSelectProduct,
  onAddToCart,
  onRateProduct,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');
  const [activeFilters, setActiveFilters] = useState<Record<string, string>>({});

  // Product detail modal local state
  const [detailSize, setDetailSize] = useState<string>('');
  const [detailColorIdx, setDetailColorIdx] = useState<number>(0);
  const [detailQty, setDetailQty] = useState<number>(1);

  const openProductModal = (product: Product) => {
    setDetailSize(product.sizes[0] ?? 'L');
    setDetailColorIdx(0);
    setDetailQty(1);
    onSelectProduct(product);
  };

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (!p.active) return false;
      if (selectedCategory !== 'Semua' && p.category !== selectedCategory) return false;
      if (
        query &&
        !p.name.toLowerCase().includes(query) &&
        !p.category.toLowerCase().includes(query) &&
        !p.sku.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [products, selectedCategory, searchQuery, sortBy]);

  return (
    <section className="min-h-screen bg-[#1d1d1d] pt-24 sm:pt-32 pb-28 px-4 sm:px-8 lg:px-12">
      <div className="max-w-[1280px] mx-auto">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6 mb-8">
          <div>
            <p className="text-xs font-semibold text-[#f7f1e1] mb-1">
              Katalog Resmi · EZZIC Moslem Wear
            </p>
            <h1 className="font-display text-3xl sm:text-4xl text-white tracking-tight">
              Koleksi Busana Muslim Modern
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-neutral-400 tabular-nums">
            Menampilkan {filteredProducts.length} produk tersedia
          </p>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#141414] border border-white/10 rounded-lg">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => onCategoryChange(cat)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-white text-[#111111]'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari koko, gamis, kurta..."
                aria-label="Cari produk"
                className="w-full h-10 pl-9 pr-3 bg-[#141414] border border-white/15 rounded-lg text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#f7f1e1]"
              />
            </div>

            <div className="relative flex items-center">
              <SlidersHorizontal className="w-4 h-4 text-neutral-400 absolute left-3 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                aria-label="Urutkan produk"
                className="h-10 pl-9 pr-8 bg-[#141414] border border-white/15 rounded-lg text-xs font-medium text-white focus:outline-none focus:border-[#f7f1e1]"
              >
                <option value="featured">Urutan Pilihan</option>
                <option value="price-asc">Harga Terendah</option>
                <option value="price-desc">Harga Tertinggi</option>
              </select>
            </div>
          </div>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="py-20 text-center border border-white/10 bg-[#141414] rounded-xl">
            <p className="text-base font-semibold text-white mb-2">
              Produk tidak ditemukan
            </p>
            <p className="text-sm text-neutral-400 mb-6">
              Coba ubah kata kunci pencarian atau pilih kategori lain.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                onCategoryChange('Semua');
              }}
              className="px-4 py-2 bg-white text-[#111111] text-xs font-bold rounded-lg cursor-pointer"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredProducts.map((product) => {
              const outOfStock = product.stock <= 0;
              const currentFilter = activeFilters[product.id] ?? product.colors[0]?.filter ?? 'none';

              return (
                <article
                  key={product.id}
                  className="group bg-[#141414] border border-white/10 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div>
                    {/* Product Image Area */}
                    <div className="relative aspect-[4/5] w-full bg-[#e6e6e6] overflow-hidden">
                      <button
                        type="button"
                        onClick={() => openProductModal(product)}
                        className="w-full h-full block cursor-pointer"
                        aria-label={`Detail ${product.name}`}
                      >
                        <img
                          src={product.image}
                          alt={product.name}
                          referrerPolicy="no-referrer"
                          style={{ filter: currentFilter }}
                          className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                        />
                      </button>

                      {/* Color Swatches */}
                      <div className="absolute bottom-3 left-3 z-10 flex items-center gap-1.5 bg-white/85 backdrop-blur-sm px-2 py-1 rounded-full">
                        {product.colors.map((color) => (
                          <button
                            key={color.name}
                            type="button"
                            onClick={() =>
                              setActiveFilters((prev) => ({
                                ...prev,
                                [product.id]: color.filter,
                              }))
                            }
                            aria-label={`${product.name} warna ${color.name}`}
                            style={{ backgroundColor: color.hex }}
                            className="w-3.5 h-3.5 rounded-full ring-1 ring-black/25 hover:scale-110 transition cursor-pointer"
                          />
                        ))}
                      </div>
                    </div>

                    {/* Product Info */}
                    <div className="p-4">
                      <div className="flex items-center gap-1.5 text-[11px] text-neutral-400 mb-1">
                        <span>{product.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {outOfStock ? 'Stok Habis' : `Stok ${product.stock}`}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openProductModal(product)}
                        className="text-left w-full cursor-pointer"
                      >
                        <h3 className="text-sm font-bold text-white group-hover:text-[#f7f1e1] transition-colors line-clamp-1">
                          {product.name}
                        </h3>
                      </button>

                      {/* 5-Star Rating */}
                      {(() => {
                        const ratingVal = normalizeRating(product.rating);
                        const filledCount = Math.round(ratingVal);
                        return (
                          <div
                            className="flex items-center gap-1.5 mt-1.5"
                            aria-label={`Rating ${ratingVal} dari 5 bintang`}
                          >
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3, 4, 5].map((starIdx) => (
                                <Star
                                  key={starIdx}
                                  className={`w-3.5 h-3.5 ${
                                    starIdx <= filledCount
                                      ? 'fill-[#f5b942] text-[#f5b942]'
                                      : 'text-neutral-600'
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="text-[11px] font-semibold text-neutral-300 tabular-nums">
                              {ratingVal.toFixed(1)}
                              {typeof product.reviewCount === 'number' &&
                                ` (${product.reviewCount})`}
                            </span>
                          </div>
                        );
                      })()}

                      <p className="text-sm font-bold text-[#f7f1e1] mt-1.5 tabular-nums">
                        {formatIDR(product.price)}
                      </p>
                    </div>
                  </div>

                  {/* Card Footer Action */}
                  <div className="px-4 pb-4 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={() =>
                        onAddToCart(
                          product,
                          product.sizes[0] ?? 'L',
                          product.colors[0]?.name ?? 'Signature',
                          product.colors[0]?.hex ?? '#181818',
                          1
                        )
                      }
                      className="flex-1 h-10 bg-white hover:bg-[#f7f1e1] disabled:bg-neutral-700 disabled:text-neutral-400 text-[#111111] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>{outOfStock ? 'Habis' : 'Tambah ke Keranjang'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openProductModal(product)}
                      className="h-10 px-3 border border-white/15 hover:border-white/40 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Detail
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Product Detail Modal */}
      {selectedProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedProduct.name}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-[#141414] border border-white/15 w-full max-w-3xl max-h-[90vh] overflow-y-auto grid grid-cols-1 md:grid-cols-2 shadow-2xl">
            <div className="relative aspect-[4/5] md:aspect-auto md:h-full bg-[#e6e6e6]">
              <img
                src={selectedProduct.image}
                alt={selectedProduct.name}
                referrerPolicy="no-referrer"
                style={{ filter: selectedProduct.colors[detailColorIdx]?.filter ?? 'none' }}
                className="w-full h-full object-cover object-top"
              />
            </div>

            <div className="p-6 sm:p-7 flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#f7f1e1] font-semibold mb-1">
                      {selectedProduct.category} · {selectedProduct.sku}
                    </p>
                    <h2 className="text-xl sm:text-2xl font-bold text-white leading-tight">
                      {selectedProduct.name}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectProduct(null)}
                    aria-label="Tutup detail produk"
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center text-neutral-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((starIdx) => {
                      const activeStars = Math.round(normalizeRating(selectedProduct.rating));
                      return (
                        <button
                          key={starIdx}
                          type="button"
                          onClick={() => onRateProduct?.(selectedProduct.id, starIdx)}
                          aria-label={`Beri rating ${starIdx} bintang`}
                          className="p-0.5 cursor-pointer hover:scale-110 transition-transform"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              starIdx <= activeStars
                                ? 'fill-[#f5b942] text-[#f5b942]'
                                : 'text-neutral-600'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-xs text-neutral-300 tabular-nums">
                    {normalizeRating(selectedProduct.rating).toFixed(1)} / 5.0 (
                    {selectedProduct.reviewCount ?? 20} ulasan)
                  </span>
                </div>

                <p className="text-2xl font-bold text-[#f7f1e1] mt-3 tabular-nums">
                  {formatIDR(selectedProduct.price)}
                </p>

                <p className="text-sm text-neutral-300 leading-relaxed mt-4">
                  {selectedProduct.description}
                </p>

                {/* Color Selection */}
                <div className="mt-5">
                  <p className="text-xs font-semibold text-neutral-300 mb-2">
                    Warna: {selectedProduct.colors[detailColorIdx]?.name ?? 'Default'}
                  </p>
                  <div className="flex items-center gap-2.5">
                    {selectedProduct.colors.map((c, idx) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => setDetailColorIdx(idx)}
                        aria-label={`Pilih warna ${c.name}`}
                        style={{ backgroundColor: c.hex }}
                        className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${
                          detailColorIdx === idx
                            ? 'ring-2 ring-white ring-offset-2 ring-offset-[#141414] scale-110'
                            : 'ring-1 ring-white/30'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Size Selection */}
                <div className="mt-5">
                  <p className="text-xs font-semibold text-neutral-300 mb-2">Ukuran</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedProduct.sizes.map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setDetailSize(size)}
                        className={`min-w-[44px] h-10 px-3 text-xs font-bold border transition-colors cursor-pointer ${
                          detailSize === size
                            ? 'bg-white text-[#111111] border-white'
                            : 'bg-transparent text-white border-white/20 hover:border-white/50'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quantity */}
                <div className="mt-5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-neutral-300">
                    Jumlah (Stok: <span className="tabular-nums">{selectedProduct.stock}</span>)
                  </span>
                  <div className="flex items-center border border-white/20">
                    <button
                      type="button"
                      onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                      aria-label="Kurangi jumlah"
                      className="w-10 h-10 text-white hover:bg-white/10 cursor-pointer"
                    >
                      −
                    </button>
                    <span className="w-10 text-center text-sm font-bold tabular-nums">
                      {detailQty}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDetailQty((q) => Math.min(Math.max(1, selectedProduct.stock), q + 1))
                      }
                      aria-label="Tambah jumlah"
                      className="w-10 h-10 text-white hover:bg-white/10 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={selectedProduct.stock <= 0}
                onClick={() => {
                  const chosenColor = selectedProduct.colors[detailColorIdx] ?? {
                    name: 'Signature',
                    hex: '#181818',
                  };
                  onAddToCart(
                    selectedProduct,
                    detailSize || selectedProduct.sizes[0] || 'L',
                    chosenColor.name,
                    chosenColor.hex,
                    detailQty
                  );
                  onSelectProduct(null);
                }}
                className="w-full h-12 bg-white hover:bg-[#f7f1e1] disabled:bg-neutral-700 disabled:text-neutral-400 text-[#111111] text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>
                  {selectedProduct.stock <= 0
                    ? 'Stok Habis'
                    : `Tambah ke Keranjang · ${formatIDR(selectedProduct.price * detailQty)}`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
