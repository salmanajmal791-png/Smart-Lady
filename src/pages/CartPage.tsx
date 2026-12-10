import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { SafeImage } from '../components/SafeImage.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { formatPKR } from '../utils/format.ts';

export function CartPage() {
  const { cart, cartSubtotal, settings, updateCartQty, removeFromCart, navigate } = useStore();

  const qualifiesFree = cartSubtotal >= settings.freeDeliveryThreshold;
  const estimatedShipping = cartSubtotal === 0 ? 0 : qualifiesFree ? 0 : settings.shippingCharge;

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="border-b border-[#E6DDD7] pb-6 mb-8">
        <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#8C5B61]">
          Review Selection
        </p>
        <h1 className="font-display text-4xl font-semibold text-[#181615] mt-1">
          Shopping Bag
        </h1>
      </div>

      {cart.length === 0 ? (
        <div className="bg-white border border-[#EAE1DC] rounded-2xl p-12 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-full bg-[#F4ECE8] flex items-center justify-center text-[#8C5B61]">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#181615]">Your shopping bag is empty</h2>
          <p className="text-sm text-[#6B5E5B] max-w-md mx-auto">
            Browse our handcrafted heels, bridal editions, khussas, and everyday sandals.
          </p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="px-7 py-3 rounded-lg bg-[#181615] text-[#FAF7F4] text-xs font-semibold hover:bg-[#312C2A]"
          >
            Shop All Footwear
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 bg-white border border-[#EAE1DC] rounded-2xl divide-y divide-[#F1EAE5]">
            {cart.map((item) => (
              <div
                key={`${item.productId}-${item.size}-${item.color}`}
                className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-5"
              >
                <button
                  type="button"
                  onClick={() => navigate(`/product/${item.slug}`)}
                  className="w-28 h-24 rounded-xl overflow-hidden bg-[#F4ECE8] shrink-0"
                >
                  <SafeImage src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                </button>

                <div className="flex-1 min-w-0 space-y-1">
                  <button
                    type="button"
                    onClick={() => navigate(`/product/${item.slug}`)}
                    className="text-base font-semibold text-[#181615] hover:text-[#9F555E] text-left"
                  >
                    {item.name}
                  </button>
                  <p className="text-xs text-[#726662]">
                    Size EU {item.size} · Color: {item.color}
                  </p>
                  <p className="text-xs font-medium text-[#544A47] tabular-nums">
                    {formatPKR(item.price)} each
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-5">
                  <div className="inline-flex items-center border border-[#DDD2CC] rounded-lg bg-[#FAF7F4]">
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.productId, item.size, item.color, item.quantity - 1)}
                      aria-label="Decrease quantity"
                      className="p-2 text-[#544A47] hover:text-[#181615]"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3 text-xs font-semibold tabular-nums">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.productId, item.size, item.color, item.quantity + 1)}
                      aria-label="Increase quantity"
                      className="p-2 text-[#544A47] hover:text-[#181615]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <span className="text-sm font-semibold text-[#181615] tabular-nums w-24 text-right">
                    {formatPKR(item.price * item.quantity)}
                  </span>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.productId, item.size, item.color)}
                    aria-label={`Remove ${item.name}`}
                    className="p-2 text-[#948883] hover:text-[#181615]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="lg:col-span-4 bg-white border border-[#EAE1DC] rounded-2xl p-6 space-y-5">
            <h2 className="font-display text-2xl font-semibold text-[#181615]">Order Summary</h2>
            <div className="space-y-3 text-sm border-b border-[#F1EAE5] pb-4">
              <div className="flex items-center justify-between text-[#544A47]">
                <span>Subtotal</span>
                <span className="font-semibold text-[#181615] tabular-nums">{formatPKR(cartSubtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-[#544A47]">
                <span>Estimated Delivery</span>
                <span className="font-semibold text-[#181615] tabular-nums">
                  {estimatedShipping === 0 ? 'Free' : formatPKR(estimatedShipping)}
                </span>
              </div>
              {!qualifiesFree && (
                <p className="text-xs text-[#8C5B61]">
                  Add {formatPKR(settings.freeDeliveryThreshold - cartSubtotal)} more to unlock free delivery.
                </p>
              )}
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#181615]">Estimated Total</span>
              <span className="text-xl font-semibold text-[#181615] tabular-nums">
                {formatPKR(cartSubtotal + estimatedShipping)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="w-full py-3.5 px-6 rounded-lg bg-[#181615] text-[#FAF7F4] text-sm font-semibold hover:bg-[#312C2A] transition-colors inline-flex items-center justify-center gap-2"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
