import { useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, MessageCircle, ShieldCheck, Star, Truck } from 'lucide-react';
import { motion } from 'motion/react';
import { ProductCard } from '../components/ProductCard.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { formatPKR, WHATSAPP_DISPLAY, WHATSAPP_LINK } from '../utils/format.ts';

type ShowcaseTab = 'featured' | 'new' | 'bestsellers' | 'discounts';

export function HomePage() {
  const { categories, products, reviews, settings, loadingStore, navigate, showToast } = useStore();
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('featured');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submittingNews, setSubmittingNews] = useState(false);

  const filteredProducts = (() => {
    if (activeTab === 'new') return products.filter((p) => p.isNewArrival).slice(0, 6);
    if (activeTab === 'bestsellers') return products.filter((p) => p.isBestSeller).slice(0, 6);
    if (activeTab === 'discounts') {
      return [...products]
        .filter((p) => p.originalPrice > p.salePrice)
        .sort((a, b) => (b.originalPrice - b.salePrice) / b.originalPrice - (a.originalPrice - a.salePrice) / a.originalPrice)
        .slice(0, 6);
    }
    return products.slice(0, 6);
  })();

  const handleNewsletter = async (e: FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubmittingNews(true);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not subscribe');
      setNewsletterEmail('');
      showToast('Thank you for joining the Smart Lady private list.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Subscription failed', 'error');
    } finally {
      setSubmittingNews(false);
    }
  };

  return (
    <div>
      {/* 1. Storefront Hero */}
      <section className="relative bg-[#F4ECE8] overflow-hidden border-b border-[#E6DDD7]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5 flex flex-col justify-center space-y-6 py-4"
            >
              <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#8C5B61]">
                Gujranwala Atelier · Seasonal Collection
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[58px] font-semibold text-[#181615] leading-[1.06] text-balance">
                {settings.heroTitle}
              </h1>
              <p className="text-base sm:text-lg text-[#544A47] leading-relaxed max-w-md">
                {settings.heroSubtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('/shop')}
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-lg bg-[#181615] text-[#FAF7F4] text-sm font-semibold hover:bg-[#312C2A] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Shop Now</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/collections/bridal')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg border border-[#181615] text-[#181615] text-sm font-semibold hover:bg-white/70 transition-colors whitespace-nowrap shrink-0"
                >
                  Bridal Edit
                </button>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-[#E2D6CE] text-xs text-[#544A47]">
                <div className="flex items-start gap-2">
                  <Truck className="w-4 h-4 text-[#9F555E] shrink-0 mt-0.5" />
                  <span>Free shipping above {formatPKR(settings.freeDeliveryThreshold)}</span>
                </div>
                <div className="flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#9F555E] shrink-0 mt-0.5" />
                  <span>7-day size exchange</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#9F555E] shrink-0 mt-0.5" />
                  <span>EU 36–41 artisan fit</span>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7 relative rounded-2xl overflow-hidden border border-[#E2D6CE] min-h-[340px] sm:min-h-[440px] lg:min-h-[520px]"
            >
              <SafeImage
                src={settings.heroImageUrl}
                alt="Pakistani woman model wearing luxury blush-gold embellished Smart Lady heels"
                className="w-full h-full lg:h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#181615]/60 via-transparent to-transparent pointer-events-none" />
              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4 text-[#FAF7F4]">
                <div>
                  <p className="text-xs uppercase tracking-[0.16em] text-[#E9C6C9]">Featured Craft</p>
                  <p className="font-display text-2xl font-semibold">Zardozi &amp; Blush Satin Editions</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/new-arrivals')}
                  className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/95 text-[#181615] text-xs font-semibold hover:bg-white transition-colors whitespace-nowrap shrink-0"
                >
                  New Arrivals
                </button>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Featured Categories */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#8C5B61]">
              Curated Silhouettes
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#181615] mt-1">
              Shop by Category
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#181615] hover:text-[#9F555E] transition-colors self-start sm:self-auto"
          >
            <span>View Full Catalog</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-5">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(`/collections/${cat.slug}`)}
              className="group text-left bg-white border border-[#EAE1DC] rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(24,22,21,0.07)]"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#F4ECE8]">
                <SafeImage
                  src={cat.imageUrl}
                  alt={cat.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-3.5">
                <h3 className="text-sm font-semibold text-[#181615] group-hover:text-[#9F555E] transition-colors">
                  {cat.name}
                </h3>
                <p className="text-xs text-[#726662] mt-0.5 truncate">Explore</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Featured Collection: New Arrivals / Best Sellers / Special Discounts */}
      <section className="bg-white border-y border-[#EAE1DC]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-9">
            <div>
              <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#8C5B61]">
                Handcrafted Footwear
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#181615] mt-1">
                Signature Collection
              </h2>
            </div>

            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F4ECE8] rounded-xl border border-[#E6DDD7] self-start">
              {[
                { id: 'featured' as const, label: 'All Featured' },
                { id: 'new' as const, label: 'New Arrivals' },
                { id: 'bestsellers' as const, label: 'Best Sellers' },
                { id: 'discounts' as const, label: 'Special Discounts' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === tab.id
                      ? 'bg-[#181615] text-[#FAF7F4]'
                      : 'text-[#544A47] hover:text-[#181615]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {loadingStore ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-96 rounded-xl bg-[#F4ECE8] animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          <div className="mt-10 flex justify-center gap-3">
            <button
              type="button"
              onClick={() =>
                navigate(
                  activeTab === 'new'
                    ? '/new-arrivals'
                    : activeTab === 'bestsellers'
                    ? '/best-sellers'
                    : '/shop'
                )
              }
              className="inline-flex items-center gap-2 px-7 py-3 rounded-lg border border-[#181615] text-[#181615] text-sm font-semibold hover:bg-[#181615] hover:text-[#FAF7F4] transition-colors"
            >
              <span>Browse All Styles</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 4. Customer Reviews + WhatsApp Stylist + Newsletter */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-14">
        {/* Verified Reviews */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#8C5B61]">
                Worn Across Pakistan
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#181615] mt-1">
                Client Impressions
              </h2>
            </div>
            <p className="text-sm text-[#6B5E5B]">
              4.9 / 5 average rating from verified Lahore, Karachi &amp; Islamabad orders
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {reviews.slice(0, 3).map((rev) => (
              <div
                key={rev.id}
                className="bg-white border border-[#EAE1DC] rounded-xl p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-1 text-[#C97B84]">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-4 h-4 fill-[#C97B84]" />
                    ))}
                  </div>
                  <p className="text-sm text-[#352E2C] leading-relaxed">"{rev.comment}"</p>
                </div>
                <div className="pt-4 border-t border-[#F1EAE5] flex items-center justify-between text-xs text-[#6B5E5B]">
                  <span className="font-semibold text-[#181615]">{rev.customerName}</span>
                  <span>{rev.city} · Verified Client</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* WhatsApp & Private Newsletter Split */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <div className="bg-[#181615] text-[#FAF7F4] rounded-2xl p-8 sm:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#E9C6C9]">
                Personal Concierge · Gujranwala
              </p>
              <h3 className="font-display text-3xl font-semibold leading-tight">
                Need Custom Bridal Sizing or Heel Guidance?
              </h3>
              <p className="text-sm text-[#CFC4BE] leading-relaxed max-w-md">
                Message Sulman Ajmal's footwear specialists directly on WhatsApp Business for foot
                measurement advice, urgent bridal dispatches, and payment confirmation.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <a
                href={`${WHATSAPP_LINK}?text=${encodeURIComponent(
                  'Assalam-o-Alaikum Smart Lady! I would like assistance choosing the right shoe size and style.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-lg bg-[#E9C6C9] text-[#181615] text-sm font-semibold hover:bg-[#F3D8DA] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Chat on WhatsApp ({WHATSAPP_DISPLAY})</span>
              </a>
            </div>
          </div>

          <div className="bg-[#F4ECE8] border border-[#E2D6CE] rounded-2xl p-8 sm:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#8C5B61]">
                The Atelier Journal
              </p>
              <h3 className="font-display text-3xl font-semibold text-[#181615] leading-tight">
                Unlock 10% Off Your First Pair
              </h3>
              <p className="text-sm text-[#544A47] leading-relaxed max-w-md">
                Subscribe for seasonal Eid &amp; wedding lookbooks, limited-edition khussa releases,
                and private sale codes. Use code <span className="font-mono font-semibold text-[#181615]">WELCOME10</span> at checkout.
              </p>
            </div>
            <form onSubmit={handleNewsletter} className="flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Your email address"
                className="flex-1 px-4 py-3 rounded-lg bg-white border border-[#DDD2CC] text-sm text-[#181615] placeholder:text-[#948883] focus:outline-none focus:border-[#181615]"
              />
              <button
                type="submit"
                disabled={submittingNews}
                className="px-6 py-3 rounded-lg bg-[#181615] text-[#FAF7F4] text-sm font-semibold hover:bg-[#312C2A] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {submittingNews ? 'Subscribing...' : 'Join List'}
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
