import fs from 'node:fs';
import path from 'node:path';
import type {
  AppNotification,
  HeroSlide,
  Order,
  Product,
  UserRole,
} from '../src/types/ezzic.ts';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  passwordHash: string;
  createdAt: string;
}

export interface StoreData {
  users: StoredUser[];
  products: Product[];
  orders: Order[];
  notifications: AppNotification[];
  slides: HeroSlide[];
}

const DB_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, 'ezzic-db.json');

function createSeedSlides(): HeroSlide[] {
  return [
    {
      id: 'slide-1',
      title: 'Koleksi Utama Moslem Wear',
      desktopImage: '/src/assets/images/ezzic_hero_1.png',
      mobileImage: '/src/assets/images/ezzic_hero_1.png',
    },
    {
      id: 'slide-2',
      title: 'Kurta & Koko Modern',
      desktopImage: '/src/assets/images/ezzic_hero_2_1795907583716.jpg',
      mobileImage: '/src/assets/images/ezzic_hero_2_1795907583716.jpg',
    },
    {
      id: 'slide-3',
      title: 'Gamis Arab Minimalis',
      desktopImage: '/src/assets/images/ezzic_hero_3_1795907584401.jpg',
      mobileImage: '/src/assets/images/ezzic_hero_3_1795907584401.jpg',
    },
  ];
}

function createSeedProducts(): Product[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'prod-fasion-koko',
      sku: 'EZZ-FSN-001',
      name: 'Koko Modern Mandarin Slate',
      category: 'Fasion',
      price: 289_000,
      costPrice: 145_000,
      stock: 24,
      description:
        'Koko modern potongan clean-fit berbahan katun Jepang premium yang sejuk, ringan, dan rapi sepanjang hari untuk kerja maupun acara formal.',
      image: '/src/assets/images/product_fasion_koko_1795907585037.jpg',
      sizes: ['S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Abu Gelap', hex: '#3f4652', filter: 'grayscale(25%) contrast(1.05)' },
        { name: 'Krem', hex: '#f7efd2', filter: 'sepia(18%) brightness(1.06)' },
      ],
      active: true,
      rating: 4.9,
      reviewCount: 48,
      featuredSlot: 'fasion',
      createdAt: now,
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
        'Thobe gamis Arab potongan modern warna hitam pekat dengan kerah tegak tersembunyi, saku samping simetris, dan bahan anti-kusut.',
      image: '/src/assets/images/product_gamis_black_1795907584737.jpg',
      sizes: ['M', 'L', 'XL', 'XXL'],
      colors: [
        { name: 'Hitam Pekat', hex: '#181818', filter: 'brightness(0.88) contrast(1.15)' },
        { name: 'Abu Tua', hex: '#595959', filter: 'grayscale(55%) brightness(1.05)' },
      ],
      active: true,
      rating: 5.0,
      reviewCount: 64,
      featuredSlot: 'gamis-left',
      createdAt: now,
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
        'Gamis Arab putih gading elegan dengan detail jahitan geometris halus di bagian plaket kerah. Nyaman untuk ibadah dan momen spesial.',
      image: '/src/assets/images/product_gamis_white_1795907586079.jpg',
      sizes: ['M', 'L', 'XL'],
      colors: [
        { name: 'Putih Gading', hex: '#f5f5f5', filter: 'brightness(1.06) contrast(1.02)' },
        { name: 'Hitam', hex: '#141414', filter: 'invert(0.88) hue-rotate(180deg) contrast(1.1)' },
      ],
      active: true,
      rating: 4.9,
      reviewCount: 39,
      featuredSlot: 'gamis-right',
      createdAt: now,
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
        'Setelan kurta dua-warna olive dan pasir berbahan linen slub lembut, hadir lengkap dengan peci rajut minimalis.',
      image: '/src/assets/images/product_kurta_olive_1795907585665.jpg',
      sizes: ['S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Olive Sand', hex: '#4a5340', filter: 'none' },
        { name: 'Charcoal', hex: '#262626', filter: 'grayscale(70%) brightness(0.95)' },
      ],
      active: true,
      rating: 4.8,
      reviewCount: 27,
      createdAt: now,
    },
    {
      id: 'prod-kurta-architect',
      sku: 'EZZ-KRT-005',
      name: 'Kurta Asimetris Concrete',
      category: 'Kurta',
      price: 389_000,
      costPrice: 195_000,
      stock: 11,
      description:
        'Kurta panjang potongan asimetris bergaya modest streetwear untuk tampilan harian yang tegas namun tetap syari.',
      image: '/src/assets/images/ezzic_hero_2_1795907583716.jpg',
      sizes: ['M', 'L', 'XL'],
      colors: [
        { name: 'Graphite', hex: '#383a3f', filter: 'none' },
        { name: 'Sand', hex: '#d8ceb8', filter: 'sepia(22%) brightness(1.08)' },
      ],
      active: true,
      rating: 4.8,
      reviewCount: 19,
      createdAt: now,
    },
    {
      id: 'prod-thobe-sand',
      sku: 'EZZ-GMS-006',
      name: 'Thobe Linen Cream Dusk',
      category: 'Gamis Arab',
      price: 519_000,
      costPrice: 265_000,
      stock: 3,
      description:
        'Jubah thobe linen berstruktur ringan dengan warna krem hangat dan manset kancing minimalis untuk kenyamanan tropis.',
      image: '/src/assets/images/ezzic_hero_3_1795907584401.jpg',
      sizes: ['M', 'L', 'XL'],
      colors: [
        { name: 'Cream Linen', hex: '#ebe3cf', filter: 'none' },
        { name: 'Espresso', hex: '#3b3026', filter: 'brightness(0.75) contrast(1.15)' },
      ],
      active: true,
      rating: 4.9,
      reviewCount: 31,
      createdAt: now,
    },
    {
      id: 'prod-peci-rajut',
      sku: 'EZZ-AKS-007',
      name: 'Peci Woven Breathable Onyx',
      category: 'Aksesoris',
      price: 89_000,
      costPrice: 35_000,
      stock: 36,
      description:
        'Peci tenun berpori dengan konstruksi kokoh yang menjaga sirkulasi udara tetap sejuk dan nyaman dipakai seharian.',
      image: '/src/assets/images/product_kurta_olive_1795907585665.jpg',
      sizes: ['All Size'],
      colors: [
        { name: 'Onyx', hex: '#141414', filter: 'contrast(1.15)' },
        { name: 'Olive', hex: '#4f5945', filter: 'sepia(15%)' },
      ],
      active: true,
      rating: 4.7,
      reviewCount: 53,
      createdAt: now,
    },
    {
      id: 'prod-koko-essential',
      sku: 'EZZ-FSN-008',
      name: 'Koko Oversized Monochrome',
      category: 'Fasion',
      price: 319_000,
      costPrice: 160_000,
      stock: 15,
      description:
        'Koko kasual berlengan panjang dengan saku tersembunyi dan siluet modern untuk dipadukan dengan celana chino maupun denim.',
      image: '/src/assets/images/ezzic_hero_1.png',
      sizes: ['S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Obsidian', hex: '#1d1d1d', filter: 'none' },
        { name: 'Stone', hex: '#d4d0c5', filter: 'brightness(1.12)' },
      ],
      active: true,
      rating: 4.9,
      reviewCount: 22,
      createdAt: now,
    },
  ];
}

