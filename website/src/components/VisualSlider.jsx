import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, MapPin, Pause, Play } from "lucide-react";
import { assetUrl } from "../api";
import { propertyTypeLabel } from "../context/SiteDataContext";

export default function VisualSlider({ items = [] }) {
  const slides = useMemo(() => (items || []).filter((x) => x && x.image).slice(0, 12), [items]);
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [dir, setDir] = useState(1);
  useEffect(() => { setIdx(0); }, [slides.length]);
  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const t = setInterval(() => { setDir(1); setIdx((i) => (i + 1) % slides.length); }, 5200);
    return () => clearInterval(t);
  }, [slides.length, paused]);
  if (!slides.length) return null;
  const go = (d) => { setDir(d); setIdx((i) => (i + d + slides.length) % slides.length); };
  const a = slides[idx];
  const type = a.property_type ? propertyTypeLabel(a.property_type) : "Vitrin";
  const sub = a.location || a.description || "";
  const r = 15; const c = 2 * Math.PI * r;

  return (
    <div className={`visual-slider v3 ${dir > 0 ? "d-next" : "d-prev"}`} data-reveal onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="vs3-stage">
        <div className="vs3-aurora" aria-hidden="true" />
        {slides.map((s, i) => (
          <figure key={(s.id || s.image) + i} className={`vs3-slide ${i === idx ? "on" : i === (idx - 1 + slides.length) % slides.length ? "off" : ""}`} aria-hidden={i !== idx}>
            <img src={assetUrl(s.image)} alt={s.title || ""} loading={i < 2 ? "eager" : "lazy"} />
          </figure>
        ))}
        <div className="vs3-shade" />
        <div className="vs3-content" key={idx}>
          <div className="vs3-water" aria-hidden="true">{String(idx + 1).padStart(2, "0")}</div>
          <div className="vs3-stack">
            <div className="vs3-meta-row">
              <span className="vs3-type">{type}</span>
              <span className="vs3-sep" />
              <span className="vs3-total">{String(idx + 1).padStart(2, "0")} — {String(slides.length).padStart(2, "0")}</span>
            </div>
            <h3 className="vs3-title">{a.title || "Salify"}</h3>
            <div className="vs3-subrow">
              {sub && <span className="vs3-sub">{a.location ? <><MapPin size={14} /> {sub}</> : sub}</span>}
              {a.price && <span className="vs3-price">{a.price}</span>}
            </div>
          </div>
        </div>

        {slides.length > 1 && (
          <div className="vs3-dock">
            <button type="button" className="vs3-ctrl" aria-label="Önceki" onClick={() => go(-1)}><ArrowLeft size={18} /></button>
            <div className="vs3-progress" role="tablist" aria-label="Görseller">
              {slides.map((s, i) => (
                <button key={(s.id || s.image) + "d" + i} type="button" className={`vs3-seg ${i === idx ? "on" : i < idx ? "done" : ""}`} aria-label={`Görsel ${i + 1}`} aria-selected={i === idx} onClick={() => { setDir(i > idx ? 1 : -1); setIdx(i); }}>
                  <span className="vs3-seg-fill" style={i === idx && !paused ? { animationDuration: "5.2s" } : undefined} />
                </button>
              ))}
            </div>
            <button type="button" className="vs3-ctrl play" aria-label={paused ? "Oynat" : "Duraklat"} onClick={() => setPaused((p) => !p)}>
              <svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r={r} /><circle cx="18" cy="18" r={r} className={`vs3-ring ${paused ? "p" : ""}`} style={{ strokeDasharray: c, "--cc": c }} /></svg>
              {paused ? <Play size={14} /> : <Pause size={14} />}
            </button>
            <button type="button" className="vs3-ctrl" aria-label="Sonraki" onClick={() => go(1)}><ArrowRight size={18} /></button>
          </div>
        )}
      </div>
    </div>
  );
}
