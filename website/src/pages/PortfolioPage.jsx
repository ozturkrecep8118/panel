import { Link } from 'react-router-dom';
import { ArrowRight, Bath, Home, MapPin, Ruler } from 'lucide-react';
import PageHero from '../components/PageHero';
import { useSiteData, propertyTypeLabel, statusLabel } from '../context/SiteDataContext';
import { assetUrl } from '../api';
import useReveal from '../hooks/useReveal';

export default function PortfolioPage() {
  const { data } = useSiteData();
  const portfolio = data.landing?.portfolio || {};
  const gallery = data.landing?.gallery || {};
  useReveal(data);
  return (
    <div className="page page-portfolio">
      <PageHero eyebrow="Portföy" icon={Home} title={portfolio.title || 'Yönetilen portföy'} subtitle={portfolio.subtitle}>
        <Link className="btn btn-primary btn-lg" to="/iletisim">Portföyünüzü Ekleyin <ArrowRight size={18} /></Link>
      </PageHero>
      {data.properties?.length > 0 && (
        <section className="section">
          <div className="container">
            <div className="properties-grid properties-grid-lg">
              {data.properties.map((item, i) => (
                <article className="property-card" key={item.id || i} data-reveal style={{ '--delay': `${(i % 6) * 50}ms` }}>
                  <div className="property-media">
                    <img src={assetUrl(item.image)} alt={item.title} loading="lazy" />
                    <span className="property-type">{propertyTypeLabel(item.property_type)}</span>
                    {statusLabel(item.status_label) && <span className="property-status">{statusLabel(item.status_label)}</span>}
                  </div>
                  <div className="property-body">
                    <span className="property-price">{item.price}</span><h3>{item.title}</h3>
                    <p className="property-location"><MapPin size={14} /> {item.location}</p>
                    <div className="property-meta"><span><Home size={15} /> {item.rooms}</span><span><Bath size={15} /> {item.bathrooms}</span><span><Ruler size={15} /> {item.area_m2} m²</span></div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
      {data.gallery?.length > 0 && (
        <section className="section section-alt">
          <div className="container">
            <div className="section-head" data-reveal><h2>{gallery.title || 'Galeri'}</h2><p>{gallery.subtitle}</p></div>
            <div className="gallery-grid gallery-grid-lg">
              {data.gallery.map((item, i) => (
                <figure className="gallery-item" key={item.id || i} data-reveal style={{ '--delay': `${(i % 6) * 50}ms` }}>
                  <img src={assetUrl(item.image)} alt={item.title || 'Galeri'} loading="lazy" />
                  <figcaption><strong>{item.title}</strong></figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
