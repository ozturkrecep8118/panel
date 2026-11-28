import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown, MessageCircle, ShieldCheck } from 'lucide-react';
import PageHero from '../components/PageHero';
import { useSiteData } from '../context/SiteDataContext';
import useReveal from '../hooks/useReveal';

export default function FaqPage() {
  const { data } = useSiteData();
  const faqIntro = data.landing?.faq || {};
  const [openFaq, setOpenFaq] = useState(0);
  useReveal(data);
  return (
    <div className="page page-faq">
      <PageHero eyebrow="SSS" icon={ShieldCheck} title={faqIntro.title || 'Sıkça sorulan sorular'} subtitle={faqIntro.subtitle}>
        <Link className="btn btn-primary btn-lg" to="/iletisim">Sorunuzu Sorun <ArrowRight size={18} /></Link>
      </PageHero>
      <section className="section">
        <div className="container faq-wrap">
          <div className="faq-list" data-reveal>
            {(data.faqs || []).map((item, i) => {
              const open = openFaq === i;
              return (
                <div className={`faq-item${open ? ' open' : ''}`} key={item.id || i}>
                  <button type="button" onClick={() => setOpenFaq(open ? -1 : i)} aria-expanded={open}><span>{item.question}</span><ChevronDown size={18} /></button>
                  <div className="faq-answer"><p>{item.answer}</p></div>
                </div>
              );
            })}
          </div>
          <div className="faq-help-card" data-reveal style={{ '--delay': '80ms' }}>
            <span className="faq-help-icon"><MessageCircle size={24} /></span>
            <h3>Başka sorunuz mu var?</h3><p>Ekibimiz yardımcı olmaktan memnuniyet duyar.</p>
            <Link className="btn btn-primary" to="/iletisim">İletişime Geç <ArrowRight size={16} /></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
