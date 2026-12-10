import { useState, type FormEvent } from 'react';
import { MapPin, MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { WHATSAPP_DISPLAY, WHATSAPP_LINK } from '../utils/format.ts';
import { BrandLogo } from './BrandLogo.tsx';

export function Footer() {
  const { navigate, showToast } = useStore();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not subscribe');
      setEmail('');
      showToast('Welcome to Smart Lady! You are subscribed to new collection previews.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Subscription failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#181615] text-[#FAF7F4] border-t border-[#2E2927]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-[#2E2927]">
          {/* Brand & Atelier Info */}
          <div className="lg:col-span-4 space-y-4">
            <BrandLogo inverted />
            <p className="text-sm text-[#CFC4BE] leading-relaxed max-w-sm">
              Handcrafted Pakistani ladies footwear celebrating heritage embroidery, modern silhouettes,
              and all-day comfort. Owned and curated by Sulman Ajmal.
            </p>
            <div className="space-y-2 text-xs text-[#CFC4BE] pt-1">
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#E9C6C9] shrink-0 mt-0.5" />
                <span>Sialkot Road, Gujranwala, Punjab, Pakistan</span>
              </p>
              <a
                href={WHATSAPP_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-[#E9C6C9] hover:text-white transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>WhatsApp Business: {WHATSAPP_DISPLAY}</span>
              </a>
            </div>
          </div>

          {/* Collections */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#E9C6C9]">
              Collections
            </h4>
            <ul className="space-y-2 text-sm text-[#CFC4BE]">
              {[
                { label: 'Shop All Shoes', path: '/shop' },
                { label: 'New Arrivals', path: '/new-arrivals' },
                { label: 'Best Sellers', path: '/best-sellers' },
                { label: 'Heels', path: '/collections/heels' },
                { label: 'Bridal Shoes', path: '/collections/bridal' },
                { label: 'Khussa', path: '/collections/khussa' },
                { label: 'Sandals', path: '/collections/sandals' },
                { label: 'Flats', path: '/collections/flats' },
                { label: 'Sneakers', path: '/collections/sneakers' },
              ].map((link) => (
                <li key={link.path}>
                  <button
                    type="button"
                    onClick={() => navigate(link.path)}
                    className="hover:text-white transition-colors text-left"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Customer Care */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#E9C6C9]">
              Customer Care
            </h4>
            <ul className="space-y-2 text-sm text-[#CFC4BE]">
              {[
                { label: 'Track Your Order', path: '/track-order' },
                { label: 'Shopping Bag', path: '/cart' },
                { label: 'Customer Account', path: '/auth' },
                { label: 'About Our Atelier', path: '/about' },
                { label: 'Contact Us', path: '/contact' },
                { label: 'Return & Exchange Policy', path: '/return-policy' },
                { label: 'Privacy Policy', path: '/privacy-policy' },
                { label: 'Admin Dashboard', path: '/admin' },
              ].map((link) => (
                <li key={link.path}>
                  <button
                    type="button"
                    onClick={() => navigate(link.path)}
                    className="hover:text-white transition-colors text-left"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Newsletter */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#E9C6C9]">
              Private Previews
            </h4>
            <p className="text-sm text-[#CFC4BE] leading-relaxed">
              Receive early access to Eid capsules, bridal drops, and seasonal sizing restocks.
            </p>
            <form onSubmit={handleSubscribe} className="space-y-2.5 pt-1">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#24201E] border border-[#38322F] text-sm text-white placeholder:text-[#8E827D] focus:outline-none focus:border-[#E9C6C9]"
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full px-4 py-2.5 rounded-lg bg-[#E9C6C9] text-[#181615] text-xs font-semibold tracking-wide hover:bg-[#F3D8DA] transition-colors disabled:opacity-60"
              >
                {submitting ? 'Joining...' : 'Subscribe'}
              </button>
            </form>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#9E928D]">
          <p>© {new Date().getFullYear()} Smart Lady Footwear · Sialkot Road, Gujranwala. All rights reserved.</p>
          <p>Prices in Pakistani Rupees (PKR) · Nationwide Express Courier</p>
        </div>
      </div>
    </footer>
  );
}
