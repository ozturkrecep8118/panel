import { Link } from "react-router-dom";
import { ArrowUpRight, BarChart3, Building2, CreditCard, Home, Layers, MapPin, Settings2, ShieldCheck, Users, Zap } from "lucide-react";

const F_ICONS = [Building2, Users, CreditCard, BarChart3, ShieldCheck, Settings2, Zap, Home, MapPin, Layers];

export default function FeatureModern({ items = [], to = "/ozellikler", limit }) {
  const list = (items || []).slice(0, limit || items.length || 6);
  if (!list.length) return null;
  return (
    <div className="fx6" role="list">
      {list.map((item, i) => {
        const Icon = F_ICONS[i % F_ICONS.length];
        return (
          <Link role="listitem" to={to} className={`fx6-row ${i === 0 ? "fx6-lead" : ""}`} key={item.title + i} data-reveal style={{ "--delay": `${i * 45}ms` }}>
            <div className="fx6-l">
              <span className="fx6-n">{String(i + 1).padStart(2, "0")}</span>
              <span className="fx6-ic"><Icon size={20} strokeWidth={1.7} /></span>
            </div>
            <div className="fx6-c">
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </div>
            <span className="fx6-go" aria-hidden="true"><span>İncele</span><ArrowUpRight size={17} /></span>
          </Link>
        );
      })}
    </div>
  );
}
