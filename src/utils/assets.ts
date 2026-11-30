import hero1 from '../assets/images/ezzic_hero_1.png';
import hero2 from '../assets/images/ezzic_hero_2_1795907583716.jpg';
import hero3 from '../assets/images/ezzic_hero_3_1795907584401.jpg';
import prodFasionKoko from '../assets/images/product_fasion_koko_1795907585037.jpg';
import prodGamisBlack from '../assets/images/product_gamis_black_1795907584737.jpg';
import prodGamisWhite from '../assets/images/product_gamis_white_1795907586079.jpg';
import prodKurtaOlive from '../assets/images/product_kurta_olive_1795907585665.jpg';
import type { HeroSlide, Order, Product } from '../types/ezzic';

const ASSET_MAP: Record<string, string> = {
  '/src/assets/images/ezzic_hero_1.png': hero1,
  '/src/assets/images/ezzic_hero_2_1795907583716.jpg': hero2,
  '/src/assets/images/ezzic_hero_3_1795907584401.jpg': hero3,
  '/src/assets/images/product_fasion_koko_1795907585037.jpg': prodFasionKoko,
  '/src/assets/images/product_gamis_black_1795907584737.jpg': prodGamisBlack,
  '/src/assets/images/product_gamis_white_1795907586079.jpg': prodGamisWhite,
  '/src/assets/images/product_kurta_olive_1795907585665.jpg': prodKurtaOlive,
};

export function resolveAssetUrl(src: string): string {
  if (!src) return prodFasionKoko;
  return ASSET_MAP[src] ?? src;
}

export const FALLBACK_SLIDES: HeroSlide[] = [
  {
    id: 'slide-1',
    title: 'Koleksi Utama Moslem Wear',
    desktopImage: hero1,
    mobileImage: hero1,
  },
  {
    id: 'slide-2',
    title: 'Kurta & Koko Modern',
    desktopImage: hero2,
    mobileImage: hero2,
  },
  {
    id: 'slide-3',
    title: 'Gamis Arab Minimalis',
    desktopImage: hero3,
    mobileImage: hero3,
  },
];

export const FALLBACK_PRODUCTS: Product[] = [
  {
    id: 'prod-fasion-koko',
    sku: 'EZZ-FSN-001',
    name: 'Koko Modern Mandarin Slate',
    category: 'Fasion',
    price: 289_000,
    costPrice: 145_000,
    stock: 24,
    description:
      'Koko modern potongan clean-fit berbahan katun Jepang premium yang sejuk, ringan, dan rapi sepanjang hari.',
    image: prodFasionKoko,
    sizes: ['S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Abu Gelap', hex: '#3f4652', filter: 'grayscale(25%) contrast(1.05)' },
      { name: 'Krem', hex: '#f7efd2', filter: 'sepia(18%) brightness(1.06)' },
    ],
    active: true,
    rating: 4.9,
    reviewCount: 48,
    featuredSlot: 'fasion',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'prod-gamis-noir',
    sku: 'EZZ-GMS-002',
    name: 'Gamis Arab Noir Minimalis',
    category: 'Gamis Arab',
    price: 449_000,
    costPrice: 225_000,
    stock: 18,
    description:
      'Thobe gamis Arab potongan modern warna hitam pekat dengan kerah tegak tersembunyi dan bahan anti-kusut.',
    image: prodGamisBlack,
    sizes: ['M', 'L', 'XL', 'XXL'],
    colors: [
      { name: 'Hitam Pekat', hex: '#181818', filter: 'brightness(0.88) contrast(1.15)' },
      { name: 'Abu Tua', hex: '#595959', filter: 'grayscale(55%) brightness(1.05)' },
    ],
    active: true,
    rating: 5.0,
    reviewCount: 64,
    featuredSlot: 'gamis-left',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'prod-gamis-ivory',
    sku: 'EZZ-GMS-003',
    name: 'Gamis Arab Ivory Signature',
    category: 'Gamis Arab',
    price: 479_000,
    costPrice: 240_000,
    stock: 14,
    description:
      'Gamis Arab putih gading elegan dengan detail jahitan geometris halus di bagian plaket kerah.',
    image: prodGamisWhite,
    sizes: ['M', 'L', 'XL'],
    colors: [
      { name: 'Putih Gading', hex: '#f5f5f5', filter: 'brightness(1.06) contrast(1.02)' },
      { name: 'Hitam', hex: '#141414', filter: 'invert(0.88) hue-rotate(180deg) contrast(1.1)' },
    ],
    active: true,
    rating: 4.9,
    reviewCount: 39,
    featuredSlot: 'gamis-right',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'prod-kurta-olive',
    sku: 'EZZ-KRT-004',
    name: 'Kurta Linen Olive & Peci Set',
    category: 'Kurta',
    price: 359_000,
    costPrice: 180_000,
    stock: 4,
    description:
      'Setelan kurta dua-warna olive dan pasir berbahan linen slub lembut lengkap dengan peci rajut.',
    image: prodKurtaOlive,
    sizes: ['S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Olive Sand', hex: '#4a5340', filter: 'none' },
      { name: 'Charcoal', hex: '#262626', filter: 'grayscale(70%) brightness(0.95)' },
    ],
    active: true,
    rating: 4.8,
    reviewCount: 27,
    createdAt: new Date().toISOString(),
  },
];

export const FALLBACK_ORDERS: Order[] = [];
