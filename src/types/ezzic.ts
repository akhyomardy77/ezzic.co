export type UserRole = 'admin' | 'customer';

export type OrderStatus =
  | 'pending_payment'
  | 'paid'
  | 'processing'
  | 'shipped'
  | 'completed'
  | 'cancelled';

export type PaymentMethod =
  | 'QRIS'
  | 'VA_BCA'
  | 'VA_MANDIRI'
  | 'EWALLET_GOPAY'
  | 'COD';

export type ShippingMethod = 'reguler' | 'ekspres' | 'instant';

export interface ColorVariant {
  name: string;
  hex: string;
  filter: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: 'Fasion' | 'Gamis Arab' | 'Kurta' | 'Aksesoris';
  price: number;
  costPrice: number;
  stock: number;
  description: string;
  image: string;
  sizes: string[];
  colors: ColorVariant[];
  active: boolean;
  rating?: number;
  reviewCount?: number;
  featuredSlot?: 'fasion' | 'gamis-left' | 'gamis-right';
  createdAt: string;
}

export interface HeroSlide {
  id: string;
  title: string;
  desktopImage: string;
  mobileImage: string;
}

export interface CartItem {
  productId: string;
  name: string;
  category: Product['category'];
  image: string;
  price: number;
  size: string;
  colorName: string;
  colorHex: string;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  category: Product['category'];
  size: string;
  colorName: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface PaymentInvoice {
  invoiceId: string;
  method: PaymentMethod;
  amount: number;
  status: 'PENDING' | 'SETTLED' | 'EXPIRED';
  qrPayload?: string;
  vaNumber?: string;
  ewalletDeeplink?: string;
  expiresAt: string;
  settledAt?: string;
  gatewayRef?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string | null;
  clientId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  city: string;
  shippingMethod: ShippingMethod;
  promoCode?: string;
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  invoice: PaymentInvoice;
  trackingNumber?: string;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  recipientScope: 'all' | 'admin' | string;
  title: string;
  message: string;
  type: 'order' | 'payment' | 'shipping' | 'stock';
  orderId?: string;
  read: boolean;
  createdAt: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface SalesAnalytics {
  totalRevenue: number;
  estimatedProfit: number;
  totalOrders: number;
  paidOrdersCount: number;
  pendingPaymentCount: number;
  averageOrderValue: number;
  conversionRate: number;
  totalUnitsSold: number;
  dailySeries: Array<{
    date: string;
    label: string;
    revenue: number;
    orders: number;
  }>;
  categoryBreakdown: Array<{
    category: string;
    revenue: number;
    units: number;
    sharePercent: number;
  }>;
  paymentBreakdown: Array<{
    method: PaymentMethod;
    count: number;
    revenue: number;
  }>;
  topProducts: Array<{
    productId: string;
    name: string;
    category: string;
    units: number;
    revenue: number;
  }>;
  lowStockProducts: Product[];
}
