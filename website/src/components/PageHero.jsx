import Counter from "./Counter";

const pct = (v, i) => { const n = Number(v); if (!Number.isFinite(n) || (typeof v === "string" && /[^\d.,-]/.test(v))) return 65; return Math.min(100, Math.max(22, (Math.abs(n) % 100) || 55 + i * 12)); };

function PageHero({ eyebrow, title, titleAccent, subtitle, icon: Icon, children, trust = [], note }) {
  return (
    <section className="page-hero">
      <div className="page-hero-bg" aria-hidden="true">
        <div className="page-orbit page-orbit-1" />
        <div className="page-orbit page-orbit-2" />
        <div className="page-orbit page-orbit-3" />
        <div className="page-sparkles">
          {Array.from({ length: 14 }).map((_, index) => (
            <span key={index} style={{ "--i": index }} />
          ))}
        </div>
      </div>
      <div className="container page-hero-inner">
        <div className="page-hero-copy">
          {eyebrow && <span className="eyebrow" data-reveal>{Icon && <Icon size={14} />} {eyebrow}</span>}
          <h1 data-reveal style={{ "--delay": "60ms" }}>{title} {titleAccent && <span className="gradient-text">{titleAccent}</span>}</h1>
          {subtitle && <p data-reveal style={{ "--delay": "120ms" }}>{subtitle}</p>}
          {children && <div className="page-hero-actions" data-reveal style={{ "--delay": "180ms" }}>{children}</div>}
          {note && <p className="hero-note" data-reveal style={{ "--delay": "210ms" }}>{note}</p>}
          {trust?.length > 0 && (
            <div className="hero-trust hero-trust-graphic" data-reveal style={{ "--delay": "240ms" }}>
              {trust.map((item, index) => (
                <div className="trust-item trust-graphic" key={`${item.label}-${index}`}>
                  <div className="trust-graphic-top">
                    <strong><Counter value={item.value} suffix={item.suffix} decimals={Number(item.decimals) || 0} /></strong>
                    <span className="trust-pct">{pct(item.value, index)}%</span>
                  </div>
                  <div className="trust-meter" aria-hidden="true"><i style={{ width: `${pct(item.value, index)}%`, animationDelay: `${index * 120}ms` }} /></div>
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="page-hero-visual" data-reveal style={{ "--delay": "160ms" }} aria-hidden="true">
          <div className="page-hero-ring ring-a" />
          <div className="page-hero-ring ring-b" />
          <div className="hero-mini-chart">
            <div className="hero-mini-bars">
              {(trust.length ? trust : [{value:50},{value:80},{value:65},{value:90}]).slice(0,4).map((t,i)=>(
                <span key={i} style={{ height: `${pct(t.value,i)}%`, animationDelay: `${i*80}ms` }} />
              ))}
            </div>
            <div className="hero-mini-legend"><strong><Counter value={trust?.[0]?.value ?? 500} suffix={trust?.[0]?.suffix ?? "+"} /></strong><span>canlı metrik</span></div>
          </div>
          <div className="page-hero-core">{Icon && <Icon size={46} />}</div>
          {trust?.[0] && <div className="page-hero-chip chip-a"><span /><strong><Counter value={trust[0].value} suffix={trust[0].suffix} decimals={Number(trust[0].decimals)||0} /></strong>&nbsp;{trust[0].label}</div>}
          {trust?.[1] && <div className="page-hero-chip chip-b"><span /><strong><Counter value={trust[1].value} suffix={trust[1].suffix} decimals={Number(trust[1].decimals)||0} /></strong>&nbsp;{trust[1].label}</div>}
          {trust?.[2] ? <div className="page-hero-chip chip-c"><span /><strong><Counter value={trust[2].value} suffix={trust[2].suffix} decimals={Number(trust[2].decimals)||0} /></strong>&nbsp;{trust[2].label}</div> : <div className="page-hero-chip chip-c"><span />Canlı panel</div>}
        </div>
      </div>
    </section>
  );
}

export default PageHero;
