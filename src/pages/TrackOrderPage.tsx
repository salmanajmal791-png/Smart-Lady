import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Clock, Package, Search, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import type { Order, OrderStatus } from '../types.ts';
import { buildWhatsAppOrderUrl, formatPKR } from '../utils/format.ts';

const TIMELINE_STEPS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
];

export function TrackOrderPage() {
  const { showToast } = useStore();
  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [order, setOrder] = useState<Order | null>(null);
  const [searching, setSearching] = useState(false);

  const fetchTrackedOrder = async (num: string, ph: string) => {
    setSearching(true);
    try {
      const res = await fetch(
        `/api/orders/track?orderNumber=${encodeURIComponent(num)}&phone=${encodeURIComponent(ph)}`
      );
      const data = (await res.json()) as Order & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Order not found');
      setOrder(data);
    } catch (err) {
      setOrder(null);
      showToast(err instanceof Error ? err.message : 'Unable to locate order', 'error');
    } finally {
      setSearching(false);
    }
  };

  const handleTrack = async (e: FormEvent) => {
    e.preventDefault();
    await fetchTrackedOrder(orderNumber, phone);
  };

  // Real-time SSE listener for live status/payment verification updates
  useEffect(() => {
    if (!order) return;
    const es = new EventSource('/api/orders/stream');
    es.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data) as {
          type?: string;
          orderNumber?: string;
          status?: OrderStatus;
          paymentStatus?: Order['payment']['status'];
          updatedAt?: string;
        };
        if (msg.type === 'order_updated' && msg.orderNumber === order.orderNumber) {
          setOrder((prev) =>
            prev
              ? {
                  ...prev,
                  status: msg.status ?? prev.status,
                  updatedAt: msg.updatedAt ?? prev.updatedAt,
                  payment: {
                    ...prev.payment,
                    status: msg.paymentStatus ?? prev.payment.status,
                  },
                }
              : prev
          );
          showToast(`Order ${order.orderNumber} updated: ${msg.status}`, 'info');
        }
      } catch {
        // ignore malformed stream frames
      }
    };
    return () => {
      es.close();
    };
  }, [order, showToast]);

  const currentStepIdx = order ? TIMELINE_STEPS.indexOf(order.status) : -1;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      <div className="text-center space-y-2">
        <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#8C5B61]">
          Live Parcel Updates
        </p>
        <h1 className="font-display text-4xl font-semibold text-[#181615]">Track Your Order</h1>
        <p className="text-sm text-[#544A47] max-w-lg mx-auto">
          Enter your Smart Lady Order ID (e.g. SL-2026-1041) and the phone number used at checkout.
        </p>
      </div>

      <form
        onSubmit={handleTrack}
        className="bg-white border border-[#EAE1DC] rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-12 gap-3"
      >
        <div className="sm:col-span-5">
          <label className="block text-xs font-medium text-[#544A47] mb-1">Order ID</label>
          <input
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
            placeholder="SL-2026-1041"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm font-mono uppercase focus:outline-none focus:border-[#181615]"
          />
        </div>
        <div className="sm:col-span-4">
          <label className="block text-xs font-medium text-[#544A47] mb-1">Phone Number</label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="0300 1234567"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm focus:outline-none focus:border-[#181615]"
          />
        </div>
        <div className="sm:col-span-3 flex items-end">
          <button
            type="submit"
            disabled={searching}
            className="w-full py-2.5 px-4 rounded-lg bg-[#181615] text-[#FAF7F4] text-sm font-semibold hover:bg-[#312C2A] inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Search className="w-4 h-4" />
            <span>{searching ? 'Checking...' : 'Track'}</span>
          </button>
        </div>
      </form>

      {order && (
        <div className="bg-white border border-[#EAE1DC] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F1EAE5] pb-5">
            <div>
              <p className="text-xs text-[#726662]">Order Reference</p>
              <h2 className="font-mono text-2xl font-semibold text-[#181615]">{order.orderNumber}</h2>
              <p className="text-xs text-[#6B5E5B] mt-1">
                Recipient: {order.customerName} · {order.city}
              </p>
            </div>
            <div className="text-left sm:text-right space-y-1">
              <p className="text-xs font-semibold text-[#181615]">
                Order Status: <span className="text-[#9F555E]">{order.status}</span>
              </p>
              <p className="text-xs text-[#544A47]">
                {order.payment.method} Payment: <strong>{order.payment.status}</strong>
              </p>
            </div>
          </div>

          {order.status === 'Cancelled' ? (
            <div className="p-4 rounded-xl bg-[#FDF2F2] border border-[#E5B7B7] text-sm text-[#8F2929]">
              This order has been cancelled. Contact our WhatsApp desk (+92 320 947334) if you need help.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {TIMELINE_STEPS.map((step, idx) => {
                const reached = idx <= currentStepIdx;
                const Icon =
                  step === 'Pending'
                    ? Clock
                    : step === 'Shipped'
                    ? Truck
                    : step === 'Delivered'
                    ? CheckCircle2
                    : Package;
                return (
                  <div
                    key={step}
                    className={`p-3 rounded-xl border text-center space-y-1.5 ${
                      reached
                        ? 'border-[#181615] bg-[#FAF7F4] text-[#181615]'
                        : 'border-[#EEE7E2] text-[#A49791]'
                    }`}
                  >
                    <Icon className="w-4 h-4 mx-auto" />
                    <p className="text-xs font-semibold">{step}</p>
                  </div>
                );
              })}
            </div>
          )}

          <div className="divide-y divide-[#F1EAE5] border-t border-[#F1EAE5]">
            {order.items.map((item) => (
              <div key={item.id} className="py-3 flex items-center justify-between text-sm">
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
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#E6DDD7]">
            <span className="text-sm font-semibold text-[#181615] tabular-nums">
              Total Amount: {formatPKR(order.totalAmount)}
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
              Confirm / Message on WhatsApp
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
