import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  CartItem,
  Category,
  Product,
  Profile,
  Review,
  ShoeSize,
  StoreSettings,
} from '../types.ts';

interface ToastState {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface StoreContextValue {
  currentPath: string;
  navigate: (path: string) => void;
  categories: Category[];
  products: Product[];
  reviews: Review[];
  settings: StoreSettings;
  loadingStore: boolean;
  storeError: string | null;
  refreshStorefront: () => Promise<void>;
  cart: CartItem[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (item: CartItem) => void;
  updateCartQty: (productId: string, size: ShoeSize, color: string, quantity: number) => void;
  removeFromCart: (productId: string, size: ShoeSize, color: string) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  authToken: string | null;
  profile: Profile | null;
  setCustomerSession: (token: string, profile: Profile) => void;
  logoutCustomer: () => void;
  adminToken: string | null;
  setAdminSession: (token: string) => void;
  logoutAdmin: () => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  toast: ToastState | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const DEFAULT_SETTINGS: StoreSettings = {
  shippingCharge: 250,
  freeDeliveryThreshold: 6500,
  heroTitle: 'Step Into Your Style',
  heroSubtitle: 'Discover Elegant Footwear for Every Occasion.',
  heroImageUrl: '/src/assets/images/hero_pakistani_model_shoes_1796762853583.jpg',
  announcementText: 'Complimentary nationwide delivery on orders over PKR 6,500 · Handcrafted in Gujranwala',
  showAnnouncement: true,
};

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [currentPath, setCurrentPath] = useState<string>(() => window.location.pathname || '/');
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [loadingStore, setLoadingStore] = useState<boolean>(true);
  const [storeError, setStoreError] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('smartlady_cart') || localStorage.getItem('aurelia_cart');
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  // Tokens held strictly in React memory (never persisted in localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now();
    setToast({ id, message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3600);
  }, []);

  const navigate = useCallback((path: string) => {
    if (path !== window.location.pathname) {
      window.history.pushState({}, '', path);
    }
    setCurrentPath(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('smartlady_cart', JSON.stringify(cart));
    } catch {
      // ignore storage quota failures
    }
  }, [cart]);

  const refreshStorefront = useCallback(async () => {
    try {
      setLoadingStore(true);
      setStoreError(null);
      const res = await fetch('/api/storefront');
      if (!res.ok) throw new Error('Unable to load storefront catalog.');
      const data = (await res.json()) as {
        categories: Category[];
        products: Product[];
        reviews: Review[];
        settings: StoreSettings;
      };
      setCategories(data.categories);
      setProducts(data.products);
      setReviews(data.reviews);
      setSettings(data.settings);
    } catch (err) {
      setStoreError(err instanceof Error ? err.message : 'Unable to load storefront catalog.');
    } finally {
      setLoadingStore(false);
    }
  }, []);

  useEffect(() => {
    void refreshStorefront();
  }, [refreshStorefront]);

  const addToCart = useCallback(
    (item: CartItem) => {
      setCart((prev) => {
        const idx = prev.findIndex(
          (i) => i.productId === item.productId && i.size === item.size && i.color === item.color
        );
        if (idx > -1) {
          const updated = [...prev];
          const nextQty = Math.min(item.maxStock, updated[idx].quantity + item.quantity);
          updated[idx] = { ...updated[idx], quantity: nextQty };
          return updated;
        }
        return [...prev, item];
      });
      setCartOpen(true);
      showToast(`Added ${item.name} (EU ${item.size}) to your bag`);
    },
    [showToast]
  );

  const updateCartQty = useCallback((productId: string, size: ShoeSize, color: string, quantity: number) => {
    setCart((prev) => {
      if (quantity <= 0) {
        return prev.filter((i) => !(i.productId === productId && i.size === size && i.color === color));
      }
      return prev.map((i) =>
        i.productId === productId && i.size === size && i.color === color
          ? { ...i, quantity: Math.min(i.maxStock, quantity) }
          : i
      );
    });
  }, []);

  const removeFromCart = useCallback((productId: string, size: ShoeSize, color: string) => {
    setCart((prev) => prev.filter((i) => !(i.productId === productId && i.size === size && i.color === color)));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const setCustomerSession = useCallback((token: string, userProfile: Profile) => {
    setAuthToken(token);
    setProfile(userProfile);
  }, []);

  const logoutCustomer = useCallback(() => {
    setAuthToken(null);
    setProfile(null);
    showToast('Signed out of your account', 'info');
  }, [showToast]);

  const setAdminSession = useCallback((token: string) => {
    setAdminToken(token);
  }, []);

  const logoutAdmin = useCallback(() => {
    setAdminToken(null);
    showToast('Signed out of admin panel', 'info');
  }, [showToast]);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        currentPath,
        navigate,
        categories,
        products,
        reviews,
        settings,
        loadingStore,
        storeError,
        refreshStorefront,
        cart,
        cartOpen,
        setCartOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        cartCount,
        cartSubtotal,
        authToken,
        profile,
        setCustomerSession,
        logoutCustomer,
        adminToken,
        setAdminSession,
        logoutAdmin,
        searchOpen,
        setSearchOpen,
        toast,
        showToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
