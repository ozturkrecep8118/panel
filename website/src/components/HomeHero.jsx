import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, Pause, Play, Sparkles } from "lucide-react";
import HeroMockup from "./HeroMockup";
import Counter from "./Counter";
import { assetUrl } from "../api";

const pct = (v, i) => { const n = Number(v); if (!Number.isFinite(n) || (typeof v === "string" && /[^\d.,-]/.test(v))) return 65; return Math.min(100, Math.max(22, (Math.abs(n) % 100) || 55 + i * 12)); };

export default function HomeHero({ hero = {}, sliders = [] }) {
  const slides = (sliders || []).filter((s) => s.web_image || s.title || s.subtitle || s.description);
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const active = slides[idx] || null;
  useEffect(() => { setIdx(0); }, [slides.length]);
  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % slides.length), 5600);
    return () => clearInterval(t);
  }, [slides.length, paused]);

  const title = active?.title || hero.title || "Emlak Yönetimini";
  const accent = active?.subtitle || hero.titleAccent || "Kolaylaştırın";
  const desc = active?.description || hero.description;
  const ctaHref = active?.link_url || "/iletisim";
  const ctaLabel = active?.link_title || hero.primaryCta || "Demo Talep Et";
  const CtaA = /^https?:|^#|^mailto:/i.test(ctaHref) ? "a" : Link;
  const ctaProps = CtaA === "a" ? { href: ctaHref } : { to: ctaHref };
  const go = (d) => setIdx((i) => (i + d + slides.length) % slides.length);

  return (
    <section className="hero hero-slider" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="hero-bg" aria-hidden="true">
        {slides.map((s, i) => (
          <div key={s.id || i} className={`hero-slide-bg ${i === idx ? "active" : ""}`} style={s.web_image ? { backgroundImage: `url(${assetUrl(s.web_image)})` } : undefined} />
        ))}
        {!slides.length && <><div className="orb orb-1" /><div className="orb orb-2" /><div className="orb orb-3" /></>}
        <div className="hero-overlay" />
        <div className="hero-grid-lines" />
      </div>
      <div className="container hero-inner">
        <div className="hero-copy">
          <div className="hero-kicker-row" data-reveal>
            <span className="hero-badge"><Sparkles size={14} /> {hero.badge || "Öne çıkan"}</span>
            {slides.length > 1 && <span className="hero-slide-count">{String(idx + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}</span>}
          </div>

          <div className="hero-slide-panel" key={idx}>
            <h1><span className="hero-title-main">{title}</span> <span className="gradient-text">{accent}</span></h1>
            <p className="hero-desc">{desc}</p>
          </div>

          <div className="hero-actions" data-reveal style={{ "--delay": "120ms" }}>
            <CtaA className="btn btn-primary btn-lg" {...ctaProps}>{ctaLabel} <ArrowRight size={18} /></CtaA>
            <Link className="btn btn-outline btn-lg" to="/nasil-calisir"><span className="play-dot"><Play size={14} /></span> {hero.secondaryCta || "Nasıl Çalışır"}</Link>
          </div>

          {hero.note && <p className="hero-note" data-reveal style={{ "--delay": "160ms" }}><Check size={15} /> {hero.note}</p>}

          {hero.trust?.length > 0 && (
            <div className="hero-trust hero-trust-graphic" data-reveal style={{ "--delay": "200ms" }}>
              {hero.trust.map((item, index) => (
                <div className="trust-item trust-graphic" key={`${item.label}-${index}`}>
                  <div className="trust-graphic-top"><strong><Counter value={item.value} suffix={item.suffix} decimals={Number(item.decimals)||0} /></strong><span className="trust-pct">{pct(item.value,index)}%</span></div>
                  <div className="trust-meter" aria-hidden="true"><i style={{ width: `${pct(item.value,index)}%`, animationDelay: `${index*120}ms` }} /></div>
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          )}

          {slides.length > 1 && (
            <div className="hero-controls" data-reveal style={{ "--delay": "240ms" }}>
              <button type="button" className="hero-nav" aria-label="Önceki" onClick={() => go(-1)}><ArrowLeft size={18} /></button>
              <div className="hero-dots" role="tablist" aria-label="Slider">
                {slides.map((s, i) => (
                  <button key={s.id || i} type="button" className={`hero-dot ${i === idx ? "active" : ""}`} aria-label={`Slayt ${i + 1}`} aria-selected={i === idx} onClick={() => setIdx(i)}>
                    {i === idx && !paused && <span className="hero-dot-progress" />}
                  </button>
                ))}
              </div>
              <button type="button" className="hero-nav" aria-label={paused ? "Oynat" : "Duraklat"} onClick={() => setPaused((p) => !p)}>{paused ? <Play size={16} /> : <Pause size={16} />}</button>
              <button type="button" className="hero-nav" aria-label="Sonraki" onClick={() => go(1)}><ArrowRight size={18} /></button>
            </div>
          )}
        </div>
        <div className="hero-right">
          {active?.web_image && <figure className="hero-slide-thumb" aria-hidden="true"><img src={assetUrl(active.web_image)} alt="" /><span /></figure>}
          <HeroMockup />
        </div>
      </div>
    </section>
  );
}
