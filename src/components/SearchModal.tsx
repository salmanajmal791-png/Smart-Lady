import { useState } from 'react';
import { Search, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatPKR } from '../utils/format.ts';
import { SafeImage } from './SafeImage.tsx';

export function SearchModal() {
  const { searchOpen, setSearchOpen, products, navigate } = useStore();
  const [query, setQuery] = useState('');

  if (!searchOpen) return null;

  const q = query.trim().toLowerCase();
  const matches = q
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.colors.some((c) => c.name.toLowerCase().includes(q))
      )
    : products.slice(0, 6);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4" role="dialog" aria-modal="true">
      <div
        className="fixed inset-0 bg-[#181615]/55 backdrop-blur-[2px]"
        onClick={() => setSearchOpen(false)}
      />
      <div className="relative w-full max-w-2xl bg-[#FAF7F4] rounded-2xl shadow-2xl border border-[#E6DDD7] overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-[#E6DDD7] bg-white">
          <Search className="w-5 h-5 text-[#726662]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search heels, khussa, bridal shoes, blush satin..."
            className="flex-1 bg-transparent text-sm text-[#181615] placeholder:text-[#948883] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="p-1.5 text-[#544A47] hover:bg-[#F4ECE8] rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-4 space-y-2">
          <p className="text-xs font-medium text-[#726662] px-2 pb-1">
            {q ? `${matches.length} matching styles` : 'Popular in Atelier'}
          </p>
          {matches.length === 0 ? (
            <p className="text-sm text-[#726662] px-2 py-6 text-center">
              No footwear matched "{query}". Try "bridal", "khussa", or "stiletto".
            </p>
          ) : (
            matches.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  navigate(`/product/${p.slug}`);
                }}
                className="w-full flex items-center gap-4 p-2.5 rounded-xl hover:bg-white transition-colors text-left"
              >
                <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#F4ECE8] shrink-0">
                  <SafeImage src={p.images[0]?.imageUrl || ''} alt={p.name} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#181615] truncate">{p.name}</p>
                  <p className="text-xs text-[#726662]">{p.categoryName}</p>
                </div>
                <span className="text-sm font-semibold text-[#181615] tabular-nums shrink-0">
                  {formatPKR(p.salePrice)}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
