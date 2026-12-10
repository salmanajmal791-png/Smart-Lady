import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  Address,
  AdminAnalytics,
  Category,
  ContactInquiry,
  Coupon,
  NewsletterSubscriber,
  Order,
  OrderStatus,
  Product,
  Profile,
  Review,
  StoreSettings,
} from '../types.ts';
import {
  INITIAL_CATEGORIES,
  INITIAL_COUPONS,
  INITIAL_PRODUCTS,
  INITIAL_REVIEWS,
  INITIAL_SETTINGS,
} from './seedData.ts';

export interface StoredUser extends Profile {
  passwordHash: string;
}

export interface StoreState {
  adminCredentialHash: string | null;
  users: StoredUser[];
  addresses: Address[];
  categories: Category[];
  products: Product[];
  reviews: Review[];
  coupons: Coupon[];
  orders: Order[];
  settings: StoreSettings;
  inquiries: ContactInquiry[];
  newsletter: NewsletterSubscriber[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

function createInitialStore(): StoreState {
  return {
    adminCredentialHash: null,
    users: [],
    addresses: [],
    categories: structuredClone(INITIAL_CATEGORIES),
    products: structuredClone(INITIAL_PRODUCTS),
    reviews: structuredClone(INITIAL_REVIEWS),
    coupons: structuredClone(INITIAL_COUPONS),
    orders: [],
    settings: structuredClone(INITIAL_SETTINGS),
    inquiries: [],
    newsletter: [],
  };
}

let cachedStore: StoreState | null = null;

export function loadStore(): StoreState {
  if (cachedStore) return cachedStore;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<StoreState>;
      const base = createInitialStore();
      cachedStore = {
        adminCredentialHash: parsed.adminCredentialHash ?? base.adminCredentialHash,
        users: Array.isArray(parsed.users) ? parsed.users : base.users,
        addresses: Array.isArray(parsed.addresses) ? parsed.addresses : base.addresses,
        categories: Array.isArray(parsed.categories) && parsed.categories.length ? parsed.categories : base.categories,
        products: Array.isArray(parsed.products) && parsed.products.length ? parsed.products : base.products,
        reviews: Array.isArray(parsed.reviews) ? parsed.reviews : base.reviews,
        coupons: Array.isArray(parsed.coupons) ? parsed.coupons : base.coupons,
        orders: Array.isArray(parsed.orders) ? parsed.orders : base.orders,
        settings: parsed.settings ? { ...base.settings, ...parsed.settings } : base.settings,
        inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : base.inquiries,
        newsletter: Array.isArray(parsed.newsletter) ? parsed.newsletter : base.newsletter,
      };
      return cachedStore;
    } catch {
      cachedStore = createInitialStore();
      saveStore(cachedStore);
      return cachedStore;
    }
  }
  cachedStore = createInitialStore();
  saveStore(cachedStore);
  return cachedStore;
}

export function saveStore(state: StoreState): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tempPath = path.join(DATA_DIR, `store.${crypto.randomUUID()}.tmp`);
  fs.writeFileSync(tempPath, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tempPath, STORE_PATH);
  cachedStore = state;
}

export function sanitizeProfile(user: StoredUser): Profile {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone,
    city: user.city,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export function recalculateProductMetrics(product: Product, reviews: Review[]): Product {
  const prodReviews = reviews.filter((r) => r.productId === product.id);
  const stockQuantity = product.inventory.reduce((sum, entry) => sum + entry.stockQuantity, 0);
  const ratingAvg = prodReviews.length
    ? Number((prodReviews.reduce((s, r) => s + r.rating, 0) / prodReviews.length).toFixed(1))
    : product.ratingAvg || 4.8;
  return {
    ...product,
    stockQuantity,
    ratingAvg,
    reviewCount: prodReviews.length,
  };
}

export function computeAnalytics(store: StoreState): AdminAnalytics {
  const ordersByStatus: Record<OrderStatus, number> = {
    Pending: 0,
    Confirmed: 0,
    Processing: 0,
    Shipped: 0,
    Delivered: 0,
    Cancelled: 0,
  };

  let totalRevenue = 0;
  let confirmedRevenue = 0;
  let pendingOrdersCount = 0;
  let pendingPaymentsCount = 0;

  const productSales = new Map<string, { productId: string; productName: string; unitsSold: number; revenue: number }>();

  for (const order of store.orders) {
    ordersByStatus[order.status] = (ordersByStatus[order.status] ?? 0) + 1;
    if (order.status !== 'Cancelled') {
      totalRevenue += order.totalAmount;
    }
    if (order.payment.status === 'Approved' && order.status !== 'Cancelled') {
      confirmedRevenue += order.totalAmount;
    }
    if (order.status === 'Pending') {
      pendingOrdersCount += 1;
    }
    if (order.payment.status === 'Pending Verification') {
      pendingPaymentsCount += 1;
    }

    if (order.status !== 'Cancelled') {
      for (const item of order.items) {
        const existing = productSales.get(item.productId) ?? {
          productId: item.productId,
          productName: item.productName,
          unitsSold: 0,
          revenue: 0,
        };
        existing.unitsSold += item.quantity;
        existing.revenue += item.quantity * item.unitPrice;
        productSales.set(item.productId, existing);
      }
    }
  }

  const bestSellingShoes = Array.from(productSales.values())
    .sort((a, b) => b.unitsSold - a.unitsSold)
    .slice(0, 6);

  return {
    totalRevenue,
    confirmedRevenue,
    pendingOrdersCount,
    totalOrdersCount: store.orders.length,
    pendingPaymentsCount,
    totalCustomersCount: store.users.filter((u) => u.role === 'customer').length,
    bestSellingShoes,
    ordersByStatus,
  };
}

export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '');
}