function daysAgoIso(daysAgo: number, hourOffset: number = 10): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hourOffset, 20, 0, 0);
  return d.toISOString();
}

function createSeedOrders(): Order[] {
  const specs: Array<{
    daysAgo: number;
    idx: number;
    customerName: string;
    city: string;
    productId: string;
    productName: string;
    category: Product['category'];
    unitPrice: number;
    qty: number;
    method: Order['paymentMethod'];
    status: Order['status'];
  }> = [
    {
      daysAgo: 6,
      idx: 1,
      customerName: 'Fauzan Pratama',
      city: 'Jakarta Selatan',
      productId: 'prod-gamis-noir',
      productName: 'Gamis Arab Noir Minimalis',
      category: 'Gamis Arab',
      unitPrice: 449_000,
      qty: 1,
      method: 'QRIS',
      status: 'completed',
    },
    {
      daysAgo: 5,
      idx: 2,
      customerName: 'Hendra Wijaya',
      city: 'Bandung',
      productId: 'prod-fasion-koko',
      productName: 'Koko Modern Mandarin Slate',
      category: 'Fasion',
      unitPrice: 289_000,
      qty: 2,
      method: 'VA_BCA',
      status: 'completed',
    },
    {
      daysAgo: 4,
      idx: 3,
      customerName: 'Rizky Hidayat',
      city: 'Surabaya',
      productId: 'prod-gamis-ivory',
      productName: 'Gamis Arab Ivory Signature',
      category: 'Gamis Arab',
      unitPrice: 479_000,
      qty: 2,
      method: 'EWALLET_GOPAY',
      status: 'completed',
    },
    {
      daysAgo: 3,
      idx: 4,
      customerName: 'Ilham Ramadhan',
      city: 'Yogyakarta',
      productId: 'prod-kurta-olive',
      productName: 'Kurta Linen Olive & Peci Set',
      category: 'Kurta',
      unitPrice: 359_000,
      qty: 2,
      method: 'QRIS',
      status: 'shipped',
    },
    {
      daysAgo: 2,
      idx: 5,
      customerName: 'Bagas Saputra',
      city: 'Bekasi',
      productId: 'prod-thobe-sand',
      productName: 'Thobe Linen Cream Dusk',
      category: 'Gamis Arab',
      unitPrice: 519_000,
      qty: 1,
      method: 'VA_MANDIRI',
      status: 'shipped',
    },
    {
      daysAgo: 2,
      idx: 6,
      customerName: 'Ahmad Zaki',
      city: 'Depok',
      productId: 'prod-fasion-koko',
      productName: 'Koko Modern Mandarin Slate',
      category: 'Fasion',
      unitPrice: 289_000,
      qty: 3,
      method: 'QRIS',
      status: 'processing',
    },
    {
      daysAgo: 1,
      idx: 7,
      customerName: 'Dimas Setiawan',
      city: 'Tangerang',
      productId: 'prod-kurta-architect',
      productName: 'Kurta Asimetris Concrete',
      category: 'Kurta',
      unitPrice: 389_000,
      qty: 2,
      method: 'VA_BCA',
      status: 'paid',
    },
    {
      daysAgo: 1,
      idx: 8,
      customerName: 'Naufal Hakim',
      city: 'Semarang',
      productId: 'prod-koko-essential',
      productName: 'Koko Oversized Monochrome',
      category: 'Fasion',
      unitPrice: 319_000,
      qty: 2,
      method: 'EWALLET_GOPAY',
      status: 'completed',
    },
    {
      daysAgo: 0,
      idx: 9,
      customerName: 'Yusuf Maulana',
      city: 'Jakarta Pusat',
      productId: 'prod-gamis-noir',
      productName: 'Gamis Arab Noir Minimalis',
      category: 'Gamis Arab',
      unitPrice: 449_000,
      qty: 2,
      method: 'QRIS',
      status: 'paid',
    },
    {
      daysAgo: 0,
      idx: 10,
      customerName: 'Tariq Alamsyah',
      city: 'Bogor',
      productId: 'prod-peci-rajut',
      productName: 'Peci Woven Breathable Onyx',
      category: 'Aksesoris',
      unitPrice: 89_000,
      qty: 3,
      method: 'COD',
      status: 'pending_payment',
    },
  ];

  return specs.map((s) => {
    const subtotal = s.unitPrice * s.qty;
    const shippingFee = subtotal >= 500_000 ? 0 : 18_000;
    const total = subtotal + shippingFee;
    const createdAt = daysAgoIso(s.daysAgo, 9 + (s.idx % 7));
    const isSettled = s.status !== 'pending_payment' && s.status !== 'cancelled';

    return {
      id: `ord-seed-${s.idx}`,
      orderNumber: `EZZ-2611${String(10 + s.idx).padStart(2, '0')}`,
      userId: null,
      clientId: `seed-client-${s.idx}`,
      customerName: s.customerName,
      customerEmail: `${s.customerName.toLowerCase().replace(/\s+/g, '.')}@mail.id`,
      customerPhone: `081290010${String(s.idx).padStart(3, '0')}`,
      shippingAddress: `Jl. Merdeka Raya No. ${12 + s.idx * 3}`,
      city: s.city,
      shippingMethod: 'reguler',
      subtotal,
      shippingFee,
      discount: 0,
      total,
      status: s.status,
      paymentMethod: s.method,
      invoice: {
        invoiceId: `INV-EZZ-2611${String(10 + s.idx).padStart(2, '0')}`,
        method: s.method,
        amount: total,
        status: isSettled ? 'SETTLED' : 'PENDING',
        vaNumber: s.method.startsWith('VA_') ? `8801081290010${s.idx}` : undefined,
        qrPayload: s.method === 'QRIS' ? `000201010212EZZIC${s.idx}` : undefined,
        expiresAt: daysAgoIso(Math.max(0, s.daysAgo - 1), 23),
        settledAt: isSettled ? createdAt : undefined,
        gatewayRef: isSettled ? `AUTO-GW-${1000 + s.idx}` : undefined,
      },
      trackingNumber:
        s.status === 'shipped' || s.status === 'completed'
          ? `JNE-EZZ-${88100 + s.idx}`
          : undefined,
      items: [
        {
          productId: s.productId,
          name: s.productName,
          category: s.category,
          size: 'L',
          colorName: 'Signature',
          unitPrice: s.unitPrice,
          quantity: s.qty,
          lineTotal: subtotal,
        },
      ],
      createdAt,
      updatedAt: createdAt,
    };
  });
}

function createInitialStore(): StoreData {
  return {
    users: [],
    products: createSeedProducts(),
    orders: createSeedOrders(),
    notifications: [
      {
        id: 'notif-seed-1',
        recipientScope: 'all',
        title: 'Koleksi Moslem Wear Terbaru Tersedia',
        message: 'Gunakan kode promo EZZIC10 saat checkout untuk diskon 10% semua produk.',
        type: 'order',
        read: false,
        createdAt: daysAgoIso(0, 8),
      },
    ],
    slides: createSeedSlides(),
  };
}

let cachedStore: StoreData | null = null;

export function loadStore(): StoreData {
  if (cachedStore) return cachedStore;
  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, 'utf8');
      const parsed = JSON.parse(raw) as StoreData;
      if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.orders)) {
        cachedStore = parsed;
        return cachedStore;
      }
    }
  } catch {
    // Fall back to fresh seed store
  }

  cachedStore = createInitialStore();
  saveStore(cachedStore);
  return cachedStore;
}

export function saveStore(data: StoreData): void {
  cachedStore = data;
  fs.mkdirSync(DB_DIR, { recursive: true });
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}
