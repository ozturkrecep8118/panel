import { Link } from 'react-router-dom';
import { ArrowRight, Check, Home, Layers, MapPin, Sparkles, Star, Zap } from 'lucide-react';
import HomeHero from '../components/HomeHero';
import StatVisual from '../components/StatVisual';
import VisualSlider from '../components/VisualSlider';
import FeatureModern from '../components/FeatureModern';
import { useSiteData, propertyTypeLabel } from '../context/SiteDataContext';
import { assetUrl } from '../api';
import useReveal from '../hooks/useReveal';

export default function HomePage() {
  const { data } = useSiteData();
  const { landing, sliders } = data;
  const hero = landing.hero || {};
  const features = landing.features || {};
  const how = landing.how || {};
  const stats = Array.isArray(landing.stats) ? landing.stats : [];
  const marquee = Array.isArray(landing.marquee) && landing.marquee.length ? landing.marquee : (data.partners || []).map((i) => i.title);
  const visualItems = [...(data.gallery || []), ...(data.properties || [])].filter((x) => x && x.image);
  useReveal([data, sliders?.length, visualItems.length]);

  return (
    <div className="page page-home">
      <HomeHero hero={hero} sliders={sliders} />

      {stats.length > 0 && (
        <section className="section">
          <div className="container">
            <div className="section-head" data-reveal><span className="eyebrow"><Sparkles size={14} /> Performans</span><h2>Rakamlarla Salify</h2><p>İşlem hacmi, portföy ve ilan verileri panelden beslenir.</p></div>
            <StatVisual items={stats} />
          </div>
        </section>
      )}
      {visualItems.length > 0 && (
        <section className="section visual-showcase" aria-label="Görseller">
          <div className="container">
            <VisualSlider items={visualItems} />
          </div>
        </section>
      )}

      <section className="section features-spot">
        <div className="container">
          <div className="section-head split" data-reveal><div><span className="eyebrow"><Layers size={14} /> Özellikler</span><h2>{features.title}</h2><p>{features.subtitle}</p></div><Link className="btn btn-outline" to="/ozellikler">Tümü <ArrowRight size={16} /></Link></div>
          <FeatureModern items={features.items || []} limit={6} to="/ozellikler" />
        </div>
      </section>

      <section className="section section-alt howm-home">
        <div className="container">
          <div className="section-head split" data-reveal><div><span className="eyebrow"><Zap size={14} /> Süreç</span><h2>{how.title}</h2><p>{how.subtitle}</p></div><Link className="btn btn-outline" to="/nasil-calisir">Detay <ArrowRight size={16} /></Link></div>
          <div className="howm-steps" data-reveal>
            <div className="howm-steps-track" aria-hidden="true" />
            {(how.steps || []).map((s, i, arr) => (
              <article className="howm-s" key={s.title + i} style={{ '--d': `${i * 70}ms` }}>
                <span className="howm-s-n">{i === arr.length - 1 ? <Check size={15} /> : `0${i + 1}`}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {data.properties?.length > 0 && (
        <section className="section">
          <div className="container">
            <div className="section-head split" data-reveal><div><span className="eyebrow"><Home size={14} /> Portföy</span><h2>{landing.portfolio?.title || 'Öne çıkan portföy'}</h2></div><Link className="btn btn-outline" to="/portfoy">Tümü <ArrowRight size={16} /></Link></div>
            <div className="properties-grid">
              {data.properties.slice(0, 3).map((item, i) => (
                <article className="property-card" key={item.id || i} data-reveal style={{ '--delay': `${i * 50}ms` }}>
                  <div className="property-media"><img src={assetUrl(item.image)} alt={item.title} loading="lazy" /><span className="property-type">{propertyTypeLabel(item.property_type)}</span></div>
                  <div className="property-body"><span className="property-price">{item.price}</span><h3>{item.title}</h3><p className="property-location"><MapPin size={14} /> {item.location}</p></div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {marquee?.length > 0 && (
        <section className="marquee-section" aria-label="Referanslar">
          <div className="marquee"><div className="marquee-track">{[0, 1].map((g) => (<div className="marquee-group" key={g} aria-hidden={g === 1}>{marquee.map((n, i) => (<span className="marquee-item" key={`${g}-${n}-${i}`}><Star size={14} /> {n}</span>))}</div>))}</div></div>
        </section>
      )}

      <section className="cta-band">
        <div className="container cta-band-inner" data-reveal>
          <div><h2>{landing.cta?.title || 'Portföyünüzü büyütmeye hazır mısınız?'}</h2><p>{landing.cta?.description}</p></div>
          <Link className="btn btn-light btn-lg" to="/iletisim">{landing.cta?.primary || 'Demo Talep Et'} <ArrowRight size={18} /></Link>
        </div>
      </section>
    </div>
  );
}
