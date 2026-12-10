import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Check, Minus, Plus, Ruler, ShieldCheck, Star, Truck } from 'lucide-react';
import { SafeImage } from '../components/SafeImage.tsx';
import { useStore } from '../context/StoreContext.tsx';
import type { Product, Review, ShoeSize } from '../types.ts';
import { discountPercent, formatPKR } from '../utils/format.ts';

export function ProductDetailPage({ slugOrId }: { slugOrId: string }) {
  const { products, addToCart, navigate, setCartOpen, profile, showToast, refreshStorefront } = useStore();
  const [product, setProduct] = useState<Product | null>(() =>
    products.find((p) => p.slug === slugOrId || p.id === slugOrId) ?? null
  );
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<ShoeSize>(38);
  const [quantity, setQuantity] = useState(1);
  const [showSizeGuide, setShowSizeGuide] = useState(false);

  // Review Form
  const [reviewName, setReviewName] = useState(profile?.fullName || '');
  const [reviewCity, setReviewCity] = useState(profile?.city || '');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/products/${encodeURIComponent(slugOrId)}`);
        if (!res.ok) throw new Error('Product not found');
        const data = (await res.json()) as Product & { reviews: Review[] };
        if (!active) return;
        setProduct(data);
        setReviews(data.reviews || []);
        setActiveImageIndex(0);
        setSelectedColor(data.colors[0]?.name || '');
        const firstAvailableSize =
          data.sizes.find((s) =>
            data.inventory.some((inv) => inv.size === s && inv.stockQuantity > 0)
          ) ?? data.sizes[0];
        setSelectedSize(firstAvailableSize);
        setQuantity(1);
      } catch {
        if (active) setProduct(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [slugOrId]);

  if (loading && !product) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 h-[460px] rounded-2xl bg-[#F4ECE8] animate-pulse" />
          <div className="lg:col-span-5 h-[460px] rounded-2xl bg-[#F4ECE8] animate-pulse" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold text-[#181615]">Style Not Found</h1>
        <p className="text-sm text-[#6B5E5B]">This pair may have sold out or moved.</p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-6 py-3 rounded-lg bg-[#181615] text-[#FAF7F4] text-xs font-semibold"
        >
          Back to Catalog
        </button>
      </div>
    );
  }

  const activeImg = product.images[activeImageIndex]?.imageUrl || product.images[0]?.imageUrl || '';
  const variantStock =
    product.inventory.find((inv) => inv.size === selectedSize && inv.color === selectedColor)
      ?.stockQuantity ?? 0;
  const discount = discountPercent(product.originalPrice, product.salePrice);

  const handleAddToBag = (goToCheckout = false) => {
    if (variantStock <= 0) {
      showToast('Selected size and color is currently out of stock.', 'error');
      return;
    }
    addToCart({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      imageUrl: activeImg,
      price: product.salePrice,
      originalPrice: product.originalPrice,
      size: selectedSize,
      color: selectedColor,
      quantity: Math.min(quantity, variantStock),
      maxStock: variantStock,
    });
    if (goToCheckout) {
      setCartOpen(false);
      navigate('/checkout');
    }
  };

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const res = await fetch(`/api/products/${product.id}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: reviewName,
          city: reviewCity,
          rating: reviewRating,
          comment: reviewComment,
        }),
      });
      const data = (await res.json()) as Review & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not submit review');
      setReviews((prev) => [data, ...prev]);
      setReviewComment('');
      showToast('Thank you! Your review has been published.');
      void refreshStorefront();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Review failed', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-16">
      <div>
        <button
          type="button"
          onClick={() => navigate(`/collections/${product.categorySlug}`)}
          className="inline-flex items-center gap-2 text-xs font-medium text-[#6B5E5B] hover:text-[#181615] mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to {product.categoryName}</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left: Sticky Multi-Image Gallery */}
          <div className="lg:col-span-7 space-y-4 lg:sticky lg:top-24">
            <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden bg-[#F4ECE8] border border-[#E6DDD7]">
              <SafeImage
                src={activeImg}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            </div>
            {product.images.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
                {product.images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    className={`aspect-[4/3] rounded-xl overflow-hidden border transition-all ${
                      activeImageIndex === idx
                        ? 'border-[#181615] ring-2 ring-[#181615]/15'
                        : 'border-[#E6DDD7] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <SafeImage src={img.imageUrl} alt={img.altText} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Contiguous Purchase Module */}
          <div className="lg:col-span-5 bg-white border border-[#EAE1DC] rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-2 border-b border-[#F1EAE5] pb-5">
              <div className="flex items-center gap-2 text-xs text-[#726662]">
                <span>{product.categoryName}</span>
                {product.isNewArrival && (
                  <>
                    <span>·</span>
                    <span className="text-[#9F555E] font-medium">New Arrival</span>
                  </>
                )}
                {product.isBestSeller && (
                  <>
                    <span>·</span>
                    <span className="font-medium text-[#181615]">Best Seller</span>
                  </>
                )}
              </div>

              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#181615] leading-tight">
                {product.name}
              </h1>

              <div className="flex items-center justify-between pt-1">
                <div className="flex items-baseline gap-3 tabular-nums">
                  <span className="text-2xl font-semibold text-[#181615]">
                    {formatPKR(product.salePrice)}
                  </span>
                  {product.originalPrice > product.salePrice && (
                    <>
                      <span className="text-sm text-[#948883] line-through">
                        {formatPKR(product.originalPrice)}
                      </span>
                      <span className="text-xs font-semibold text-[#9F555E]">
                        Save {discount}%
                      </span>
                    </>
                  )}
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#544A47] tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-[#C97B84] text-[#C97B84]" />
                  {product.ratingAvg.toFixed(1)} ({reviews.length})
                </span>
              </div>
            </div>

            <p className="text-sm text-[#4A413E] leading-relaxed">{product.description}</p>

            {/* Color Selection */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#181615]">Color: {selectedColor}</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {product.colors.map((color) => {
                  const isSelected = selectedColor === color.name;
                  return (
                    <button
                      key={color.name}
                      type="button"
                      onClick={() => setSelectedColor(color.name)}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors ${
                        isSelected
                          ? 'border-[#181615] bg-[#FAF7F4] text-[#181615]'
                          : 'border-[#E2D6CE] text-[#544A47] hover:border-[#181615]'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-[#C7B9B1]"
                        style={{ backgroundColor: color.hex }}
                      />
                      <span>{color.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Size Selection */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#181615]">Select Size (EU)</span>
                <button
                  type="button"
                  onClick={() => setShowSizeGuide((v) => !v)}
                  className="inline-flex items-center gap-1 text-[#8C5B61] hover:text-[#181615] font-medium"
                >
                  <Ruler className="w-3.5 h-3.5" />
                  <span>Size Chart</span>
                </button>
              </div>

              <div className="grid grid-cols-6 gap-2">
                {product.sizes.map((size) => {
                  const stockForSize =
                    product.inventory.find((inv) => inv.size === size && inv.color === selectedColor)
                      ?.stockQuantity ?? 0;
                  const active = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      disabled={stockForSize === 0}
                      onClick={() => {
                        setSelectedSize(size);
                        setQuantity(1);
                      }}
                      className={`py-2.5 rounded-lg border text-xs font-semibold tabular-nums transition-colors ${
                        stockForSize === 0
                          ? 'border-[#EEE7E2] text-[#B8ABA5] bg-[#FAF7F4] line-through cursor-not-allowed'
                          : active
                          ? 'border-[#181615] bg-[#181615] text-[#FAF7F4]'
                          : 'border-[#DDD2CC] text-[#181615] hover:border-[#181615]'
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>

              <p className="text-xs text-[#6B5E5B] tabular-nums">
                {variantStock > 0
                  ? `${variantStock} pairs in stock for EU ${selectedSize} (${selectedColor})`
                  : 'Currently out of stock in this combination'}
              </p>

              {showSizeGuide && (
                <div className="p-3.5 rounded-xl bg-[#FAF7F4] border border-[#E6DDD7] text-xs space-y-1.5">
                  <p className="font-semibold text-[#181615]">Pakistani / EU Ladies Shoe Size Guide</p>
                  <div className="grid grid-cols-3 gap-2 text-[#544A47] tabular-nums pt-1">
                    <span>EU 36 · PK 5 · 23.0 cm</span>
                    <span>EU 37 · PK 6 · 23.6 cm</span>
                    <span>EU 38 · PK 7 · 24.3 cm</span>
                    <span>EU 39 · PK 8 · 25.0 cm</span>
                    <span>EU 40 · PK 9 · 25.6 cm</span>
                    <span>EU 41 · PK 10 · 26.3 cm</span>
                  </div>
                </div>
              )}
            </div>

            {/* Quantity & CTA */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center border border-[#DDD2CC] rounded-lg bg-[#FAF7F4]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="p-3 text-[#544A47] hover:text-[#181615]"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-4 text-sm font-semibold tabular-nums">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(Math.max(1, variantStock), q + 1))}
                    aria-label="Increase quantity"
                    className="p-3 text-[#544A47] hover:text-[#181615]"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={variantStock <= 0}
                  onClick={() => handleAddToBag(false)}
                  className="flex-1 py-3.5 px-6 rounded-lg bg-[#181615] text-[#FAF7F4] text-sm font-semibold hover:bg-[#312C2A] transition-colors disabled:opacity-50"
                >
                  Add to Bag
                </button>
              </div>

              <button
                type="button"
                disabled={variantStock <= 0}
                onClick={() => handleAddToBag(true)}
                className="w-full py-3 rounded-lg border border-[#181615] text-[#181615] text-sm font-semibold hover:bg-[#F4ECE8] transition-colors disabled:opacity-50"
              >
                Buy Now — Proceed to Checkout
              </button>
            </div>

            <div className="pt-4 border-t border-[#F1EAE5] space-y-2 text-xs text-[#544A47]">
              <p className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#9F555E]" />
                <span>Nationwide express delivery across Pakistan (2–4 working days)</span>
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#9F555E]" />
                <span>EasyPaisa, JazzCash, SadaPay, NayaPay &amp; Bank Transfer accepted</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section className="border-t border-[#E6DDD7] pt-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-5">
          <div>
            <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#8C5B61]">
              Verified Feedback
            </p>
            <h2 className="font-display text-3xl font-semibold text-[#181615] mt-1">
              Customer Reviews ({reviews.length})
            </h2>
          </div>

          {reviews.length === 0 ? (
            <div className="bg-white border border-[#EAE1DC] rounded-xl p-6 text-sm text-[#6B5E5B]">
              Be the first to share how this pair feels and fits.
            </div>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => (
                <div key={rev.id} className="bg-white border border-[#EAE1DC] rounded-xl p-5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-[#C97B84]">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-[#C97B84]" />
                      ))}
                    </div>
                    <span className="text-xs text-[#726662]">
                      {new Date(rev.createdAt).toLocaleDateString('en-PK', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <p className="text-sm text-[#352E2C] leading-relaxed">{rev.comment}</p>
                  <div className="flex items-center gap-2 text-xs text-[#6B5E5B]">
                    <span className="font-semibold text-[#181615]">{rev.customerName}</span>
                    <span>·</span>
                    <span>{rev.city}</span>
                    {rev.verifiedPurchase && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 text-[#5E7460] font-medium">
                          <Check className="w-3 h-3" /> Verified Buyer
                        </span>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Write a Review */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleSubmitReview}
            className="bg-white border border-[#EAE1DC] rounded-2xl p-6 space-y-4"
          >
            <h3 className="font-display text-2xl font-semibold text-[#181615]">Write a Review</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#544A47] mb-1">Your Name</label>
                <input
                  type="text"
                  required
                  value={reviewName}
                  onChange={(e) => setReviewName(e.target.value)}
                  placeholder="Ayesha Khan"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm focus:outline-none focus:border-[#181615]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#544A47] mb-1">City</label>
                <input
                  type="text"
                  value={reviewCity}
                  onChange={(e) => setReviewCity(e.target.value)}
                  placeholder="Lahore"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm focus:outline-none focus:border-[#181615]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#544A47] mb-1.5">Rating</label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className="p-1"
                    aria-label={`${star} stars`}
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= reviewRating
                          ? 'fill-[#C97B84] text-[#C97B84]'
                          : 'text-[#D6CAC3]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#544A47] mb-1">Your Experience</label>
              <textarea
                required
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share comfort, sizing fit, and finish details..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2CC] text-sm focus:outline-none focus:border-[#181615]"
              />
            </div>

            <button
              type="submit"
              disabled={submittingReview}
              className="w-full py-3 rounded-lg bg-[#181615] text-[#FAF7F4] text-xs font-semibold hover:bg-[#312C2A] transition-colors disabled:opacity-60"
            >
              {submittingReview ? 'Publishing...' : 'Submit Review'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
