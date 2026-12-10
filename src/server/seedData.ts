import type {
  Category,
  Coupon,
  InventoryEntry,
  Product,
  Review,
  ShoeSize,
  StoreSettings,
} from '../types.ts';

export const HERO_IMAGE = '/src/assets/images/hero_pakistani_model_shoes_1796762853583.jpg';
export const IMG_BRIDAL = '/src/assets/images/product_bridal_heels_1796762853711.jpg';
export const IMG_KHUSSA = '/src/assets/images/product_velvet_khussa_1796762853771.jpg';
export const IMG_HEELS = '/src/assets/images/product_blush_stiletto_1796762853950.jpg';
export const IMG_SANDALS = '/src/assets/images/product_pearl_sandals_1796762854545.jpg';
export const IMG_SNEAKERS = '/src/assets/images/product_chic_sneakers_1796762854739.jpg';

export const INITIAL_SETTINGS: StoreSettings = {
  shippingCharge: 250,
  freeDeliveryThreshold: 6500,
  heroTitle: 'Step Into Your Style',
  heroSubtitle: 'Discover Elegant Footwear for Every Occasion.',
  heroImageUrl: HERO_IMAGE,
  announcementText: 'Complimentary nationwide delivery on orders over PKR 6,500 · Handcrafted in Gujranwala',
  showAnnouncement: true,
};

export const INITIAL_CATEGORIES: Category[] = [
  {
    id: 'cat-heels',
    slug: 'heels',
    name: 'Heels',
    description: 'Sculpted stilettos, block heels, and evening silhouettes in blush satin and calfskin.',
    imageUrl: IMG_HEELS,
    displayOrder: 1,
  },
  {
    id: 'cat-bridal',
    slug: 'bridal',
    name: 'Bridal Shoes',
    description: 'Heirloom zardozi, pearl, and champagne gold craftsmanship for nikah, mehndi, and walima.',
    imageUrl: IMG_BRIDAL,
    displayOrder: 2,
  },
  {
    id: 'cat-khussa',
    slug: 'khussa',
    name: 'Khussa',
    description: 'Hand-stitched Pakistani velvet and leather khussas with antique tilla and dabka embroidery.',
    imageUrl: IMG_KHUSSA,
    displayOrder: 3,
  },
  {
    id: 'cat-sandals',
    slug: 'sandals',
    name: 'Sandals',
    description: 'Breezy pearl-accented and minimalist leather sandals crafted for everyday poise.',
    imageUrl: IMG_SANDALS,
    displayOrder: 4,
  },
  {
    id: 'cat-flats',
    slug: 'flats',
    name: 'Flats',
    description: 'Supple pointed mules, cushioned ballet flats, and refined slip-ons for effortless days.',
    imageUrl: IMG_SANDALS,
    displayOrder: 5,
  },
  {
    id: 'cat-sneakers',
    slug: 'sneakers',
    name: 'Sneakers',
    description: 'Lightweight ivory and blush leather trainers tailored for modern urban movement.',
    imageUrl: IMG_SNEAKERS,
    displayOrder: 6,
  },
];

const SIZES: ShoeSize[] = [36, 37, 38, 39, 40, 41];

function buildInventory(productId: string, colors: { name: string; hex: string }[], baseQty: number): InventoryEntry[] {
  const entries: InventoryEntry[] = [];
  for (const color of colors) {
    for (const size of SIZES) {
      entries.push({
        id: `inv-${productId}-${color.name.toLowerCase().replace(/\s+/g, '-')}-${size}`,
        productId,
        size,
        color: color.name,
        stockQuantity: baseQty,
      });
    }
  }
  return entries;
}

