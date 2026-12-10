import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  BarChart3,
  Check,
  Edit3,
  Eye,
  Lock,
  LogOut,
  Package,
  Plus,
  Settings as SettingsIcon,
  ShoppingBag,
  Tag,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { SafeImage } from '../components/SafeImage.tsx';
import { useStore } from '../context/StoreContext.tsx';
import {
  ORDER_STATUSES,
  SHOE_SIZES,
  type AdminAnalytics,
  type Category,
  type ContactInquiry,
  type Coupon,
  type Order,
  type OrderStatus,
  type Product,
  type Profile,
  type ShoeSize,
  type StoreSettings,
} from '../types.ts';
import { formatPKR } from '../utils/format.ts';

type AdminTab = 'overview' | 'orders' | 'products' | 'customers' | 'coupons' | 'settings';

interface AdminDashboardPayload {
  analytics: AdminAnalytics;
  orders: Order[];
  products: Product[];
  categories: Category[];
  coupons: Coupon[];
  customers: Profile[];
  settings: StoreSettings;
  inquiries: ContactInquiry[];
  newsletterCount: number;
}

export function AdminPage() {
  const { adminToken, setAdminSession, logoutAdmin, showToast, refreshStorefront } = useStore();

  // Auth / First-run claim state
  const [authStatus, setAuthStatus] = useState<{ needsSetup: boolean; envConfigured: boolean } | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscodeInput, setConfirmPasscodeInput] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Dashboard data
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<AdminDashboardPayload | null>(null);
  const [loadingDash, setLoadingDash] = useState(false);

  // Order proof modal
  const [inspectOrder, setInspectOrder] = useState<Order | null>(null);
  const [verifyNotes, setVerifyNotes] = useState('');

  // Product editor modal
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showProductForm, setShowProductForm] = useState(false);
  const [prodName, setProdName] = useState('');
  const [prodCategoryId, setProdCategoryId] = useState('cat-heels');
  const [prodOrigPrice, setProdOrigPrice] = useState('8500');
  const [prodSalePrice, setProdSalePrice] = useState('7200');
  const [prodDesc, setProdDesc] = useState('');
  const [prodSizes, setProdSizes] = useState<ShoeSize[]>([...SHOE_SIZES]);
  const [prodColorsText, setProdColorsText] = useState('Blush Satin:#DFB6BA, Obsidian Black:#181615');
  const [prodImageUrls, setProdImageUrls] = useState<string[]>([]);
  const [prodDefaultStock, setProdDefaultStock] = useState('8');
  const [prodNewArrival, setProdNewArrival] = useState(true);
  const [prodBestSeller, setProdBestSeller] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  // Inventory quick editor
  const [inventoryProduct, setInventoryProduct] = useState<Product | null>(null);
  const [inventoryDraft, setInventoryDraft] = useState<
    Array<{ size: ShoeSize; color: string; stockQuantity: number }>
  >([]);

  // Coupon form
  const [couponCode, setCouponCode] = useState('');
  const [couponType, setCouponType] = useState<'percentage' | 'fixed'>('percentage');
  const [couponVal, setCouponVal] = useState('15');
  const [couponMin, setCouponMin] = useState('3000');

  // Settings form
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings | null>(null);

  useEffect(() => {
    fetch('/api/admin/auth/status')
      .then((r) => r.json())
      .then((status: { needsSetup: boolean; envConfigured: boolean }) => setAuthStatus(status))
      .catch(() => setAuthStatus({ needsSetup: false, envConfigured: false }));
  }, []);

  const loadDashboard = useCallback(async () => {
    if (!adminToken) return;
    setLoadingDash(true);
    try {
      const res = await fetch('/api/admin/dashboard', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401 || res.status === 403) {
        logoutAdmin();
        return;
      }
      if (!res.ok) throw new Error('Unable to load admin dashboard');
      const payload = (await res.json()) as AdminDashboardPayload;
      setData(payload);
      setSettingsDraft(payload.settings);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Dashboard load error', 'error');
    } finally {
      setLoadingDash(false);
    }
  }, [adminToken, logoutAdmin, showToast]);

  useEffect(() => {
    if (adminToken) {
      void loadDashboard();
    }
  }, [adminToken, loadDashboard]);

  // Real-time SSE updates when orders arrive or change
  useEffect(() => {
    if (!adminToken) return;
    const es = new EventSource('/api/orders/stream');
    es.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data) as { type?: string };
        if (msg.type === 'order_created' || msg.type === 'order_updated') {
          void loadDashboard();
        }
      } catch {
        // ignore heartbeat
      }
    };
    return () => es.close();
  }, [adminToken, loadDashboard]);

  const handleClaimOrLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!authStatus) return;
    if (authStatus.needsSetup && passcodeInput !== confirmPasscodeInput) {
      showToast('Passwords do not match.', 'error');
      return;
    }
    setAuthBusy(true);
    try {
      const endpoint = authStatus.needsSetup ? '/api/admin/auth/claim' : '/api/admin/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const resData = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !resData.token) throw new Error(resData.error || 'Authentication failed');
      setAdminSession(resData.token);
      setPasscodeInput('');
      setConfirmPasscodeInput('');
      showToast(authStatus.needsSetup ? 'Admin access configured & signed in!' : 'Signed in to Admin Panel');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Login failed', 'error');
    } finally {
      setAuthBusy(false);
    }
  };

  const openNewProductModal = () => {
    setEditingProduct(null);
    setProdName('');
    setProdCategoryId(data?.categories[0]?.id || 'cat-heels');
    setProdOrigPrice('7500');
    setProdSalePrice('6500');
    setProdDesc('');
    setProdSizes([...SHOE_SIZES]);
    setProdColorsText('Blush Satin:#DFB6BA, Obsidian Black:#181615');
    setProdImageUrls([]);
    setProdDefaultStock('8');
    setProdNewArrival(true);
    setProdBestSeller(false);
    setShowProductForm(true);
  };

  const openEditProductModal = (prod: Product) => {
    setEditingProduct(prod);
    setProdName(prod.name);
    setProdCategoryId(prod.categoryId);
    setProdOrigPrice(String(prod.originalPrice));
    setProdSalePrice(String(prod.salePrice));
    setProdDesc(prod.description);
    setProdSizes([...prod.sizes]);
    setProdColorsText(prod.colors.map((c) => `${c.name}:${c.hex}`).join(', '));
    setProdImageUrls(prod.images.map((img) => img.imageUrl));
    setProdNewArrival(prod.isNewArrival);
    setProdBestSeller(prod.isBestSeller);
    setShowProductForm(true);
  };

  const handleProductImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !adminToken) return;
    setUploadingImage(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch('/api/admin/uploads/product-image', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ imageData: reader.result }),
        });
        const resData = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !resData.url) throw new Error(resData.error || 'Upload failed');
        setProdImageUrls((prev) => [...prev, resData.url!]);
        showToast('Product image uploaded');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Image upload failed', 'error');
      } finally {
        setUploadingImage(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setSavingProduct(true);

    const parsedColors = prodColorsText
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean)
      .map((entry) => {
        const [namePart, hexPart] = entry.split(':').map((s) => s.trim());
        return {
          name: namePart || 'Classic',
          hex: hexPart && /^#[0-9A-Fa-f]{6}$/.test(hexPart) ? hexPart : '#DFB6BA',
        };
      });

    try {
      const url = editingProduct
        ? `/api/admin/products/${editingProduct.id}`
        : '/api/admin/products';
      const method = editingProduct ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          name: prodName,
          categoryId: prodCategoryId,
          originalPrice: Number(prodOrigPrice),
          salePrice: Number(prodSalePrice),
          description: prodDesc,
          sizes: prodSizes,
          colors: parsedColors.length ? parsedColors : [{ name: 'Blush', hex: '#DFB6BA' }],
          imageUrls: prodImageUrls,
          defaultStockPerVariant: Number(prodDefaultStock) || 8,
          isNewArrival: prodNewArrival,
          isBestSeller: prodBestSeller,
        }),
      });
      const resData = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(resData.error || 'Could not save product');
      setShowProductForm(false);
      showToast(editingProduct ? 'Product updated' : 'New product published');
      await loadDashboard();
      await refreshStorefront();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!adminToken) return;
    try {
      const res = await fetch(`/api/admin/products/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!res.ok) throw new Error('Delete failed');
      showToast(`Deleted ${name}`, 'info');
      await loadDashboard();
      await refreshStorefront();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const handleSaveInventory = async () => {
    if (!adminToken || !inventoryProduct) return;
    try {
      const res = await fetch(`/api/admin/products/${inventoryProduct.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ inventory: inventoryDraft }),
      });
      if (!res.ok) throw new Error('Could not update inventory');
      setInventoryProduct(null);
      showToast('Inventory updated');
      await loadDashboard();
      await refreshStorefront();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Inventory update failed', 'error');
    }
  };

  const handlePaymentDecision = async (orderId: string, status: 'Approved' | 'Rejected') => {
    if (!adminToken) return;
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/payment`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status, notes: verifyNotes }),
      });
      if (!res.ok) throw new Error('Could not update payment status');
      setInspectOrder(null);
      setVerifyNotes('');
      showToast(`Payment ${status.toLowerCase()}`);
      await loadDashboard();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Verification failed', 'error');
    }
  };

  const handleOrderStatusChange = async (orderId: string, status: OrderStatus) => {
    if (!adminToken) return;
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Could not update order status');
      showToast(`Order marked ${status}`);
      await loadDashboard();
      await refreshStorefront();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Status update failed', 'error');
    }
  };

  const handleCreateCoupon = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    try {
      const res = await fetch('/api/admin/coupons', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          code: couponCode,
          discountType: couponType,
          discountValue: Number(couponVal),
          minOrderAmount: Number(couponMin),
        }),
      });
      const resData = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(resData.error || 'Could not create coupon');
      setCouponCode('');
      showToast('Discount coupon created');
      await loadDashboard();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Coupon error', 'error');
    }
  };

  const handleToggleCoupon = async (id: string) => {
    if (!adminToken) return;
    await fetch(`/api/admin/coupons/${id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    await loadDashboard();
  };

  const handleDeleteCoupon = async (id: string) => {
    if (!adminToken) return;
    await fetch(`/api/admin/coupons/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    showToast('Coupon deleted', 'info');
    await loadDashboard();
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken || !settingsDraft) return;
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(settingsDraft),
      });
      if (!res.ok) throw new Error('Failed to save settings');
      showToast('Store settings and banners updated');
      await loadDashboard();
      await refreshStorefront();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed', 'error');
    }
  };

  // Unauthenticated / First-run setup gate
  if (!adminToken) {
    return (
      <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
        <div className="bg-white border border-[#EAE1DC] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-11 h-11 mx-auto rounded-full bg-[#181615] flex items-center justify-center text-[#E9C6C9]">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="font-display text-3xl font-semibold text-[#181615]">
              {authStatus?.needsSetup ? 'Initialize Store Admin' : 'Admin Portal'}
            </h1>
            <p className="text-xs text-[#6B5E5B] leading-relaxed">
              {authStatus?.needsSetup
                ? 'Set your private administrator password for Sulman Ajmal’s Smart Lady store dashboard. This one-time setup locks automatically once claimed.'
                : 'Sign in with your administrator password to manage products, inventory, orders, and manual payment verification.'}
            </p>
          </div>

          <form onSubmit={handleClaimOrLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#544A47] mb-1">
                {authStatus?.needsSetup ? 'Create Admin Password *' : 'Admin Password *'}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm focus:outline-none focus:border-[#181615]"
              />
            </div>

            {authStatus?.needsSetup && (
              <div>
                <label className="block text-xs font-medium text-[#544A47] mb-1">
                  Confirm Admin Password *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPasscodeInput}
                  onChange={(e) => setConfirmPasscodeInput(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm focus:outline-none focus:border-[#181615]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-3.5 rounded-lg bg-[#181615] text-[#FAF7F4] text-sm font-semibold hover:bg-[#312C2A] transition-colors disabled:opacity-60"
            >
              {authBusy
                ? 'Verifying...'
                : authStatus?.needsSetup
                ? 'Claim Admin Access'
                : 'Sign In to Admin'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E6DDD7] pb-6">
        <div>
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#8C5B61]">
            Smart Lady Management Console · Gujranwala
          </p>
          <h1 className="font-display text-4xl font-semibold text-[#181615] mt-1">
            Admin Dashboard
          </h1>
        </div>
        <button
          type="button"
          onClick={logoutAdmin}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#DDD2CC] text-xs font-semibold text-[#544A47] hover:text-[#181615] self-start sm:self-auto"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-[#F4ECE8] p-1.5 rounded-xl border border-[#E6DDD7]">
        {[
          { id: 'overview' as const, label: 'Sales & Reports', icon: BarChart3 },
          { id: 'orders' as const, label: `Orders (${data?.orders.length ?? 0})`, icon: ShoppingBag },
          { id: 'products' as const, label: `Products (${data?.products.length ?? 0})`, icon: Package },
          { id: 'customers' as const, label: 'Customers', icon: Users },
          { id: 'coupons' as const, label: 'Coupons', icon: Tag },
          { id: 'settings' as const, label: 'Shipping & Banners', icon: SettingsIcon },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-[#181615] text-[#FAF7F4]'
                  : 'text-[#544A47] hover:text-[#181615]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {loadingDash && !data ? (
        <div className="h-64 rounded-2xl bg-[#F4ECE8] animate-pulse" />
      ) : (
        data && (
          <>
            {/* OVERVIEW TAB */}
            {activeTab === 'overview' && (
              <div className="space-y-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {[
                    {
                      label: 'Total Gross Revenue',
                      value: formatPKR(data.analytics.totalRevenue),
                      sub: `Verified: ${formatPKR(data.analytics.confirmedRevenue)}`,
                    },
                    {
                      label: 'Pending Orders',
                      value: String(data.analytics.pendingOrdersCount),
                      sub: `${data.analytics.totalOrdersCount} total orders`,
                    },
                    {
                      label: 'Payments Awaiting Review',
                      value: String(data.analytics.pendingPaymentsCount),
                      sub: 'Manual EasyPaisa / Bank checks',
                    },
                    {
                      label: 'Registered Customers',
                      value: String(data.analytics.totalCustomersCount),
                      sub: `${data.newsletterCount} newsletter subscribers`,
                    },
                  ].map((kpi) => (
                    <div
                      key={kpi.label}
                      className="bg-white border border-[#EAE1DC] rounded-2xl p-5 space-y-1.5"
                    >
                      <p className="text-xs font-medium text-[#726662]">{kpi.label}</p>
                      <p className="text-2xl font-semibold text-[#181615] tabular-nums">{kpi.value}</p>
                      <p className="text-xs text-[#8C5B61] tabular-nums">{kpi.sub}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Best-Selling Shoes */}
                  <div className="lg:col-span-7 bg-white border border-[#EAE1DC] rounded-2xl p-6 space-y-4">
                    <h2 className="font-display text-2xl font-semibold text-[#181615]">
                      Best-Selling Shoes
                    </h2>
                    {data.analytics.bestSellingShoes.length === 0 ? (
                      <p className="text-sm text-[#6B5E5B]">
                        Sales metrics will populate automatically as customer orders arrive.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                          <thead>
                            <tr className="border-b border-[#EAE1DC] text-xs text-[#726662]">
                              <th className="py-2.5 font-medium">Footwear Style</th>
                              <th className="py-2.5 font-medium text-right">Units Sold</th>
                              <th className="py-2.5 font-medium text-right">Revenue</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#F1EAE5]">
                            {data.analytics.bestSellingShoes.map((row) => (
                              <tr key={row.productId}>
                                <td className="py-3 font-medium text-[#181615]">{row.productName}</td>
                                <td className="py-3 text-right tabular-nums">{row.unitsSold}</td>
                                <td className="py-3 text-right font-semibold tabular-nums">
                                  {formatPKR(row.revenue)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Order Status Breakdown */}
                  <div className="lg:col-span-5 bg-white border border-[#EAE1DC] rounded-2xl p-6 space-y-4">
                    <h2 className="font-display text-2xl font-semibold text-[#181615]">
                      Orders by Status
                    </h2>
                    <div className="space-y-2.5">
                      {ORDER_STATUSES.map((status) => (
                        <div
                          key={status}
                          className="flex items-center justify-between text-sm py-2 border-b border-[#F5EFEA] last:border-0"
                        >
                          <span className="text-[#544A47]">{status}</span>
                          <span className="font-semibold text-[#181615] tabular-nums">
                            {data.analytics.ordersByStatus[status] ?? 0}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ORDERS TAB */}
            {activeTab === 'orders' && (
              <div className="bg-white border border-[#EAE1DC] rounded-2xl overflow-hidden">
                {data.orders.length === 0 ? (
                  <div className="p-10 text-center text-sm text-[#6B5E5B]">
                    No customer orders placed yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-[#FAF7F4] border-b border-[#E6DDD7] text-xs text-[#6B5E5B]">
                        <tr>
                          <th className="px-5 py-3.5 font-medium">Order ID</th>
                          <th className="px-5 py-3.5 font-medium">Customer</th>
                          <th className="px-5 py-3.5 font-medium">Total</th>
                          <th className="px-5 py-3.5 font-medium">Payment</th>
                          <th className="px-5 py-3.5 font-medium">Order Status</th>
                          <th className="px-5 py-3.5 font-medium text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1EAE5]">
                        {data.orders.map((order) => (
                          <tr key={order.id}>
                            <td className="px-5 py-4 font-mono text-xs font-semibold text-[#181615]">
                              {order.orderNumber}
                            </td>
                            <td className="px-5 py-4">
                              <p className="font-semibold text-[#181615]">{order.customerName}</p>
                              <p className="text-xs text-[#726662]">
                                {order.phone} · {order.city}
                              </p>
                            </td>
                            <td className="px-5 py-4 font-semibold tabular-nums">
                              {formatPKR(order.totalAmount)}
                            </td>
                            <td className="px-5 py-4 text-xs">
                              <p className="font-semibold text-[#181615]">{order.payment.method}</p>
                              <p
                                className={`font-medium ${
                                  order.payment.status === 'Approved'
                                    ? 'text-[#4E7A56]'
                                    : order.payment.status === 'Rejected'
                                    ? 'text-[#A33B3B]'
                                    : 'text-[#A46B2E]'
                                }`}
                              >
                                {order.payment.status}
                              </p>
                            </td>
                            <td className="px-5 py-4">
                              <select
                                value={order.status}
                                onChange={(e) =>
                                  handleOrderStatusChange(order.id, e.target.value as OrderStatus)
                                }
                                className="px-2.5 py-1.5 rounded-lg border border-[#DDD2CC] text-xs font-semibold bg-white"
                              >
                                {ORDER_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="px-5 py-4 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setInspectOrder(order);
                                  setVerifyNotes(order.payment.notes || '');
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#181615] text-xs font-semibold text-[#181615] hover:bg-[#F4ECE8]"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Inspect / Verify</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* PRODUCTS TAB */}
            {activeTab === 'products' && (
              <div className="space-y-5">
                <div className="flex justify-between items-center">
                  <p className="text-sm text-[#544A47]">
                    Manage styles, PKR pricing, multiple images, and size/color stock levels.
                  </p>
                  <button
                    type="button"
                    onClick={openNewProductModal}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#181615] text-[#FAF7F4] text-xs font-semibold hover:bg-[#312C2A]"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add New Shoe</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {data.products.map((prod) => (
                    <div
                      key={prod.id}
                      className="bg-white border border-[#EAE1DC] rounded-2xl overflow-hidden flex flex-col"
                    >
                      <div className="aspect-[4/3] bg-[#F4ECE8] overflow-hidden">
                        <SafeImage
                          src={prod.images[0]?.imageUrl || ''}
                          alt={prod.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                        <div>
                          <p className="text-xs text-[#726662]">{prod.categoryName}</p>
                          <h3 className="text-base font-semibold text-[#181615]">{prod.name}</h3>
                          <div className="flex items-baseline gap-2 mt-1 tabular-nums">
                            <span className="text-sm font-semibold text-[#181615]">
                              {formatPKR(prod.salePrice)}
                            </span>
                            {prod.originalPrice > prod.salePrice && (
                              <span className="text-xs text-[#948883] line-through">
                                {formatPKR(prod.originalPrice)}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#544A47] mt-1 tabular-nums">
                            Total Stock: {prod.stockQuantity} pairs
                          </p>
                        </div>

                        <div className="flex items-center gap-2 pt-3 border-t border-[#F1EAE5]">
                          <button
                            type="button"
                            onClick={() => openEditProductModal(prod)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-[#DDD2CC] text-xs font-semibold text-[#181615] hover:bg-[#F4ECE8]"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setInventoryProduct(prod);
                              setInventoryDraft(
                                prod.inventory.map((i) => ({
                                  size: i.size,
                                  color: i.color,
                                  stockQuantity: i.stockQuantity,
                                }))
                              );
                            }}
                            className="flex-1 py-2 rounded-lg border border-[#DDD2CC] text-xs font-semibold text-[#181615] hover:bg-[#F4ECE8]"
                          >
                            Inventory
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(prod.id, prod.name)}
                            aria-label={`Delete ${prod.name}`}
                            className="p-2 rounded-lg border border-[#DDD2CC] text-[#8F2929] hover:bg-[#FDF2F2]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CUSTOMERS TAB */}
            {activeTab === 'customers' && (
              <div className="space-y-6">
                <div className="bg-white border border-[#EAE1DC] rounded-2xl p-6 space-y-4">
                  <h2 className="font-display text-2xl font-semibold text-[#181615]">
                    Registered Customers ({data.customers.length})
                  </h2>
                  {data.customers.length === 0 ? (
                    <p className="text-sm text-[#6B5E5B]">No registered customer accounts yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead>
                          <tr className="border-b border-[#EAE1DC] text-xs text-[#726662]">
                            <th className="py-2.5 font-medium">Name</th>
                            <th className="py-2.5 font-medium">Email</th>
                            <th className="py-2.5 font-medium">Phone</th>
                            <th className="py-2.5 font-medium">City</th>
                            <th className="py-2.5 font-medium">Joined</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1EAE5]">
                          {data.customers.map((c) => (
                            <tr key={c.id}>
                              <td className="py-3 font-semibold text-[#181615]">{c.fullName}</td>
                              <td className="py-3 text-[#544A47]">{c.email}</td>
                              <td className="py-3 text-[#544A47]">{c.phone || '—'}</td>
                              <td className="py-3 text-[#544A47]">{c.city || '—'}</td>
                              <td className="py-3 text-xs text-[#726662]">
                                {new Date(c.createdAt).toLocaleDateString('en-PK')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="bg-white border border-[#EAE1DC] rounded-2xl p-6 space-y-4">
                  <h2 className="font-display text-2xl font-semibold text-[#181615]">
                    Customer Contact Inquiries ({data.inquiries.length})
                  </h2>
                  {data.inquiries.length === 0 ? (
                    <p className="text-sm text-[#6B5E5B]">No inquiries received yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {data.inquiries.map((inq) => (
                        <div key={inq.id} className="p-4 rounded-xl bg-[#FAF7F4] border border-[#E6DDD7] text-sm">
                          <div className="flex justify-between text-xs text-[#726662] mb-1">
                            <span className="font-semibold text-[#181615]">
                              {inq.name} · {inq.subject}
                            </span>
                            <span>{new Date(inq.createdAt).toLocaleDateString('en-PK')}</span>
                          </div>
                          <p className="text-[#4A413E]">{inq.message}</p>
                          <p className="text-xs text-[#726662] mt-1">
                            {inq.phone} {inq.email ? `· ${inq.email}` : ''}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* COUPONS TAB */}
            {activeTab === 'coupons' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <form
                  onSubmit={handleCreateCoupon}
                  className="lg:col-span-5 bg-white border border-[#EAE1DC] rounded-2xl p-6 space-y-4"
                >
                  <h2 className="font-display text-2xl font-semibold text-[#181615]">
                    Create Discount Coupon
                  </h2>
                  <div>
                    <label className="block text-xs font-medium text-[#544A47] mb-1">Coupon Code *</label>
                    <input
                      type="text"
                      required
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      placeholder="EID20"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm font-mono uppercase"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#544A47] mb-1">Type</label>
                      <select
                        value={couponType}
                        onChange={(e) => setCouponType(e.target.value as 'percentage' | 'fixed')}
                        className="w-full px-3 py-2.5 rounded-lg border border-[#DDD2CC] text-sm bg-white"
                      >
                        <option value="percentage">Percentage (%)</option>
                        <option value="fixed">Flat PKR</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#544A47] mb-1">Value *</label>
                      <input
                        type="number"
                        required
                        min={1}
                        value={couponVal}
                        onChange={(e) => setCouponVal(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-lg border border-[#DDD2CC] text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#544A47] mb-1">
                      Minimum Order (PKR)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={couponMin}
                      onChange={(e) => setCouponMin(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-3 rounded-lg bg-[#181615] text-[#FAF7F4] text-xs font-semibold hover:bg-[#312C2A]"
                  >
                    Create Coupon
                  </button>
                </form>

                <div className="lg:col-span-7 bg-white border border-[#EAE1DC] rounded-2xl divide-y divide-[#F1EAE5]">
                  {data.coupons.map((c) => (
                    <div key={c.id} className="p-5 flex items-center justify-between gap-4">
                      <div>
                        <p className="font-mono text-base font-semibold text-[#181615]">{c.code}</p>
                        <p className="text-xs text-[#6B5E5B]">
                          {c.discountType === 'percentage'
                            ? `${c.discountValue}% Off`
                            : `${formatPKR(c.discountValue)} Off`}{' '}
                          · Min Order {formatPKR(c.minOrderAmount)} · Used {c.usageCount}×
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleCoupon(c.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                            c.isActive
                              ? 'border-[#5E7460] text-[#5E7460]'
                              : 'border-[#DDD2CC] text-[#726662]'
                          }`}
                        >
                          {c.isActive ? 'Active' : 'Paused'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCoupon(c.id)}
                          className="p-2 text-[#8F2929] hover:bg-[#FDF2F2] rounded-lg"
                          aria-label={`Delete ${c.code}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SETTINGS & BANNERS TAB */}
            {activeTab === 'settings' && settingsDraft && (
              <form
                onSubmit={handleSaveSettings}
                className="bg-white border border-[#EAE1DC] rounded-2xl p-6 sm:p-8 max-w-2xl space-y-5"
              >
                <h2 className="font-display text-2xl font-semibold text-[#181615]">
                  Shipping Rules &amp; Homepage Banners
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#544A47] mb-1">
                      Standard Shipping Charge (PKR)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={settingsDraft.shippingCharge}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, shippingCharge: Number(e.target.value) })
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#544A47] mb-1">
                      Free Delivery Threshold (PKR)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={settingsDraft.freeDeliveryThreshold}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          freeDeliveryThreshold: Number(e.target.value),
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#544A47] mb-1">
                    Homepage Hero Heading
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.heroTitle}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, heroTitle: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#544A47] mb-1">
                    Homepage Hero Subtitle
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.heroSubtitle}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, heroSubtitle: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#544A47] mb-1">
                    Top Announcement Banner Text
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.announcementText}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, announcementText: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm"
                  />
                </div>

                <label className="inline-flex items-center gap-2 text-sm text-[#181615]">
                  <input
                    type="checkbox"
                    checked={settingsDraft.showAnnouncement}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, showAnnouncement: e.target.checked })
                    }
                  />
                  <span>Show top announcement banner</span>
                </label>

                <div>
                  <button
                    type="submit"
                    className="px-7 py-3 rounded-lg bg-[#181615] text-[#FAF7F4] text-xs font-semibold hover:bg-[#312C2A]"
                  >
                    Save Store Configuration
                  </button>
                </div>
              </form>
            )}
          </>
        )
      )}

      {/* ORDER PAYMENT VERIFICATION MODAL */}
      {inspectOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-[#181615]/60" onClick={() => setInspectOrder(null)} />
          <div className="relative w-full max-w-xl bg-white rounded-2xl border border-[#E6DDD7] p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-[#F1EAE5] pb-4">
              <div>
                <p className="font-mono text-sm font-semibold text-[#181615]">
                  {inspectOrder.orderNumber}
                </p>
                <p className="text-xs text-[#726662]">
                  {inspectOrder.customerName} · {inspectOrder.phone} · {inspectOrder.city}
                </p>
              </div>
              <button type="button" onClick={() => setInspectOrder(null)} className="p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs space-y-1 text-[#544A47]">
              <p>
                <strong>Address:</strong> {inspectOrder.address}
                {inspectOrder.postalCode ? ` (${inspectOrder.postalCode})` : ''}
              </p>
              <p>
                <strong>Payment Method:</strong> {inspectOrder.payment.method} ·{' '}
                <strong>TID / Ref:</strong> {inspectOrder.payment.transactionRef || 'Not entered'}
              </p>
              <p>
                <strong>Total Payable:</strong>{' '}
                <span className="font-semibold text-[#181615]">
                  {formatPKR(inspectOrder.totalAmount)}
                </span>
              </p>
            </div>

            {inspectOrder.payment.screenshotUrl ? (
              <div className="rounded-xl border border-[#E6DDD7] overflow-hidden bg-[#FAF7F4]">
                <img
                  src={inspectOrder.payment.screenshotUrl}
                  alt="Customer payment screenshot"
                  className="w-full max-h-72 object-contain"
                />
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-[#FAF7F4] text-xs text-[#6B5E5B]">
                No screenshot uploaded (customer provided Transaction Reference only).
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#544A47] mb-1">
                Verification Notes
              </label>
              <input
                type="text"
                value={verifyNotes}
                onChange={(e) => setVerifyNotes(e.target.value)}
                placeholder="e.g. Verified in Meezan Bank / EasyPaisa statement"
                className="w-full px-3.5 py-2 rounded-lg border border-[#DDD2CC] text-xs"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => handlePaymentDecision(inspectOrder.id, 'Approved')}
                className="flex-1 py-2.5 rounded-lg bg-[#181615] text-[#FAF7F4] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4 text-[#E9C6C9]" />
                <span>Approve Payment</span>
              </button>
              <button
                type="button"
                onClick={() => handlePaymentDecision(inspectOrder.id, 'Rejected')}
                className="flex-1 py-2.5 rounded-lg border border-[#A33B3B] text-[#A33B3B] text-xs font-semibold hover:bg-[#FDF2F2]"
              >
                Reject Payment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT PRODUCT MODAL */}
      {showProductForm && data && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-[#181615]/60" onClick={() => setShowProductForm(false)} />
          <form
            onSubmit={handleSaveProduct}
            className="relative w-full max-w-2xl bg-white rounded-2xl border border-[#E6DDD7] p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#F1EAE5] pb-3">
              <h2 className="font-display text-2xl font-semibold text-[#181615]">
                {editingProduct ? `Edit: ${editingProduct.name}` : 'Add New Footwear'}
              </h2>
              <button type="button" onClick={() => setShowProductForm(false)} className="p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#544A47] mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#544A47] mb-1">Category *</label>
                <select
                  value={prodCategoryId}
                  onChange={(e) => setProdCategoryId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm bg-white"
                >
                  {data.categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#544A47] mb-1">Original Price (PKR) *</label>
                <input
                  type="number"
                  required
                  min={100}
                  value={prodOrigPrice}
                  onChange={(e) => setProdOrigPrice(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#544A47] mb-1">Sale Price (PKR) *</label>
                <input
                  type="number"
                  required
                  min={100}
                  value={prodSalePrice}
                  onChange={(e) => setProdSalePrice(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#544A47] mb-1">Description</label>
              <textarea
                rows={3}
                value={prodDesc}
                onChange={(e) => setProdDesc(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#544A47] mb-1.5">Available Sizes (EU)</label>
              <div className="flex flex-wrap gap-2">
                {SHOE_SIZES.map((sz) => {
                  const checked = prodSizes.includes(sz);
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() =>
                        setProdSizes((prev) =>
                          checked ? prev.filter((x) => x !== sz) : [...prev, sz].sort((a, b) => a - b)
                        )
                      }
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                        checked
                          ? 'bg-[#181615] text-[#FAF7F4] border-[#181615]'
                          : 'border-[#DDD2CC] text-[#544A47]'
                      }`}
                    >
                      EU {sz}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#544A47] mb-1">
                  Colors (Name:#Hex, comma-separated)
                </label>
                <input
                  type="text"
                  value={prodColorsText}
                  onChange={(e) => setProdColorsText(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-xs"
                />
              </div>
              {!editingProduct && (
                <div>
                  <label className="block text-xs font-medium text-[#544A47] mb-1">
                    Initial Stock per Size/Color
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={prodDefaultStock}
                    onChange={(e) => setProdDefaultStock(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm"
                  />
                </div>
              )}
            </div>

            {/* Multiple Product Images */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-[#544A47]">Product Images</label>
              <div className="flex flex-wrap gap-2 items-center">
                {prodImageUrls.map((url, idx) => (
                  <div key={`${url}-${idx}`} className="relative w-16 h-16 rounded-lg overflow-hidden border">
                    <img src={url} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setProdImageUrls((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-0.5 right-0.5 bg-white/90 rounded-full p-0.5 text-[#181615]"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-dashed border-[#B5A49C] text-xs font-semibold cursor-pointer hover:bg-[#FAF7F4]">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingImage ? 'Uploading...' : 'Upload Image'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleProductImageUpload}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap gap-5 pt-1 text-sm">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={prodNewArrival}
                  onChange={(e) => setProdNewArrival(e.target.checked)}
                />
                <span>New Arrival</span>
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={prodBestSeller}
                  onChange={(e) => setProdBestSeller(e.target.checked)}
                />
                <span>Best Seller</span>
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-[#F1EAE5]">
              <button
                type="button"
                onClick={() => setShowProductForm(false)}
                className="px-4 py-2.5 rounded-lg border border-[#DDD2CC] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProduct}
                className="px-6 py-2.5 rounded-lg bg-[#181615] text-[#FAF7F4] text-xs font-semibold hover:bg-[#312C2A] disabled:opacity-60"
              >
                {savingProduct ? 'Saving...' : 'Save Product'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* INVENTORY MATRIX MODAL */}
      {inventoryProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-[#181615]/60" onClick={() => setInventoryProduct(null)} />
          <div className="relative w-full max-w-xl bg-white rounded-2xl border border-[#E6DDD7] p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#F1EAE5] pb-3">
              <h2 className="font-display text-2xl font-semibold text-[#181615]">
                Stock Matrix · {inventoryProduct.name}
              </h2>
              <button type="button" onClick={() => setInventoryProduct(null)} className="p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {inventoryDraft.map((item, idx) => (
                <div
                  key={`${item.color}-${item.size}`}
                  className="flex items-center justify-between gap-4 py-2 border-b border-[#F5EFEA] text-sm"
                >
                  <span>
                    {item.color} · <strong>EU {item.size}</strong>
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={item.stockQuantity}
                    onChange={(e) => {
                      const val = Math.max(0, Number(e.target.value) || 0);
                      setInventoryDraft((prev) =>
                        prev.map((row, rIdx) => (rIdx === idx ? { ...row, stockQuantity: val } : row))
                      );
                    }}
                    className="w-24 px-3 py-1.5 rounded-lg border border-[#DDD2CC] text-sm tabular-nums text-right"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setInventoryProduct(null)}
                className="px-4 py-2 rounded-lg border border-[#DDD2CC] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveInventory}
                className="px-6 py-2 rounded-lg bg-[#181615] text-[#FAF7F4] text-xs font-semibold"
              >
                Update Inventory
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
