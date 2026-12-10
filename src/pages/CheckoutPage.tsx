import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  CheckCircle2,
  Copy,
  CreditCard,
  Image as ImageIcon,
  MessageCircle,
  ShieldCheck,
  Tag,
  Upload,
} from 'lucide-react';
import { SafeImage } from '../components/SafeImage.tsx';
import { useStore } from '../context/StoreContext.tsx';
import type { Order, PaymentMethod } from '../types.ts';
import { buildWhatsAppOrderUrl, formatPKR, PAKISTAN_CITIES } from '../utils/format.ts';

interface PaymentOptionInfo {
  method: PaymentMethod;
  subtitle: string;
  accountTitle: string;
  accountNumber: string;
  iban?: string;
  instructions: string;
}

const PAYMENT_OPTIONS: PaymentOptionInfo[] = [
  {
    method: 'EasyPaisa',
    subtitle: 'Manual Wallet Transfer',
    accountTitle: 'SULMAN AJMAL',
    accountNumber: '03137864005',
    instructions:
      'Open your EasyPaisa app, select Send Money -> EasyPaisa Transfer, enter 03137864005 (SULMAN AJMAL), send the exact total, and upload your receipt screenshot below.',
  },
  {
    method: 'JazzCash',
    subtitle: 'Manual Wallet Transfer',
    accountTitle: 'SULMAN AJMAL',
    accountNumber: '03009449651',
    instructions:
      'Open your JazzCash app or dial *786#, transfer the exact order total to 03009449651 (SULMAN AJMAL), note the TID, and attach your confirmation screenshot below.',
  },
  {
    method: 'SadaPay',
    subtitle: 'Instant Raast / Mobile Transfer',
    accountTitle: 'SULMAN AJMAL',
    accountNumber: '03009449651',
    instructions:
      'In your SadaPay app, send the exact order amount to 03009449651 (SULMAN AJMAL) and upload the payment receipt screenshot for manual verification.',
  },
  {
    method: 'NayaPay',
    subtitle: 'Instant Wallet Transfer',
    accountTitle: 'SULMAN AJMAL',
    accountNumber: '03009449651',
    instructions:
      'In NayaPay, transfer the exact order total to 03009449651 (SULMAN AJMAL) and attach your transfer screenshot below.',
  },
  {
    method: 'Bank Transfer',
    subtitle: 'IBAN / Interbank Funds Transfer (IBFT)',
    accountTitle: 'SULMAN AJMAL',
    accountNumber: '09080103170980',
    iban: 'PK66MEZN0009080103170980',
    instructions:
      'Transfer via your banking app using Account Number 09080103170980 or IBAN PK66MEZN0009080103170980 (Title: SULMAN AJMAL). Upload your IBFT receipt below.',
  },
];

