export type ShoeSize = 36 | 37 | 38 | 39 | 40 | 41;

export const SHOE_SIZES: ShoeSize[] = [36, 37, 38, 39, 40, 41];

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export type PaymentMethod =
  | 'EasyPaisa'
  | 'JazzCash'
  | 'SadaPay'
  | 'NayaPay'
  | 'Bank Transfer';

export type PaymentStatus = 'Pending Verification' | 'Approved' | 'Rejected';

export interface ProductColor {
  name: string;
  hex: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
  displayOrder: number;
}

export interface ProductImage {
  id: string;
  productId: string;
  imageUrl: string;
  altText: string;
  sortOrder: number;
}

export interface InventoryEntry {
  id: string;
  productId: string;
  size: ShoeSize;
  color: string;
  stockQuantity: number;
}

export interface Review {
  id: string;
  productId: string;
  userId: string | null;
  customerName: string;
  city: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  originalPrice: number;
  salePrice: number;
  description: string;
  sizes: ShoeSize[];
  colors: ProductColor[];
  stockQuantity: number;
  isNewArrival: boolean;
  isBestSeller: boolean;
  images: ProductImage[];
  inventory: InventoryEntry[];
  reviews?: Review[];
  ratingAvg: number;
  reviewCount: number;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  imageUrl: string;
  price: number;
  originalPrice: number;
  size: ShoeSize;
  color: string;
  quantity: number;
  maxStock: number;
}

export interface Coupon {
  id: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  isActive: boolean;
  usageCount: number;
  expiresAt: string | null;
  createdAt: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  productName: string;
  productImage: string;
  size: ShoeSize;
  color: string;
  quantity: number;
  unitPrice: number;
}

export interface Payment {
  id: string;
  orderId: string;
  method: PaymentMethod;
  accountDetails: string;
  transactionRef: string;
  screenshotUrl: string;
  status: PaymentStatus;
  verifiedBy: string | null;
  verifiedAt: string | null;
  notes: string;
  createdAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string | null;
  customerName: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  postalCode: string;
  orderNotes: string;
  subtotal: number;
  shippingCharge: number;
  discountCode: string | null;
  discountAmount: number;
  totalAmount: number;
  status: OrderStatus;
  items: OrderItem[];
  payment: Payment;
  createdAt: string;
  updatedAt: string;
}

export interface Address {
  id: string;
  userId: string;
  label: string;
  fullName: string;
  phone: string;
  city: string;
  streetAddress: string;
  postalCode: string;
  isDefault: boolean;
}

export interface Profile {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  city: string;
  role: 'customer' | 'admin';
  createdAt: string;
}

export interface StoreSettings {
  shippingCharge: number;
  freeDeliveryThreshold: number;
  heroTitle: string;
  heroSubtitle: string;
  heroImageUrl: string;
  announcementText: string;
  showAnnouncement: boolean;
}

export interface ContactInquiry {
  id: string;
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  createdAt: string;
}

export interface AdminAnalytics {
  totalRevenue: number;
  confirmedRevenue: number;
  pendingOrdersCount: number;
  totalOrdersCount: number;
  pendingPaymentsCount: number;
  totalCustomersCount: number;
  bestSellingShoes: Array<{
    productId: string;
    productName: string;
    unitsSold: number;
    revenue: number;
  }>;
  ordersByStatus: Record<OrderStatus, number>;
}
