import { useEffect, useRef, useState } from "react";
import { Activity, BarChart3, Sparkles, TrendingUp } from "lucide-react";

const ICONS = [TrendingUp, BarChart3, Activity, Sparkles];
const ACCENTS = [
  { c: "#818cf8", g: "rgba(99,102,241,.22)", b: "rgba(99,102,241,.38)" },
  { c: "#22d3ee", g: "rgba(34,211,238,.18)", b: "rgba(34,211,238,.34)" },
  { c: "#f59e0b", g: "rgba(245,158,11,.16)", b: "rgba(245,158,11,.32)" },
  { c: "#34d399", g: "rgba(52,211,153,.16)", b: "rgba(52,211,153,.32)" },
];

const formatVal = (v, suffix, decimals) => {
  if (typeof v === "string" && /[^\d.,-]/.test(v)) return `${v}${suffix || ""}`;
  const n = Number(v);
  if (!Number.isFinite(n)) return `${v ?? ""}${suffix || ""}`;
  return `${n.toLocaleString("tr-TR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix || ""}`;
};

function useCount(value, decimals, run) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!run) return;
    const target = Number(value);
    if (!Number.isFinite(target) || (typeof value === "string" && /[^\d.,-]/.test(value))) { setN(value); return; }
    let raf; const start = performance.now(); const dur = 1300;
    const tick = (t) => { const p = Math.min((t - start) / dur, 1); setN(Number((target * (1 - Math.pow(1 - p, 3))).toFixed(decimals))); if (p < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, decimals, run]);
  return n;
}

function pctFor(item, i) {
  const n = Number(item.value);
  if (!Number.isFinite(n) || (typeof item.value === "string" && /[^\d.,-]/.test(item.value))) return 60 + i * 8;
  return Math.min(96, Math.max(28, (Math.abs(n) % 100) || 58 + i * 9));
}

function Sparkline({ pct, color, run }) {
  const pts = [12, 38 - pct * 0.18, 28 - pct * 0.1, 20 - pct * 0.14, 14 - pct * 0.08, 8].map((y, i) => `${i * 18},${Math.max(4, y)}`).join(" ");
  return (
    <svg className="stat-spark" viewBox="0 0 90 42" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id={`sg-${color.replace("#", "")}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".35" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ strokeDasharray: 220, strokeDashoffset: run ? 0 : 220, transition: "stroke-dashoffset 1.2s cubic-bezier(.22,1,.36,1)" }} />
      <polygon points={`0,42 ${pts} 90,42`} fill={`url(#sg-${color.replace("#", "")})`} style={{ opacity: run ? 1 : 0, transition: "opacity .8s ease .25s" }} />
    </svg>
  );
}

export function ModernStats({ items = [] }) {
  const ref = useRef(null);
  const [run, setRun] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setRun(true); io.disconnect(); } }, { threshold: 0.25 });
    io.observe(el); return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className="stats-modern" aria-label="Rakamlarla Salify">
      {items.map((item, i) => {
        const a = ACCENTS[i % ACCENTS.length];
        const Icon = ICONS[i % ICONS.length];
        const decimals = Number(item.decimals) || 0;
        const pct = pctFor(item, i);
        return (
          <article className="stat-modern-card" key={item.label + i} data-reveal style={{ "--delay": `${i * 80}ms`, "--accent": a.c, "--accent-glow": a.g, "--accent-border": a.b }}>
            <div className="stat-modern-glow" aria-hidden="true" />
            <div className="stat-modern-top">
              <span className="stat-modern-icon"><Icon size={18} /></span>
              <span className="stat-modern-chip">+{pct}%</span>
            </div>
            <div className="stat-modern-value"><CounterLite value={item.value} suffix={item.suffix} decimals={decimals} run={run} /></div>
            <div className="stat-modern-label">{item.label}</div>
            <div className="stat-modern-meter" aria-hidden="true"><i style={{ width: run ? `${pct}%` : "0%", transitionDelay: `${i * 90}ms` }} /></div>
            <Sparkline pct={pct} color={a.c} run={run} />
          </article>
        );
      })}
    </div>
  );
}

export function StatRing({ item, index = 0 }) {
  const ref = useRef(null);
  const [run, setRun] = useState(false);
  const decimals = Number(item.decimals) || 0;
  const n = useCount(item.value, decimals, run);
  const numeric = Number(item.value);
  const pct = Number.isFinite(numeric) ? Math.min(100, Math.max(18, (numeric % 100) || 72 + index * 8)) : 70;
  const r = 34; const c = 2 * Math.PI * r; const dash = (pct / 100) * c;
  useEffect(() => { const el = ref.current; if (!el) return; const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setRun(true); io.disconnect(); } }, { threshold: 0.4 }); io.observe(el); return () => io.disconnect(); }, []);
  const color = ACCENTS[index % ACCENTS.length].c;
  return (
    <div ref={ref} className="stat-ring-card" data-reveal style={{ "--delay": `${index * 70}ms` }}>
      <svg viewBox="0 0 84 84" className="stat-ring-svg" aria-hidden="true"><circle cx="42" cy="42" r={r} className="ring-bg" /><circle cx="42" cy="42" r={r} className="ring-fg" style={{ stroke: color, strokeDasharray: `${run ? dash : 0} ${c}` }} /></svg>
      <div className="stat-ring-body"><strong>{formatVal(n, item.suffix, decimals)}</strong><span>{item.label}</span></div>
    </div>
  );
}

export function StatBars({ items = [] }) { return <ModernStats items={items} />; }

function CounterLite({ value, suffix, decimals, run }) {
  const n = useCount(value, decimals, run);
  return <>{formatVal(n, suffix, decimals)}</>;
}

export default function StatVisual({ items = [], variant = "modern" }) {
  if (!items?.length) return null;
  if (variant === "rings") return <div className="stat-rings-grid">{items.map((item, i) => <StatRing key={item.label + i} item={item} index={i} />)}</div>;
  return <ModernStats items={items} />;
}