export function CheckoutPage() {
  const {
    cart,
    cartSubtotal,
    settings,
    clearCart,
    authToken,
    profile,
    navigate,
    showToast,
    refreshStorefront,
  } = useStore();

  const [customerName, setCustomerName] = useState(profile?.fullName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [email, setEmail] = useState(profile?.email || '');
  const [city, setCity] = useState(profile?.city || 'Lahore');
  const [address, setAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [orderNotes, setOrderNotes] = useState('');

  // Discount Code
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number } | null>(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  // Payment
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('EasyPaisa');
  const [transactionRef, setTransactionRef] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [uploadingProof, setUploadingProof] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Completed Order Confirmation State
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const selectedPaymentInfo = PAYMENT_OPTIONS.find((o) => o.method === paymentMethod)!;
  const discountAmount = appliedCoupon?.discountAmount ?? 0;
  const discountedSubtotal = Math.max(0, cartSubtotal - discountAmount);
  const shippingCharge =
    cartSubtotal === 0
      ? 0
      : discountedSubtotal >= settings.freeDeliveryThreshold
      ? 0
      : settings.shippingCharge;
  const finalTotal = discountedSubtotal + shippingCharge;

  const copyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      showToast(`${label} copied to clipboard`);
    } catch {
      showToast(`${label}: ${value}`, 'info');
    }
  };

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    setValidatingCoupon(true);
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponInput, subtotal: cartSubtotal }),
      });
      const data = (await res.json()) as {
        code?: string;
        discountAmount?: number;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Invalid coupon');
      setAppliedCoupon({
        code: data.code!,
        discountAmount: data.discountAmount!,
      });
      showToast(`Code ${data.code} applied (-${formatPKR(data.discountAmount!)})`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Coupon could not be applied', 'error');
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleProofUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('Please select a JPG, PNG, or WebP screenshot.', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Screenshot must be smaller than 5 MB.', 'error');
      return;
    }

    setUploadingProof(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch('/api/uploads/payment-proof', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageData: reader.result }),
        });
        const data = (await res.json()) as { url?: string; error?: string };
        if (!res.ok) throw new Error(data.error || 'Upload failed');
        setScreenshotUrl(data.url!);
        showToast('Payment screenshot uploaded');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Screenshot upload failed', 'error');
      } finally {
        setUploadingProof(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePlaceOrder = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!screenshotUrl && !transactionRef.trim()) {
      setErrorMsg('Please upload your payment screenshot or enter your Transaction ID before placing the order.');
      return;
    }

    setPlacingOrder(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customerName,
          phone,
          email,
          city,
          address,
          postalCode,
          orderNotes,
          discountCode: appliedCoupon?.code || '',
          paymentMethod,
          transactionRef,
          screenshotUrl,
          items: cart.map((item) => ({
            productId: item.productId,
            size: item.size,
            color: item.color,
            quantity: item.quantity,
          })),
        }),
      });
      const data = (await res.json()) as Order & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not place order');
      setConfirmedOrder(data);
      clearCart();
      void refreshStorefront();
      showToast(`Order ${data.orderNumber} submitted for verification!`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Checkout failed';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setPlacingOrder(false);
    }
  };

  if (confirmedOrder) {
    const whatsappUrl = buildWhatsAppOrderUrl({
      customerName: confirmedOrder.customerName,
      orderNumber: confirmedOrder.orderNumber,
      items: confirmedOrder.items,
      totalAmount: confirmedOrder.totalAmount,
      paymentMethod: confirmedOrder.payment.method,
      address: confirmedOrder.address,
      city: confirmedOrder.city,
    });

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="bg-white border border-[#EAE1DC] rounded-2xl p-6 sm:p-10 space-y-7">
          <div className="flex items-start gap-4 border-b border-[#F1EAE5] pb-6">
            <div className="w-12 h-12 rounded-full bg-[#F4ECE8] flex items-center justify-center text-[#5E7460] shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#8C5B61]">
                Order Received · Payment {confirmedOrder.payment.status}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#181615] mt-1">
                Thank You, {confirmedOrder.customerName}
              </h1>
              <p className="text-sm text-[#544A47] mt-1.5">
                Order Reference:{' '}
                <span className="font-mono font-semibold text-[#181615]">{confirmedOrder.orderNumber}</span>
              </p>
            </div>
          </div>

          <div className="bg-[#FAF7F4] border border-[#E6DDD7] rounded-xl p-5 space-y-3">
            <p className="text-sm font-semibold text-[#181615]">
              Next Step: Confirm Your Manual Transfer on WhatsApp
            </p>
            <p className="text-xs text-[#544A47] leading-relaxed">
              Your {confirmedOrder.payment.method} payment is marked as{' '}
              <strong>Pending Verification</strong>. Tap the button below to send your order details
              directly to Sulman Ajmal's WhatsApp Business desk (+92 320 947334) for fast approval and dispatch.
            </p>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2.5 w-full sm:w-auto px-6 py-3.5 rounded-lg bg-[#181615] text-[#FAF7F4] text-sm font-semibold hover:bg-[#312C2A] transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#E9C6C9]" />
              <span>Confirm Order on WhatsApp</span>
            </a>
          </div>

          <div className="space-y-3 text-sm">
            <h2 className="font-display text-2xl font-semibold text-[#181615]">Order Receipt</h2>
            <div className="divide-y divide-[#F1EAE5] border border-[#EAE1DC] rounded-xl bg-white">
              {confirmedOrder.items.map((item) => (
                <div key={item.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold text-[#181615]">{item.productName}</p>
                    <p className="text-xs text-[#726662]">
                      EU {item.size} · {item.color} · Qty {item.quantity}
                    </p>
                  </div>
                  <span className="font-semibold text-[#181615] tabular-nums">
                    {formatPKR(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
              <div className="p-4 bg-[#FAF7F4] space-y-1.5 text-xs text-[#544A47]">
                <div className="flex justify-between">
                  <span>Payment Method</span>
                  <span className="font-semibold text-[#181615]">{confirmedOrder.payment.method}</span>
                </div>
                <div className="flex justify-between">
                  <span>Shipping ({confirmedOrder.city})</span>
                  <span className="font-semibold text-[#181615] tabular-nums">
                    {confirmedOrder.shippingCharge === 0 ? 'Free' : formatPKR(confirmedOrder.shippingCharge)}
                  </span>
                </div>
                {confirmedOrder.discountAmount > 0 && (
                  <div className="flex justify-between text-[#9F555E]">
                    <span>Discount ({confirmedOrder.discountCode})</span>
                    <span className="tabular-nums">-{formatPKR(confirmedOrder.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-semibold text-[#181615] pt-2 border-t border-[#E6DDD7]">
                  <span>Total Payable</span>
                  <span className="tabular-nums">{formatPKR(confirmedOrder.totalAmount)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/track-order')}
              className="px-5 py-2.5 rounded-lg border border-[#181615] text-xs font-semibold text-[#181615] hover:bg-[#F4ECE8]"
            >
              Track Order Status
            </button>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="px-5 py-2.5 rounded-lg text-xs font-semibold text-[#544A47] hover:text-[#181615]"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold text-[#181615]">Your bag is empty</h1>
        <p className="text-sm text-[#6B5E5B]">Add shoes to your shopping bag before checking out.</p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-7 py-3 rounded-lg bg-[#181615] text-[#FAF7F4] text-xs font-semibold"
        >
          Browse Collection
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="border-b border-[#E6DDD7] pb-6 mb-8">
        <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#8C5B61]">
          Nationwide Pakistan Checkout
        </p>
        <h1 className="font-display text-4xl font-semibold text-[#181615] mt-1">
          Delivery &amp; Manual Payment
        </h1>
      </div>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Delivery & Payment Details */}
        <div className="lg:col-span-7 space-y-6">
          {errorMsg && (
            <div className="p-4 rounded-xl bg-[#FDF2F2] border border-[#E5B7B7] text-sm text-[#8F2929]">
              {errorMsg}
            </div>
          )}

          {/* 1. Delivery Address */}
          <section className="bg-white border border-[#EAE1DC] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#181615]">1. Delivery Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#544A47] mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Fatima Tariq"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm focus:outline-none focus:border-[#181615]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#544A47] mb-1">Phone / WhatsApp Number *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0300 1234567"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm focus:outline-none focus:border-[#181615]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#544A47] mb-1">Email (optional)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="fatima@example.com"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm focus:outline-none focus:border-[#181615]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#544A47] mb-1">City *</label>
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
                  <option value="Other">Other City in Pakistan</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#544A47] mb-1">Complete Delivery Address *</label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House 14-B, Street 6, Gulberg III"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm focus:outline-none focus:border-[#181615]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#544A47] mb-1">Postal Code (optional)</label>
                <input
                  type="text"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="54660"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm focus:outline-none focus:border-[#181615]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#544A47] mb-1">Order Notes (optional)</label>
                <input
                  type="text"
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="Call before courier arrival"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm focus:outline-none focus:border-[#181615]"
                />
              </div>
            </div>
          </section>

          {/* 2. Manual Pakistani Payment Options */}
          <section className="bg-white border border-[#EAE1DC] rounded-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#181615]">2. Payment Method</h2>
                <p className="text-xs text-[#6B5E5B] mt-0.5">
                  Manual verification transfer — payments are verified by our team before dispatch.
                </p>
              </div>
              <CreditCard className="w-5 h-5 text-[#8C5B61] shrink-0" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {PAYMENT_OPTIONS.map((option) => {
                const active = paymentMethod === option.method;
                return (
                  <button
                    key={option.method}
                    type="button"
                    onClick={() => setPaymentMethod(option.method)}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      active
                        ? 'border-[#181615] bg-[#FAF7F4]'
                        : 'border-[#E6DDD7] hover:border-[#181615]'
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#181615]">{option.method}</p>
                    <p className="text-[11px] text-[#726662] mt-0.5">{option.subtitle}</p>
                  </button>
                );
              })}
            </div>

            {/* Account Instructions Card */}
            <div className="p-5 rounded-xl bg-[#FAF7F4] border border-[#E2D6CE] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#8C5B61]">
                  {selectedPaymentInfo.method} Account Details
                </span>
                <span className="text-xs font-medium text-[#544A47]">
                  Amount to Transfer:{' '}
                  <strong className="text-[#181615] tabular-nums">{formatPKR(finalTotal)}</strong>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-white p-3.5 rounded-lg border border-[#EAE1DC]">
                <div>
                  <span className="text-[#726662]">Account Title</span>
                  <p className="font-semibold text-[#181615] mt-0.5">{selectedPaymentInfo.accountTitle}</p>
                </div>
                <div>
                  <span className="text-[#726662]">Account Number</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono font-semibold text-[#181615]">
                      {selectedPaymentInfo.accountNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText(selectedPaymentInfo.accountNumber, 'Account number')}
                      className="text-[#8C5B61] hover:text-[#181615]"
                      aria-label="Copy account number"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                {selectedPaymentInfo.iban && (
                  <div className="sm:col-span-2 pt-2 border-t border-[#F1EAE5]">
                    <span className="text-[#726662]">IBAN</span>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="font-mono font-semibold text-[#181615] break-all">
                        {selectedPaymentInfo.iban}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText(selectedPaymentInfo.iban!, 'IBAN')}
                        className="text-[#8C5B61] hover:text-[#181615] shrink-0"
                        aria-label="Copy IBAN"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <p className="text-xs text-[#544A47] leading-relaxed">{selectedPaymentInfo.instructions}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-medium text-[#544A47] mb-1">
                    Transaction Reference / TID
                  </label>
                  <input
                    type="text"
                    value={transactionRef}
                    onChange={(e) => setTransactionRef(e.target.value)}
                    placeholder="e.g. TID-9842105"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#DDD2CC] text-sm focus:outline-none focus:border-[#181615]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#544A47] mb-1">
                    Upload Payment Screenshot *
                  </label>
                  <label className="flex items-center justify-center gap-2 w-full px-3.5 py-2.5 rounded-lg bg-white border border-dashed border-[#B5A49C] text-xs font-semibold text-[#181615] cursor-pointer hover:bg-[#F4ECE8] transition-colors">
                    <Upload className="w-4 h-4 text-[#8C5B61]" />
                    <span>
                      {uploadingProof
                        ? 'Uploading...'
                        : screenshotUrl
                        ? 'Screenshot Attached (Replace)'
                        : 'Select Screenshot (JPG/PNG)'}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleProofUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              {screenshotUrl && (
                <div className="flex items-center gap-3 p-2.5 rounded-lg bg-white border border-[#EAE1DC]">
                  <img
                    src={screenshotUrl}
                    alt="Uploaded payment proof"
                    className="w-12 h-12 rounded object-cover border border-[#EAE1DC]"
                  />
                  <div className="text-xs">
                    <p className="font-semibold text-[#5E7460] flex items-center gap-1">
                      <ImageIcon className="w-3.5 h-3.5" /> Payment proof uploaded
                    </p>
                    <p className="text-[#726662]">Will be reviewed by our Gujranwala team.</p>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right: Order Summary & Discount Code */}
        <aside className="lg:col-span-5 bg-white border border-[#EAE1DC] rounded-2xl p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-2xl font-semibold text-[#181615]">Order Summary</h2>

          <div className="divide-y divide-[#F1EAE5] max-h-72 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div
                key={`${item.productId}-${item.size}-${item.color}`}
                className="py-3 flex items-center gap-3.5"
              >
                <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#F4ECE8] shrink-0">
                  <SafeImage src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#181615] truncate">{item.name}</p>
                  <p className="text-xs text-[#726662]">
                    EU {item.size} · {item.color} · Qty {item.quantity}
                  </p>
                </div>
                <span className="text-sm font-semibold text-[#181615] tabular-nums shrink-0">
                  {formatPKR(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          {/* Discount Coupon */}
          <div className="pt-2 border-t border-[#F1EAE5] space-y-2">
            <label className="block text-xs font-medium text-[#544A47]">Discount Code</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-4 h-4 text-[#948883] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Try EID15 or WELCOME10"
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#DDD2CC] text-xs font-mono uppercase focus:outline-none focus:border-[#181615]"
                />
              </div>
              <button
                type="button"
                disabled={validatingCoupon}
                onClick={handleApplyCoupon}
                className="px-4 py-2.5 rounded-lg border border-[#181615] text-xs font-semibold text-[#181615] hover:bg-[#F4ECE8] whitespace-nowrap shrink-0"
              >
                {validatingCoupon ? 'Checking...' : 'Apply'}
              </button>
            </div>
            {appliedCoupon && (
              <div className="flex items-center justify-between text-xs text-[#5E7460]">
                <span>Code {appliedCoupon.code} applied</span>
                <button
                  type="button"
                  onClick={() => {
                    setAppliedCoupon(null);
                    setCouponInput('');
                  }}
                  className="underline"
                >
                  Remove
                </button>
              </div>
            )}
          </div>

          {/* Totals */}
          <div className="space-y-2.5 pt-3 border-t border-[#F1EAE5] text-sm">
            <div className="flex justify-between text-[#544A47]">
              <span>Subtotal</span>
              <span className="font-semibold text-[#181615] tabular-nums">{formatPKR(cartSubtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#9F555E]">
                <span>Discount ({appliedCoupon?.code})</span>
                <span className="font-semibold tabular-nums">-{formatPKR(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#544A47]">
              <span>Shipping</span>
              <span className="font-semibold text-[#181615] tabular-nums">
                {shippingCharge === 0 ? 'Free' : formatPKR(shippingCharge)}
              </span>
            </div>
            <div className="flex justify-between text-base font-semibold text-[#181615] pt-3 border-t border-[#E6DDD7]">
              <span>Final Total</span>
              <span className="text-xl tabular-nums">{formatPKR(finalTotal)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={placingOrder || uploadingProof}
            className="w-full py-3.5 px-6 rounded-lg bg-[#181615] text-[#FAF7F4] text-sm font-semibold hover:bg-[#312C2A] transition-colors disabled:opacity-60"
          >
            {placingOrder ? 'Submitting Order...' : `Place Order (${formatPKR(finalTotal)})`}
          </button>

          <p className="flex items-center gap-2 text-xs text-[#6B5E5B]">
            <ShieldCheck className="w-4 h-4 text-[#8C5B61] shrink-0" />
            <span>Orders start as Pending Verification until payment proof is checked.</span>
          </p>
        </aside>
      </form>
    </div>
  );
}
