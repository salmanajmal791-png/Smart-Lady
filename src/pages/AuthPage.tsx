import { useEffect, useState, type FormEvent } from 'react';
import { LogOut, MapPin, Package, Plus, Trash2, User } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import type { Address, Order, Profile } from '../types.ts';
import { buildWhatsAppOrderUrl, formatPKR, PAKISTAN_CITIES } from '../utils/format.ts';

export function AuthPage() {
  const { authToken, profile, setCustomerSession, logoutCustomer, showToast, navigate } = useStore();
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Login / Register state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Lahore');
  const [loadingAuth, setLoadingAuth] = useState(false);

  // Account dashboard state
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loadingAccount, setLoadingAccount] = useState(false);

  // New Address form
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrCity, setAddrCity] = useState('Lahore');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrPostal, setAddrPostal] = useState('');

  useEffect(() => {
    if (!authToken) return;
    let active = true;
    async function loadAccount() {
      setLoadingAccount(true);
      try {
        const res = await fetch('/api/profile', {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (!res.ok) throw new Error('Unable to load account details');
        const data = (await res.json()) as {
          profile: Profile;
          orders: Order[];
          addresses: Address[];
        };
        if (!active) return;
        setOrders(data.orders || []);
        setAddresses(data.addresses || []);
        setAddrName(data.profile.fullName || '');
        setAddrPhone(data.profile.phone || '');
        setAddrCity(data.profile.city || 'Lahore');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Account fetch error', 'error');
      } finally {
        if (active) setLoadingAccount(false);
      }
    }
    void loadAccount();
    return () => {
      active = false;
    };
  }, [authToken, showToast]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoadingAuth(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body =
        mode === 'login'
          ? { email, password }
          : { email, password, fullName, phone, city };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as { token?: string; profile?: Profile; error?: string };
      if (!res.ok || !data.token || !data.profile) {
        throw new Error(data.error || 'Authentication failed');
      }
      setCustomerSession(data.token, data.profile);
      showToast(mode === 'login' ? `Welcome back, ${data.profile.fullName}` : 'Account created!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Authentication failed', 'error');
    } finally {
      setLoadingAuth(false);
    }
  };

  const handleCreateAddress = async (e: FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    try {
      const res = await fetch('/api/addresses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          label: addrLabel,
          fullName: addrName,
          phone: addrPhone,
          city: addrCity,
          streetAddress: addrStreet,
          postalCode: addrPostal,
        }),
      });
      const data = (await res.json()) as Address & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not save address');
      setAddresses((prev) => [...prev, data]);
      setAddrStreet('');
      setAddrPostal('');
      setShowAddAddress(false);
      showToast('Delivery address saved');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save address', 'error');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!authToken) return;
    try {
      const res = await fetch(`/api/addresses/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) throw new Error('Could not delete address');
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      showToast('Address removed', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  if (authToken && profile) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E6DDD7] pb-6">
          <div>
            <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#8C5B61]">
              Customer Account
            </p>
            <h1 className="font-display text-4xl font-semibold text-[#181615] mt-1">
              Welcome, {profile.fullName}
            </h1>
            <p className="text-xs text-[#6B5E5B] mt-1">
              {profile.email} {profile.city ? `· ${profile.city}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="px-4 py-2.5 rounded-lg bg-[#181615] text-[#FAF7F4] text-xs font-semibold"
            >
              Continue Shopping
            </button>
            <button
              type="button"
              onClick={logoutCustomer}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#DDD2CC] text-xs font-semibold text-[#544A47] hover:text-[#181615]"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Private Orders */}
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#181615] flex items-center gap-2">
              <Package className="w-5 h-5 text-[#8C5B61]" />
              <span>Your Orders</span>
            </h2>

            {loadingAccount ? (
              <div className="h-40 rounded-2xl bg-[#F4ECE8] animate-pulse" />
            ) : orders.length === 0 ? (
              <div className="bg-white border border-[#EAE1DC] rounded-2xl p-8 text-center space-y-3">
                <p className="text-sm text-[#6B5E5B]">You have not placed any orders yet.</p>
                <button
                  type="button"
                  onClick={() => navigate('/shop')}
                  className="px-5 py-2.5 rounded-lg bg-[#181615] text-[#FAF7F4] text-xs font-semibold"
                >
                  Explore Collection
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white border border-[#EAE1DC] rounded-2xl p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1EAE5] pb-3">
                      <div>
                        <span className="font-mono text-sm font-semibold text-[#181615]">
                          {order.orderNumber}
                        </span>
                        <p className="text-xs text-[#726662]">
                          {new Date(order.createdAt).toLocaleDateString('en-PK', {
                            dateStyle: 'medium',
                          })}
                        </p>
                      </div>
                      <div className="text-right text-xs">
                        <p className="font-semibold text-[#181615]">Order: {order.status}</p>
                        <p className="text-[#8C5B61]">Payment: {order.payment.status}</p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex justify-between text-xs text-[#544A47]">
                          <span>
                            {item.productName} (EU {item.size}, {item.color}) × {item.quantity}
                          </span>
                          <span className="font-semibold text-[#181615] tabular-nums">
                            {formatPKR(item.unitPrice * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#F1EAE5]">
                      <span className="text-sm font-semibold text-[#181615] tabular-nums">
                        Total: {formatPKR(order.totalAmount)} ({order.payment.method})
                      </span>
                      <a
                        href={buildWhatsAppOrderUrl({
                          customerName: order.customerName,
                          orderNumber: order.orderNumber,
                          items: order.items,
                          totalAmount: order.totalAmount,
                          paymentMethod: order.payment.method,
                          address: order.address,
                          city: order.city,
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-[#8C5B61] hover:text-[#181615] underline"
                      >
                        WhatsApp Support
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Saved Delivery Addresses */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#181615] flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#8C5B61]" />
                <span>Saved Addresses</span>
              </h2>
              <button
                type="button"
                onClick={() => setShowAddAddress((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#181615] hover:text-[#9F555E]"
              >
                <Plus className="w-4 h-4" />
                <span>Add Address</span>
              </button>
            </div>

            {showAddAddress && (
              <form
                onSubmit={handleCreateAddress}
                className="bg-white border border-[#EAE1DC] rounded-2xl p-5 space-y-3"
              >
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={addrLabel}
                    onChange={(e) => setAddrLabel(e.target.value)}
                    placeholder="Label (Home / Office)"
                    className="px-3 py-2 rounded-lg border border-[#DDD2CC] text-xs"
                  />
                  <select
                    value={addrCity}
                    onChange={(e) => setAddrCity(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-[#DDD2CC] text-xs bg-white"
                  >
                    {PAKISTAN_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  required
                  value={addrName}
                  onChange={(e) => setAddrName(e.target.value)}
                  placeholder="Recipient Full Name"
                  className="w-full px-3 py-2 rounded-lg border border-[#DDD2CC] text-xs"
                />
                <input
                  type="tel"
                  required
                  value={addrPhone}
                  onChange={(e) => setAddrPhone(e.target.value)}
                  placeholder="Phone Number"
                  className="w-full px-3 py-2 rounded-lg border border-[#DDD2CC] text-xs"
                />
                <input
                  type="text"
                  required
                  value={addrStreet}
                  onChange={(e) => setAddrStreet(e.target.value)}
                  placeholder="Complete Street Address"
                  className="w-full px-3 py-2 rounded-lg border border-[#DDD2CC] text-xs"
                />
                <input
                  type="text"
                  value={addrPostal}
                  onChange={(e) => setAddrPostal(e.target.value)}
                  placeholder="Postal Code (optional)"
                  className="w-full px-3 py-2 rounded-lg border border-[#DDD2CC] text-xs"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-lg bg-[#181615] text-[#FAF7F4] text-xs font-semibold"
                >
                  Save Address
                </button>
              </form>
            )}

            <div className="space-y-3">
              {addresses.length === 0 ? (
                <div className="bg-white border border-[#EAE1DC] rounded-2xl p-6 text-xs text-[#6B5E5B]">
                  No saved addresses yet. Add one for faster checkouts.
                </div>
              ) : (
                addresses.map((addr) => (
                  <div
                    key={addr.id}
                    className="bg-white border border-[#EAE1DC] rounded-xl p-4 flex items-start justify-between gap-3"
                  >
                    <div className="text-xs space-y-1">
                      <p className="font-semibold text-[#181615]">
                        {addr.label} · {addr.fullName}
                      </p>
                      <p className="text-[#544A47]">{addr.streetAddress}</p>
                      <p className="text-[#726662]">
                        {addr.city} {addr.postalCode ? `(${addr.postalCode})` : ''} · {addr.phone}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      aria-label="Delete address"
                      className="text-[#948883] hover:text-[#181615] p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <div className="bg-white border border-[#EAE1DC] rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-11 h-11 mx-auto rounded-full bg-[#F4ECE8] flex items-center justify-center text-[#8C5B61]">
            <User className="w-5 h-5" />
          </div>
          <h1 className="font-display text-3xl font-semibold text-[#181615]">
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </h1>
          <p className="text-xs text-[#6B5E5B]">
            Access your private orders, saved delivery addresses, and faster checkout.
          </p>
        </div>

        <div className="grid grid-cols-2 p-1 bg-[#F4ECE8] rounded-xl">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
              mode === 'login' ? 'bg-[#181615] text-[#FAF7F4]' : 'text-[#544A47]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
              mode === 'register' ? 'bg-[#181615] text-[#FAF7F4]' : 'text-[#544A47]'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleAuthSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-medium text-[#544A47] mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ayesha Malik"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm focus:outline-none focus:border-[#181615]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#544A47] mb-1">Phone</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0300 1234567"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm focus:outline-none focus:border-[#181615]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#544A47] mb-1">City</label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm bg-white focus:outline-none focus:border-[#181615]"
                  >
                    {PAKISTAN_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-[#544A47] mb-1">Email Address *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ayesha@example.com"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm focus:outline-none focus:border-[#181615]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#544A47] mb-1">Password *</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm focus:outline-none focus:border-[#181615]"
            />
          </div>

          <button
            type="submit"
            disabled={loadingAuth}
            className="w-full py-3.5 rounded-lg bg-[#181615] text-[#FAF7F4] text-sm font-semibold hover:bg-[#312C2A] transition-colors disabled:opacity-60"
          >
            {loadingAuth
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : 'Create Account'}
          </button>
        </form>

        <div className="pt-4 border-t border-[#F1EAE5] text-center">
          <button
            type="button"
            onClick={() => navigate('/admin')}
            className="text-xs font-medium text-[#8C5B61] hover:text-[#181615]"
          >
            Store Owner / Admin Portal →
          </button>
        </div>
      </div>
    </div>
  );
}