export const INITIAL_REVIEWS: Review[] = [
  {
    id: 'rev-1',
    productId: 'prod-mehreen-bridal',
    userId: null,
    customerName: 'Ayesha Kamran',
    city: 'Lahore',
    rating: 5,
    comment: 'Wore these for my Walima in DHA Lahore—the cushioning under the forefoot lasted six hours effortlessly and the zardozi matched my champagne lehnga.',
    verifiedPurchase: true,
    createdAt: '2026-11-12T10:30:00.000Z',
  },
  {
    id: 'rev-2',
    productId: 'prod-zoya-stiletto',
    userId: null,
    customerName: 'Hira Siddiqui',
    city: 'Karachi',
    rating: 5,
    comment: 'True to EU 38 sizing. The blush satin feels luminous in evening lighting and the ankle crystal strap stays secure without pinching.',
    verifiedPurchase: true,
    createdAt: '2026-11-18T14:15:00.000Z',
  },
  {
    id: 'rev-3',
    productId: 'prod-noor-khussa',
    userId: null,
    customerName: 'Maham Tariq',
    city: 'Islamabad',
    rating: 5,
    comment: 'Finally a velvet khussa that does not bite the heel! Double padded insole and authentic Gujranwala tilla embroidery.',
    verifiedPurchase: true,
    createdAt: '2026-11-24T09:00:00.000Z',
  },
  {
    id: 'rev-4',
    productId: 'prod-sana-pearl-sandal',
    userId: null,
    customerName: 'Zainab Farooq',
    city: 'Gujranwala',
    rating: 5,
    comment: 'Ordered via SadaPay and received within 24 hours. The leather straps are butter-soft and pearls are riveted cleanly.',
    verifiedPurchase: true,
    createdAt: '2026-11-29T16:45:00.000Z',
  },
  {
    id: 'rev-5',
    productId: 'prod-alia-sneaker',
    userId: null,
    customerName: 'Eman Raza',
    city: 'Rawalpindi',
    rating: 4,
    comment: 'Super chic with eastern kurtas as well as wide-leg trousers. Very light sole for university commutes.',
    verifiedPurchase: true,
    createdAt: '2026-12-02T11:20:00.000Z',
  },
];

function createSeedProduct(config: {
  id: string;
  slug: string;
  name: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  originalPrice: number;
  salePrice: number;
  description: string;
  colors: { name: string; hex: string }[];
  images: string[];
  isNewArrival: boolean;
  isBestSeller: boolean;
  baseQty: number;
  createdAt: string;
}): Product {
  const inventory = buildInventory(config.id, config.colors, config.baseQty);
  const stockQuantity = inventory.reduce((sum, item) => sum + item.stockQuantity, 0);
  const prodReviews = INITIAL_REVIEWS.filter((r) => r.productId === config.id);
  const ratingAvg = prodReviews.length
    ? Number((prodReviews.reduce((s, r) => s + r.rating, 0) / prodReviews.length).toFixed(1))
    : 4.9;

  return {
    id: config.id,
    slug: config.slug,
    name: config.name,
    categoryId: config.categoryId,
    categorySlug: config.categorySlug,
    categoryName: config.categoryName,
    originalPrice: config.originalPrice,
    salePrice: config.salePrice,
    description: config.description,
    sizes: SIZES,
    colors: config.colors,
    stockQuantity,
    isNewArrival: config.isNewArrival,
    isBestSeller: config.isBestSeller,
    images: config.images.map((url, idx) => ({
      id: `img-${config.id}-${idx}`,
      productId: config.id,
      imageUrl: url,
      altText: `${config.name} — view ${idx + 1}`,
      sortOrder: idx,
    })),
    inventory,
    ratingAvg,
    reviewCount: prodReviews.length || 12,
    createdAt: config.createdAt,
  };
}

