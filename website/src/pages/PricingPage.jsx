import { Link } from 'react-router-dom';
import { ArrowRight, Check, Sparkles, Wallet } from 'lucide-react';
import PageHero from '../components/PageHero';
import { useSiteData } from '../context/SiteDataContext';
import useReveal from '../hooks/useReveal';

export default function PricingPage() {
  const { data } = useSiteData();
  const pricing = data.landing?.pricing || {};
  useReveal(data);
  return (
    <div className="page page-pricing">
      <PageHero eyebrow="Paketler" icon={Wallet} title={pricing.title || 'Paketler'} subtitle={pricing.subtitle}>
        <a className="btn btn-primary btn-lg" href="#paket-listesi">Paketleri Gör <ArrowRight size={18} /></a>
      </PageHero>
      <section className="section" id="paket-listesi">
        <div className="container">
          <div className="pricing-grid">
            {(pricing.plans || []).map((plan, i) => (
              <article className={`pricing-card${plan.popular ? ' popular' : ''}`} key={plan.name + i} data-reveal style={{ '--delay': `${i * 80}ms` }}>
                {plan.popular && <span className="popular-badge">En Popüler</span>}
                <h3>{plan.name}</h3><p className="plan-desc">{plan.description}</p>
                <div className="plan-price"><strong>{plan.price}</strong>{plan.period && <span>{plan.period}</span>}</div>
                <ul>{(plan.features || []).map((f) => <li key={f}><Check size={16} /> {f}</li>)}</ul>
                <Link className={`btn ${plan.popular ? 'btn-primary' : 'btn-outline'} btn-block`} to="/iletisim">{plan.cta || 'Başla'} <ArrowRight size={16} /></Link>
              </article>
            ))}
          </div>
          <div className="trust-row" data-reveal>{['Kredi kartı gerekmez', 'İstediğiniz zaman iptal', 'Kurulum desteği'].map(t => <span key={t} className="trust-chip"><Check size={14} /> {t}</span>)}</div>
        </div>
      </section>
      <section className="cta-band">
        <div className="container cta-band-inner" data-reveal><div><h2><Sparkles size={20} /> Kararsız mısınız?</h2><p>İhtiyacınıza uygun paketi birlikte seçelim.</p></div><Link className="btn btn-light btn-lg" to="/iletisim">Bize Ulaşın <ArrowRight size={18} /></Link></div>
      </section>
    </div>
  );
}
