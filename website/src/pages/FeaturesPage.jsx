import { Link } from 'react-router-dom';
import { ArrowRight, Layers, Sparkles } from 'lucide-react';
import PageHero from '../components/PageHero';
import FeatureModern from '../components/FeatureModern';
import { useSiteData } from '../context/SiteDataContext';
import { assetUrl } from '../api';
import useReveal from '../hooks/useReveal';

export default function FeaturesPage() {
  const { data } = useSiteData();
  const features = data.landing?.features || {};
  const imgs = (data.gallery || []).map(g => assetUrl(g.image)).filter(Boolean);
  useReveal(data);
  return (
    <div className="page page-features">
      <PageHero eyebrow="Özellikler" icon={Layers} title={features.title || 'Her şey tek platformda'} subtitle={features.subtitle}>
        <Link className="btn btn-primary btn-lg" to="/iletisim">Demo Talep Et <ArrowRight size={18} /></Link>
        <Link className="btn btn-outline btn-lg" to="/paketler">Paketler</Link>
      </PageHero>
      <section className="section features-spot">
        <div className="container">
          <FeatureModern items={features.items || []} to="/iletisim" />
        </div>
      </section>
      {imgs[0] && (
        <section className="section section-alt">
          <div className="container simple-media-grid" data-reveal>
            <figure className="media-card"><img src={imgs[0]} alt="" loading="lazy" /></figure>
            <div><span className="eyebrow"><Sparkles size={14} /> Platform</span><h2>İş akışınıza uygun sade yönetim</h2><p>Portföy, kiracı, tahsilat ve bakım süreçlerini tek panelden takip edin. Modüller panel ayarlarınıza göre büyür.</p></div>
          </div>
        </section>
      )}
    </div>
  );
}
