import { useEffect, useRef } from "react";
import { ChevronRight } from "lucide-react";

export default function ScrollArrowsBg() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const y = window.scrollY || 0;
        const h = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        el.style.setProperty("--sy", `${y}`);
        el.style.setProperty("--sp", (y / h).toFixed(4));
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
  }, []);

  const Row = ({ n, cls, size = 22, gap = 72 }) => (
    <div className={`sab-row ${cls}`} aria-hidden="true">
      {Array.from({ length: n }).map((_, i) => (
        <span key={i} className="sab-a" style={{ "--i": i, "--gap": `${gap}px` }}><ChevronRight size={size} strokeWidth={2.2} /></span>
      ))}
    </div>
  );

  return (
    <div ref={ref} className="scroll-arrows-bg" aria-hidden="true">
      <div className="sab-layer sab-l1"><Row n={22} cls="r1" size={18} gap={64} /><Row n={22} cls="r2" size={18} gap={64} /><Row n={22} cls="r3" size={18} gap={64} /></div>
      <div className="sab-layer sab-l2"><Row n={18} cls="r4" size={26} gap={84} /><Row n={18} cls="r5" size={26} gap={84} /></div>
      <div className="sab-layer sab-l3"><Row n={14} cls="r6" size={34} gap={110} /></div>
      <div className="sab-vignette" />
    </div>
  );
}
