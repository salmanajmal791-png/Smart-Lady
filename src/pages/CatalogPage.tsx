import { useMemo, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { SHOE_SIZES, type ShoeSize } from '../types.ts';

interface CatalogPageProps {
  mode: 'all' | 'new' | 'bestsellers' | 'category';
  categorySlug?: string;
}

export function CatalogPage({ mode, categorySlug }: CatalogPageProps) {
  const { products, categories, loadingStore, navigate } = useStore();
  const [selectedSize, setSelectedSize] = useState<ShoeSize | 'all'>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'discount'>('featured');

  const activeCategory = categories.find((c) => c.slug === categorySlug);

  const pageMeta = useMemo(() => {
    if (mode === 'new') {
      return {
        kicker: 'Fresh Off The Last',
        title: 'New Arrivals',
        description: 'Latest seasonal heels, embroidered khussas, and satin silhouettes crafted in Gujranwala.',
      };
    }
    if (mode === 'bestsellers') {
      return {
        kicker: 'Most Loved Across Pakistan',
        title: 'Best Sellers',
        description: 'Our signature client favorites celebrated for comfort, embroidery, and timeless poise.',
      };
    }
    if (mode === 'category' && activeCategory) {
      return {
        kicker: 'Collection',
        title: activeCategory.name,
        description: activeCategory.description,
      };
    }
    return {
      kicker: 'Complete Atelier',
      title: 'Shop All Shoes',
      description: 'Explore every pair from bridal zardozi heels to breathable everyday flats and sneakers.',
    };
  }, [mode, activeCategory]);

  const displayedProducts = useMemo(() => {
    let list = [...products];
    if (mode === 'new') list = list.filter((p) => p.isNewArrival);
    if (mode === 'bestsellers') list = list.filter((p) => p.isBestSeller);
    if (mode === 'category' && categorySlug) {
      list = list.filter((p) => p.categorySlug === categorySlug);
    }

    if (selectedSize !== 'all') {
      list = list.filter((p) =>
        p.inventory.some((inv) => inv.size === selectedSize && inv.stockQuantity > 0)
      );
    }

    if (sortBy === 'price-asc') {
      list.sort((a, b) => a.salePrice - b.salePrice);
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => b.salePrice - a.salePrice);
    } else if (sortBy === 'discount') {
      list.sort(
        (a, b) =>
          (b.originalPrice - b.salePrice) / b.originalPrice -
          (a.originalPrice - a.salePrice) / a.originalPrice
      );
    }

    return list;
  }, [products, mode, categorySlug, selectedSize, sortBy]);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
      {/* Header */}
      <div className="border-b border-[#E6DDD7] pb-7">
        <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#8C5B61]">
          {pageMeta.kicker}
        </p>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mt-1.5">
          <div>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#181615]">
              {pageMeta.title}
            </h1>
            <p className="text-sm sm:text-base text-[#544A47] mt-2 max-w-2xl">
              {pageMeta.description}
            </p>
          </div>
          <p className="text-xs font-medium text-[#726662] tabular-nums">
            {displayedProducts.length} {displayedProducts.length === 1 ? 'pair' : 'pairs'}
          </p>
        </div>
      </div>

      {/* Category & Filter Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { label: 'All Shoes', path: '/shop', active: mode === 'all' },
            { label: 'New Arrivals', path: '/new-arrivals', active: mode === 'new' },
            { label: 'Best Sellers', path: '/best-sellers', active: mode === 'bestsellers' },
            ...categories.map((c) => ({
              label: c.name,
              path: `/collections/${c.slug}`,
              active: mode === 'category' && categorySlug === c.slug,
            })),
          ].map((tab) => (
            <button
              key={tab.path}
              type="button"
              onClick={() => navigate(tab.path)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab.active
                  ? 'bg-[#181615] text-[#FAF7F4]'
                  : 'bg-white border border-[#E6DDD7] text-[#544A47] hover:border-[#181615] hover:text-[#181615]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-white border border-[#E6DDD7] rounded-lg px-3 py-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#726662]" />
            <label htmlFor="size-filter" className="text-xs text-[#726662]">
              Size:
            </label>
            <select
              id="size-filter"
              value={selectedSize}
              onChange={(e) =>
                setSelectedSize(e.target.value === 'all' ? 'all' : (Number(e.target.value) as ShoeSize))
              }
              className="text-xs font-semibold text-[#181615] bg-transparent focus:outline-none"
            >
              <option value="all">All (36–41)</option>
              {SHOE_SIZES.map((s) => (
                <option key={s} value={s}>
                  EU {s}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 bg-white border border-[#E6DDD7] rounded-lg px-3 py-1.5">
            <label htmlFor="sort-select" className="text-xs text-[#726662]">
              Sort:
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="text-xs font-semibold text-[#181615] bg-transparent focus:outline-none"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="discount">Highest Savings</option>
            </select>
          </div>
        </div>
      </div>

      {/* Product Grid */}
      {loadingStore ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-96 rounded-xl bg-[#F4ECE8] animate-pulse" />
          ))}
        </div>
      ) : displayedProducts.length === 0 ? (
        <div className="bg-white border border-[#EAE1DC] rounded-2xl p-12 text-center space-y-4">
          <p className="font-display text-2xl font-semibold text-[#181615]">
            No footwear matched your filter
          </p>
          <p className="text-sm text-[#6B5E5B]">
            Try clearing the size filter or browsing our complete collection.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedSize('all');
              navigate('/shop');
            }}
            className="px-6 py-2.5 rounded-lg bg-[#181615] text-[#FAF7F4] text-xs font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {displayedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
