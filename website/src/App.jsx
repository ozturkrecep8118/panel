import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
/* page-specific scenes handle backgrounds */
import Header from './components/Header';
import Footer from './components/Footer';
import ScrollArrowsBg from './components/ScrollArrowsBg';
import HomePage from './pages/HomePage';
import FeaturesPage from './pages/FeaturesPage';
import HowItWorksPage from './pages/HowItWorksPage';
import PortfolioPage from './pages/PortfolioPage';
import PricingPage from './pages/PricingPage';
import BlogPage from './pages/BlogPage';
import FaqPage from './pages/FaqPage';
import ContactPage from './pages/ContactPage';
import DynamicPage from './pages/DynamicPage';
import { useSiteData } from './context/SiteDataContext';
import { assetUrl } from './api';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, [pathname]);
  return null;
}

function ThemeSync() {
  const { data } = useSiteData();
  useEffect(() => {
    const s = data?.settings || {};
    const root = document.documentElement;
    if (s.theme_primary_color) root.style.setProperty('--primary', s.theme_primary_color);
    if (s.theme_secondary_color) root.style.setProperty('--secondary', s.theme_secondary_color);
    if (s.font_family) root.style.setProperty('--font', `"${s.font_family}", "Inter", sans-serif`);
    if (s.site_title) document.title = s.site_title;
    const fav = s.favicon ? assetUrl(s.favicon) : '';
    if (fav) {
      let link = document.querySelector("link[rel~='icon']");
      if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.appendChild(link); }
      link.href = fav;
    }
  }, [data?.settings]);
  return null;
}

export default function App() {
  return (
    <div className="site">
      <ScrollArrowsBg />
      <ScrollToTop />
      <ThemeSync />
      <Header />
      <main className="site-main">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/ozellikler" element={<FeaturesPage />} />
          <Route path="/nasil-calisir" element={<HowItWorksPage />} />
          <Route path="/portfoy" element={<PortfolioPage />} />
          <Route path="/paketler" element={<PricingPage />} />
          <Route path="/blog" element={<BlogPage />} />
          <Route path="/sss" element={<FaqPage />} />
          <Route path="/iletisim" element={<ContactPage />} />
          <Route path="/sayfa/:slug" element={<DynamicPage />} />
          <Route path="*" element={<DynamicPage />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
