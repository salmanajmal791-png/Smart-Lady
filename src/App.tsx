import { CartDrawer } from './components/CartDrawer.tsx';
import { FloatingWhatsApp } from './components/FloatingWhatsApp.tsx';
import { Footer } from './components/Footer.tsx';
import { Header } from './components/Header.tsx';
import { SearchModal } from './components/SearchModal.tsx';
import { StoreProvider, useStore } from './context/StoreContext.tsx';
import { AdminPage } from './pages/AdminPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { CartPage } from './pages/CartPage.tsx';
import { CatalogPage } from './pages/CatalogPage.tsx';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import {
  AboutPage,
  ContactPage,
  PrivacyPolicyPage,
  ReturnPolicyPage,
} from './pages/InfoPages.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { TrackOrderPage } from './pages/TrackOrderPage.tsx';

function ToastBanner() {
  const { toast } = useStore();
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 left-5 z-50 max-w-sm px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold transition-all ${
        toast.type === 'error'
          ? 'bg-[#FDF2F2] border-[#E5B7B7] text-[#8F2929]'
          : toast.type === 'info'
          ? 'bg-white border-[#DDD2CC] text-[#181615]'
          : 'bg-[#181615] border-[#2E2927] text-[#FAF7F4]'
      }`}
    >
      {toast.message}
    </div>
  );
}

function StoreRouter() {
  const { currentPath } = useStore();
  const path = currentPath.replace(/\/+$/, '') || '/';

  if (path === '/') return <HomePage />;
  if (path === '/shop') return <CatalogPage mode="all" />;
  if (path === '/new-arrivals') return <CatalogPage mode="new" />;
  if (path === '/best-sellers') return <CatalogPage mode="bestsellers" />;
  if (path.startsWith('/collections/')) {
    const slug = path.slice('/collections/'.length);
    return <CatalogPage mode="category" categorySlug={slug} />;
  }
  if (path.startsWith('/product/')) {
    const slug = path.slice('/product/'.length);
    return <ProductDetailPage slugOrId={slug} />;
  }
  if (path === '/cart') return <CartPage />;
  if (path === '/checkout') return <CheckoutPage />;
  if (path === '/auth') return <AuthPage />;
  if (path === '/track-order') return <TrackOrderPage />;
  if (path === '/about') return <AboutPage />;
  if (path === '/contact') return <ContactPage />;
  if (path === '/privacy-policy') return <PrivacyPolicyPage />;
  if (path === '/return-policy') return <ReturnPolicyPage />;
  if (path === '/admin') return <AdminPage />;

  return <HomePage />;
}

export default function App() {
  return (
    <StoreProvider>
      <div className="min-h-screen flex flex-col bg-[#FAF7F4] text-[#181615]">
        <Header />
        <main className="flex-1">
          <StoreRouter />
        </main>
        <Footer />
        <CartDrawer />
        <SearchModal />
        <FloatingWhatsApp />
        <ToastBanner />
      </div>
    </StoreProvider>
  );
}
