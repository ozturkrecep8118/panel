import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowRight, Menu, X } from 'lucide-react';
import LogoMark from './LogoMark';
import { useSiteData } from '../context/SiteDataContext';

export const BASE_NAV_LINKS = [
  { to: '/', label: 'Ana Sayfa', end: true },
  { to: '/ozellikler', label: 'Özellikler' },
  { to: '/nasil-calisir', label: 'Nasıl Çalışır' },
  { to: '/portfoy', label: 'Portföy' },
  { to: '/paketler', label: 'Paketler' },
  { to: '/blog', label: 'Blog' },
  { to: '/sss', label: 'SSS' },
  { to: '/iletisim', label: 'İletişim' }
];

const panelPathForPage = (page) => {
  if (!page?.slug) return '/';
  if (page.slug === 'landing' || page.slug === 'anasayfa' || page.slug === 'home') return '/';
  const builtin = { iletisim: '/iletisim', 'iletisim-bilgileri': '/iletisim', ozellikler: '/ozellikler', portfoy: '/portfoy', paketler: '/paketler', blog: '/blog', sss: '/sss', 'nasil-calisir': '/nasil-calisir' };
  return builtin[page.slug] || `/sayfa/${page.slug}`;
};

export function useNavLinks(data) {
  return useMemo(() => {
    const pages = Array.isArray(data?.pages) ? data.pages : [];
    const menuPages = pages.filter((p) => p.show_in_menu && p.title && p.slug && p.slug !== 'landing');
    if (!menuPages.length) return BASE_NAV_LINKS;
    const items = [{ to: '/', label: 'Ana Sayfa', end: true }];
    menuPages.forEach((p) => {
      const to = panelPathForPage(p);
      if (!items.some((i) => i.to === to)) items.push({ to, label: p.title, end: to === '/' });
    });
    if (!items.some((i) => i.to === '/iletisim')) items.push({ to: '/iletisim', label: 'İletişim' });
    return items;
  }, [data?.pages]);
}

function Header() {
  const { data } = useSiteData();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const brand = data.landing?.brand || {};
  const settings = data.settings || {};
  const navLinks = useNavLinks(data);
  const logoSrc = settings.logo_light || settings.logo_dark || settings.logo || '';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { setMenuOpen(false); }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  const siteTitle = settings.site_title || `${brand.name || 'Salify'}${brand.suffix || ''}`;

  return (
    <header className={`header${menuOpen ? ' menu-open' : ''}${scrolled ? ' scrolled' : ''}`}>
      <div className="container header-inner">
        <Link className="brand" to="/" onClick={() => setMenuOpen(false)}>
          <LogoMark src={logoSrc} alt={siteTitle} />
          <span className="brand-text">
            <strong>{brand.name || settings.site_title || 'Salify'}<em>{brand.suffix || ''}</em></strong>
            <small>{brand.tagline || settings.site_slogan || ''}</small>
          </span>
        </Link>

        <nav className="nav">
          {navLinks.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={({ isActive }) => isActive ? 'active' : ''}>
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="header-actions">
          <a className="btn btn-ghost header-login" href="http://localhost:5173" target="_blank" rel="noreferrer">
            Panele Giriş
          </a>
          <Link className="btn btn-primary" to="/iletisim">
            Demo Talep Et <ArrowRight size={16} />
          </Link>
          <button type="button" className="menu-toggle" aria-label={menuOpen ? 'Menüyü kapat' : 'Menüyü aç'} aria-expanded={menuOpen} onClick={() => setMenuOpen((prev) => !prev)}>
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      <div className={`mobile-menu${menuOpen ? ' open' : ''}`}>
        {navLinks.map((link) => (
          <NavLink key={link.to} to={link.to} end={link.end} onClick={() => setMenuOpen(false)}>
            {link.label}
          </NavLink>
        ))}
        <Link className="mobile-menu-cta" to="/iletisim" onClick={() => setMenuOpen(false)}>
          Demo Talep Et <ArrowRight size={16} />
        </Link>
      </div>
    </header>
  );
}

export default Header;
