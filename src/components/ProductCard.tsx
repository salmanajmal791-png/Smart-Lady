import { Star } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import type { Product } from '../types.ts';
import { discountPercent, formatPKR } from '../utils/format.ts';
import { SafeImage } from './SafeImage.tsx';

export function ProductCard({ product }: { product: Product }) {
  const { navigate } = useStore();
  const primaryImage = product.images[0]?.imageUrl || '';
  const secondaryImage = product.images[1]?.imageUrl || primaryImage;
  const discount = discountPercent(product.originalPrice, product.salePrice);

  const kickerLabel = product.isNewArrival
    ? 'New Arrival'
    : product.isBestSeller
    ? 'Best Seller'
    : discount > 0
    ? `${discount}% Off`
    : 'Atelier Edition';

  return (
    <article
      onClick={() => navigate(`/product/${product.slug}`)}
      className="group cursor-pointer flex flex-col bg-white border border-[#EAE1DC] rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(24,22,21,0.08)]"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F4ECE8]">
        <SafeImage
          src={primaryImage}
          alt={product.name}
          fallbackLabel={product.name}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        {secondaryImage !== primaryImage && (
          <SafeImage
            src={secondaryImage}
            alt={`${product.name} alternate angle`}
            fallbackLabel={product.name}
            className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          />
        )}
        <div className="absolute top-3 left-3 bg-[#FAF7F4]/95 px-2.5 py-1 rounded text-[11px] font-medium tracking-wide text-[#181615]">
          {kickerLabel}
        </div>
        {product.stockQuantity === 0 && (
          <div className="absolute inset-0 bg-[#181615]/45 flex items-center justify-center">
            <span className="bg-white px-3 py-1.5 rounded text-xs font-semibold text-[#181615]">
              Sold Out
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5 gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-[#726662] mb-1">
            <span>{product.categoryName}</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Star className="w-3 h-3 fill-[#C97B84] text-[#C97B84]" />
              {product.ratingAvg.toFixed(1)}
            </span>
          </div>
          <h3 className="text-[16px] font-semibold text-[#181615] leading-snug group-hover:text-[#9F555E] transition-colors">
            {product.name}
          </h3>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#F1EAE5]">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-[15px] font-semibold text-[#181615]">
              {formatPKR(product.salePrice)}
            </span>
            {product.originalPrice > product.salePrice && (
              <span className="text-xs text-[#948883] line-through">
                {formatPKR(product.originalPrice)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5" aria-label="Available colors">
            {product.colors.slice(0, 3).map((c) => (
              <span
                key={c.name}
                title={c.name}
                className="w-3.5 h-3.5 rounded-full border border-[#D4C7C0]"
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
