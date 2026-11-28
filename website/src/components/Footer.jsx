import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, AtSign, Briefcase, Camera, Globe, MessageCircle } from 'lucide-react';
import LogoMark from './LogoMark';
import { useSiteData } from '../context/SiteDataContext';
import { subscribeNewsletter } from '../api';
import { useNavLinks } from './Header';

const SOCIAL_ICONS = { instagram: Camera, facebook: MessageCircle, linkedin: Briefcase, twitter: AtSign, x: AtSign };
const panelPathForPage = (page) => {
  if (!page?.slug || page.slug === 'landing' || page.slug === 'anasayfa' || page.slug === 'home') return '/';
  const builtin = { iletisim: '/iletisim', 'iletisim-bilgileri': '/iletisim', ozellikler: '/ozellikler', portfoy: '/portfoy', paketler: '/paketler', blog: '/blog', sss: '/sss', 'nasil-calisir': '/nasil-calisir' };
  return builtin[page.slug] || `/sayfa/${page.slug}`;
};

function Footer() {
  const { data } = useSiteData();
  const brand = data.landing?.brand || {};
  const footer = data.landing?.footer || {};
  const settings = data.settings || {};
  const social = data.social || [];
  const navLinks = useNavLinks(data);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterState, setNewsletterState] = useState({ status: 'idle', message: '' });
  const logoSrc = settings.logo_light || settings.logo_dark || settings.logo || '';
  const siteTitle = settings.site_title || `${brand.name || 'Salify'}${brand.suffix || ''}`;

  const footerPages = useMemo(() => {
    const pages = Array.isArray(data?.pages) ? data.pages : [];
    return pages.filter((p) => (p.show_in_footer || p.show_in_menu) && p.title && p.slug && p.slug !== 'landing');
  }, [data?.pages]);

  const handleNewsletterSubmit = async (event) => {
    event.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterState({ status: 'loading', message: '' });
    try {
      const response = await subscribeNewsletter({ email: newsletterEmail });
      setNewsletterState({ status: 'success', message: response?.message || 'E-bülten aboneliğiniz kaydedildi.' });
      setNewsletterEmail('');
    } catch (error) {
      setNewsletterState({ status: 'error', message: error.message });
    }
  };

  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Link className="brand" to="/">
            <LogoMark src={logoSrc} alt={siteTitle} />
            <span className="brand-text">
              <strong>{brand.name || settings.site_title || 'Salify'}<em>{brand.suffix || ''}</em></strong>
              <small>{brand.tagline || settings.site_slogan || ''}</small>
            </span>
          </Link>
          <p>{footer.description || settings.site_description}</p>
          <div className="footer-social">
            {social.map((item) => {
              const Icon = SOCIAL_ICONS[item.platform] || Globe;
              return (
                <a key={`${item.platform}-${item.url}`} href={item.url} target="_blank" rel="noreferrer" aria-label={item.platform}><Icon size={17} /></a>
              );
            })}
          </div>
        </div>

        <div className="footer-col">
          <h4>Menü</h4>
          {navLinks.slice(0, 7).map((link) => <Link key={link.to} to={link.to}>{link.label}</Link>)}
        </div>

        <div className="footer-col">
          <h4>Sayfalar</h4>
          {footerPages.length ? footerPages.slice(0, 8).map((p) => <Link key={p.id || p.slug} to={panelPathForPage(p)}>{p.title}</Link>) : (
            <><Link to="/portfoy">Portföy</Link><Link to="/blog">Blog</Link><Link to="/sss">SSS</Link><Link to="/iletisim">İletişim</Link></>
          )}
        </div>

        <div className="footer-col footer-newsletter">
          <h4>E-bülten</h4>
          <p>Emlak yönetimi ipuçları ve ürün güncellemeleri için abone olun.</p>
          <form onSubmit={handleNewsletterSubmit}>
            <input type="email" required value={newsletterEmail} onChange={(event) => setNewsletterEmail(event.target.value)} placeholder="E-posta adresiniz" aria-label="E-bülten e-posta adresi" />
            <button type="submit" aria-label="Abone ol" disabled={newsletterState.status === 'loading'}><ArrowRight size={17} /></button>
          </form>
          {newsletterState.message && <p className={`form-message ${newsletterState.status}`}>{newsletterState.message}</p>}
        </div>
      </div>

      <div className="container footer-bottom">
        <span>{footer.copyright || settings.copyright_text || `© ${new Date().getFullYear()} ${siteTitle}`}</span>
        <span>{footer.credit || ''}</span>
      </div>
    </footer>
  );
}

export default Footer;
