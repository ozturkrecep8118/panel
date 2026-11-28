import { Link } from 'react-router-dom';
import { ArrowRight, Check, Sparkles, Zap } from 'lucide-react';
import PageHero from '../components/PageHero';
import { useSiteData } from '../context/SiteDataContext';
import { assetUrl } from '../api';
import useReveal from '../hooks/useReveal';

export default function HowItWorksPage() {
  const { data } = useSiteData();
  const how = data.landing?.how || {};
  const img = assetUrl(data.gallery?.[1]?.image || data.properties?.[0]?.image);
  const steps = how.steps || [];
  useReveal([data, steps.length]);
  return (
    <div className="page page-how">
      <PageHero eyebrow="Nasıl çalışır" icon={Zap} title={how.title || 'Hızlı kurulum'} subtitle={how.subtitle}>
        <Link className="btn btn-primary btn-lg" to="/iletisim">Hemen başla <ArrowRight size={18} /></Link>
      </PageHero>
      <section className="section howm">
        <div className="container">
          <div className="howm-wrap">
            <div className="howm-flow" data-reveal>
              <div className="howm-line" aria-hidden="true"><i /></div>
              {steps.map((step, i) => (
                <article className="howm-node" key={step.title + i} style={{ '--d': `${i * 80}ms` }}>
                  <div className="howm-pin"><span>{i === steps.length - 1 ? <Check size={16} /> : String(i + 1).padStart(2, '0')}</span></div>
                  <div className="howm-card">
                    <span className="howm-tag">Adım {i + 1}</span>
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                  </div>
                </article>
              ))}
            </div>
            <aside className="howm-side" data-reveal style={{ '--d': '100ms' }}>
              {img && <figure className="howm-visual"><img src={img} alt="" loading="lazy" /><div className="howm-visual-ui"><Sparkles size={14} /> Kurulum akışı</div></figure>}
              <div className="howm-panel">
                <strong>Birlikte kuralım</strong>
                <p>Portföy aktarımı, ekip ve süreç tanımıyla kısa sürede canlıya geçin.</p>
                <Link className="btn btn-primary" to="/iletisim">Demo talep et <ArrowRight size={16} /></Link>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
