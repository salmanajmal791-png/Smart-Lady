import { useState } from 'react';
import { Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { BrandLogo } from './BrandLogo.tsx';

export function Header() {
  const {
    currentPath,
    navigate,
    cartCount,
    setCartOpen,
    setSearchOpen,
    profile,
    settings,
  } = useStore();
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { label: 'Shop All', path: '/shop' },
    { label: 'Bridal', path: '/collections/bridal' },
    { label: 'Khussa', path: '/collections/khussa' },
    { label: 'Track Order', path: '/track-order' },
    { label: 'About', path: '/about' },
  ];

  const handleNav = (path: string) => {
    setMobileMenuOpen(false);
    navigate(path);
  };

  return (
    <div className="sticky top-0 z-40">
      {settings.showAnnouncement && !bannerDismissed && (
        <div className="bg-[#181615] text-[#FAF7F4] h-8 px-4 flex items-center justify-between text-xs">
          <span className="w-5" aria-hidden="true" />
          <p className="truncate text-center tracking-wide">{settings.announcementText}</p>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Dismiss announcement"
            className="text-[#CFC4BE] hover:text-white p-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <header className="bg-[#FAF7F4]/95 backdrop-blur-md border-b border-[#E6DDD7]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNav('/')}
            className="text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#181615] shrink-0"
          >
            <BrandLogo />
          </button>

          {/* Zone 2: 5 Clean Single-Line Nav Links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#544A47]" aria-label="Primary">
            {navItems.map((item) => {
              const isActive = currentPath === item.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleNav(item.path)}
                  className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b ${
                    isActive
                      ? 'text-[#181615] border-[#181615]'
                      : 'border-transparent hover:text-[#181615] hover:border-[#C97B84]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Compact Primary Action Cluster */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search shoes"
              className="p-2.5 text-[#181615] hover:bg-[#F4ECE8] rounded-lg transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => handleNav('/auth')}
              aria-label={profile ? 'My Account' : 'Sign In'}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#181615] hover:bg-[#F4ECE8] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <User className="w-4 h-4" />
              <span>{profile ? profile.fullName.split(' ')[0] : 'Account'}</span>
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#181615] text-[#FAF7F4] rounded-lg hover:bg-[#312C2A] transition-colors whitespace-nowrap shrink-0 tabular-nums"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#E9C6C9]" />
              <span>Bag ({cartCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2 text-[#181615] hover:bg-[#F4ECE8] rounded-lg"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#E6DDD7] bg-[#FAF7F4] px-4 py-4 space-y-1">
            {[
              { label: 'Home', path: '/' },
              { label: 'Shop All Shoes', path: '/shop' },
              { label: 'New Arrivals', path: '/new-arrivals' },
              { label: 'Best Sellers', path: '/best-sellers' },
              { label: 'Heels Collection', path: '/collections/heels' },
              { label: 'Flats Collection', path: '/collections/flats' },
              { label: 'Sandals Collection', path: '/collections/sandals' },
              { label: 'Khussa Collection', path: '/collections/khussa' },
              { label: 'Bridal Shoes', path: '/collections/bridal' },
              { label: 'Sneakers Collection', path: '/collections/sneakers' },
              { label: 'Track Order', path: '/track-order' },
              { label: 'My Account', path: '/auth' },
              { label: 'About Us', path: '/about' },
              { label: 'Contact Us', path: '/contact' },
              { label: 'Admin Portal', path: '/admin' },
            ].map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => handleNav(item.path)}
                className="w-full text-left px-3 py-2.5 text-sm font-medium text-[#181615] hover:bg-[#F4ECE8] rounded-lg"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </header>
    </div>
  );
}
