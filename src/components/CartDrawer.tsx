import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatPKR } from '../utils/format.ts';
import { SafeImage } from './SafeImage.tsx';

export function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
    cartSubtotal,
    settings,
    navigate,
  } = useStore();

  if (!cartOpen) return null;

  const remainingForFreeShipping = Math.max(0, settings.freeDeliveryThreshold - cartSubtotal);
  const progressPct = Math.min(100, Math.round((cartSubtotal / settings.freeDeliveryThreshold) * 100));

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Bag">
      <div
        className="fixed inset-0 bg-[#181615]/50 backdrop-blur-[2px]"
        onClick={() => setCartOpen(false)}
      />

      <aside className="relative w-full max-w-md bg-[#FAF7F4] h-full shadow-2xl flex flex-col border-l border-[#E6DDD7]">
        <div className="px-6 py-5 border-b border-[#E6DDD7] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#181615]" />
            <h2 className="font-display text-2xl font-semibold text-[#181615]">Your Bag</h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close bag"
            className="p-2 rounded-lg text-[#544A47] hover:bg-[#EFE7E2]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Delivery Progress */}
        <div className="px-6 py-3 bg-[#F4ECE8] border-b border-[#E6DDD7]">
          <p className="text-xs text-[#423A37] mb-1.5">
            {remainingForFreeShipping === 0
              ? 'Your order qualifies for complimentary nationwide delivery.'
              : `Add ${formatPKR(remainingForFreeShipping)} more for free delivery across Pakistan.`}
          </p>
          <div className="h-1.5 w-full bg-[#E3D7D1] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#C97B84] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
              <div className="w-14 h-14 rounded-full bg-[#F4ECE8] flex items-center justify-center text-[#8C6B67]">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <div>
                <p className="font-display text-xl font-semibold text-[#181615]">Your bag is empty</p>
                <p className="text-sm text-[#726662] mt-1">
                  Explore our heels, bridal footwear, and handcrafted khussas.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/shop');
                }}
                className="px-6 py-2.5 rounded-lg bg-[#181615] text-[#FAF7F4] text-xs font-semibold hover:bg-[#312C2A]"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={`${item.productId}-${item.size}-${item.color}`}
                className="flex gap-4 pb-5 border-b border-[#EAE1DC]"
              >
                <button
                  type="button"
                  onClick={() => {
                    setCartOpen(false);
                    navigate(`/product/${item.slug}`);
                  }}
                  className="w-20 h-20 rounded-lg overflow-hidden bg-[#F4ECE8] shrink-0"
                >
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCartOpen(false);
                        navigate(`/product/${item.slug}`);
                      }}
                      className="text-sm font-semibold text-[#181615] text-left hover:text-[#9F555E] truncate"
                    >
                      {item.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId, item.size, item.color)}
                      aria-label={`Remove ${item.name}`}
                      className="text-[#948883] hover:text-[#181615] p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-[#726662] mt-0.5">
                    Size EU {item.size} · {item.color}
                  </p>
                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-[#DDD2CC] rounded-lg bg-white">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(item.productId, item.size, item.color, item.quantity - 1)
                        }
                        aria-label="Decrease quantity"
                        className="p-1.5 text-[#544A47] hover:text-[#181615]"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(item.productId, item.size, item.color, item.quantity + 1)
                        }
                        aria-label="Increase quantity"
                        className="p-1.5 text-[#544A47] hover:text-[#181615]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-semibold text-[#181615] tabular-nums">
                      {formatPKR(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-6 border-t border-[#E6DDD7] bg-white space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#544A47]">Subtotal</span>
              <span className="text-base font-semibold text-[#181615] tabular-nums">
                {formatPKR(cartSubtotal)}
              </span>
            </div>
            <p className="text-xs text-[#726662]">
              Shipping & discount codes calculated at checkout.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/cart');
                }}
                className="px-4 py-3 rounded-lg border border-[#181615] text-[#181615] text-xs font-semibold hover:bg-[#F4ECE8] transition-colors"
              >
                View Bag
              </button>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/checkout');
                }}
                className="px-4 py-3 rounded-lg bg-[#181615] text-[#FAF7F4] text-xs font-semibold hover:bg-[#312C2A] transition-colors"
              >
                Checkout
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