export const INITIAL_PRODUCTS: Product[] = [
  createSeedProduct({
    id: 'prod-zoya-stiletto',
    slug: 'zoya-crystal-ankle-stiletto',
    name: 'Zoya Crystal Ankle Stiletto',
    categoryId: 'cat-heels',
    categorySlug: 'heels',
    categoryName: 'Heels',
    originalPrice: 8900,
    salePrice: 7450,
    description:
      'Sculpted in luminous blush satin with a hand-set crystal ankle bracelet strap and memory-foam arch cushion. Designed for formal dinners, engagements, and festive evenings.',
    colors: [
      { name: 'Blush Satin', hex: '#DFB6BA' },
      { name: 'Obsidian Black', hex: '#181615' },
      { name: 'Ivory Cream', hex: '#F3ECE4' },
    ],
    images: [IMG_HEELS, IMG_BRIDAL],
    isNewArrival: true,
    isBestSeller: true,
    baseQty: 8,
    createdAt: '2026-12-01T10:00:00.000Z',
  }),
  createSeedProduct({
    id: 'prod-mehreen-bridal',
    slug: 'mehreen-zardozi-bridal-block-heel',
    name: 'Mehreen Zardozi Bridal Block Heel',
    categoryId: 'cat-bridal',
    categorySlug: 'bridal',
    categoryName: 'Bridal Shoes',
    originalPrice: 14500,
    salePrice: 12800,
    description:
      'Hand-embellished by master artisans in Gujranwala with antique zardozi threadwork, freshwater-inspired pearls, and a 3-inch stable block heel built for all-night nikah and walima comfort.',
    colors: [
      { name: 'Champagne Gold', hex: '#D8BE94' },
      { name: 'Rose Blush', hex: '#E3B9BD' },
    ],
    images: [IMG_BRIDAL, IMG_HEELS],
    isNewArrival: true,
    isBestSeller: true,
    baseQty: 6,
    createdAt: '2026-11-28T10:00:00.000Z',
  }),
  createSeedProduct({
    id: 'prod-noor-khussa',
    slug: 'noor-velvet-tilla-khussa',
    name: 'Noor Velvet Tilla Khussa',
    categoryId: 'cat-khussa',
    categorySlug: 'khussa',
    categoryName: 'Khussa',
    originalPrice: 4800,
    salePrice: 3950,
    description:
      'Plush deep maroon and midnight velvet upper crowned with intricate antique gold tilla and dabka florals, finished on a double-cushioned vegetable-tanned leather sole.',
    colors: [
      { name: 'Maroon Velvet', hex: '#631D2B' },
      { name: 'Obsidian Black', hex: '#1C1A19' },
    ],
    images: [IMG_KHUSSA, IMG_BRIDAL],
    isNewArrival: false,
    isBestSeller: true,
    baseQty: 12,
    createdAt: '2026-11-20T10:00:00.000Z',
  }),
  createSeedProduct({
    id: 'prod-sana-pearl-sandal',
    slug: 'sana-pearl-buckled-sandal',
    name: 'Sana Pearl Buckled Sandal',
    categoryId: 'cat-sandals',
    categorySlug: 'sandals',
    categoryName: 'Sandals',
    originalPrice: 5400,
    salePrice: 4650,
    description:
      'Supple cream full-grain leather straps adorned with lustrous pearls and brushed gold hardware. Features a softly contoured footbed for effortless daytime poise.',
    colors: [
      { name: 'Porcelain Cream', hex: '#EDE3D7' },
      { name: 'Blush Rose', hex: '#DBA9AE' },
      { name: 'Espresso Black', hex: '#231F1E' },
    ],
    images: [IMG_SANDALS, IMG_SNEAKERS],
    isNewArrival: true,
    isBestSeller: false,
    baseQty: 10,
    createdAt: '2026-12-03T10:00:00.000Z',
  }),
  createSeedProduct({
    id: 'prod-alia-sneaker',
    slug: 'alia-blush-leather-sneaker',
    name: 'Alia Blush Leather Sneaker',
    categoryId: 'cat-sneakers',
    categorySlug: 'sneakers',
    categoryName: 'Sneakers',
    originalPrice: 7200,
    salePrice: 6200,
    description:
      'Ultra-lightweight pebbled ivory leather sneakers trimmed with soft blush suede side stripes, brushed gold eyelets, and an ergonomic cushioned cupsole.',
    colors: [
      { name: 'Ivory & Blush', hex: '#F2E7E3' },
      { name: 'Pure Cream', hex: '#F7F3EE' },
    ],
    images: [IMG_SNEAKERS, IMG_SANDALS],
    isNewArrival: true,
    isBestSeller: true,
    baseQty: 9,
    createdAt: '2026-12-04T10:00:00.000Z',
  }),
  createSeedProduct({
    id: 'prod-hira-pointed-flat',
    slug: 'hira-pearl-slingback-flat',
    name: 'Hira Pearl Slingback Flat',
    categoryId: 'cat-flats',
    categorySlug: 'flats',
    categoryName: 'Flats',
    originalPrice: 4900,
    salePrice: 4200,
    description:
      'Refined low-profile slingback flat combining breathable kidskin lining with adjustable brushed brass buckles for office, university, and Eid gatherings.',
    colors: [
      { name: 'Warm Cream', hex: '#EAE0D5' },
      { name: 'Soft Black', hex: '#1B1918' },
    ],
    images: [IMG_SANDALS, IMG_KHUSSA],
    isNewArrival: false,
    isBestSeller: true,
    baseQty: 10,
    createdAt: '2026-11-15T10:00:00.000Z',
  }),
  createSeedProduct({
    id: 'prod-mahira-court-heel',
    slug: 'mahira-satin-slingback-heel',
    name: 'Mahira Satin Slingback Heel',
    categoryId: 'cat-heels',
    categorySlug: 'heels',
    categoryName: 'Heels',
    originalPrice: 8200,
    salePrice: 6900,
    description:
      'Graceful 2.5-inch kitten heel crafted in duchess satin with a tapered pointed toe and soft elastic slingback heel strap for timeless evening elegance.',
    colors: [
      { name: 'Dusty Blush', hex: '#D6A3A8' },
      { name: 'Noir Satin', hex: '#171514' },
    ],
    images: [IMG_HEELS, IMG_SANDALS],
    isNewArrival: true,
    isBestSeller: false,
    baseQty: 7,
    createdAt: '2026-12-05T10:00:00.000Z',
  }),
  createSeedProduct({
    id: 'prod-zarish-walima-heel',
    slug: 'zarish-pearl-nikah-heel',
    name: 'Zarish Pearl Nikah Heel',
    categoryId: 'cat-bridal',
    categorySlug: 'bridal',
    categoryName: 'Bridal Shoes',
    originalPrice: 13200,
    salePrice: 11500,
    description:
      'Delicate ivory silk-wrapped bridal heel encrusted with seed pearls and gold nakshi work, balanced on a supportive flared block heel.',
    colors: [
      { name: 'Ivory Gold', hex: '#E8D9C0' },
      { name: 'Champagne Blush', hex: '#DFC0BD' },
    ],
    images: [IMG_BRIDAL, IMG_SANDALS],
    isNewArrival: false,
    isBestSeller: true,
    baseQty: 5,
    createdAt: '2026-11-10T10:00:00.000Z',
  }),
  createSeedProduct({
    id: 'prod-mehr-festive-khussa',
    slug: 'mehr-heritage-dabka-khussa',
    name: 'Mehr Heritage Dabka Khussa',
    categoryId: 'cat-khussa',
    categorySlug: 'khussa',
    categoryName: 'Khussa',
    originalPrice: 5200,
    salePrice: 4450,
    description:
      'Traditional handcrafted khussa featuring dense paisley dabka embroidery over midnight black and garnet velvet, lined in soft sheepskin.',
    colors: [
      { name: 'Garnet & Black', hex: '#4A1822' },
      { name: 'Antique Gold', hex: '#C7A972' },
    ],
    images: [IMG_KHUSSA, IMG_HEELS],
    isNewArrival: true,
    isBestSeller: false,
    baseQty: 11,
    createdAt: '2026-12-02T10:00:00.000Z',
  }),
  createSeedProduct({
    id: 'prod-layla-ballet-flat',
    slug: 'layla-cushioned-leather-flat',
    name: 'Layla Cushioned Leather Flat',
    categoryId: 'cat-flats',
    categorySlug: 'flats',
    categoryName: 'Flats',
    originalPrice: 4500,
    salePrice: 3800,
    description:
      'Everyday minimalist leather flat engineered with extra heel padding, flexible rubber traction sole, and subtle gold-plated trim.',
    colors: [
      { name: 'Alabaster', hex: '#F3EEE8' },
      { name: 'Blush Pink', hex: '#E2B6BB' },
      { name: 'Charcoal', hex: '#262322' },
    ],
    images: [IMG_SANDALS, IMG_SNEAKERS],
    isNewArrival: false,
    isBestSeller: false,
    baseQty: 14,
    createdAt: '2026-11-08T10:00:00.000Z',
  }),
];

export const INITIAL_COUPONS: Coupon[] = [
  {
    id: 'coup-eid15',
    code: 'EID15',
    discountType: 'percentage',
    discountValue: 15,
    minOrderAmount: 4000,
    isActive: true,
    usageCount: 14,
    expiresAt: null,
    createdAt: '2026-11-01T00:00:00.000Z',
  },
  {
    id: 'coup-welcome10',
    code: 'WELCOME10',
    discountType: 'percentage',
    discountValue: 10,
    minOrderAmount: 2500,
    isActive: true,
    usageCount: 28,
    expiresAt: null,
    createdAt: '2026-11-01T00:00:00.000Z',
  },
  {
    id: 'coup-bridal2000',
    code: 'BRIDAL2000',
    discountType: 'fixed',
    discountValue: 2000,
    minOrderAmount: 11000,
    isActive: true,
    usageCount: 6,
    expiresAt: null,
    createdAt: '2026-11-15T00:00:00.000Z',
  },
];
