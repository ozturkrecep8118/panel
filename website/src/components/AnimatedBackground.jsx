import { useEffect, useMemo, useRef } from 'react';

function AnimatedBackground() {
  const stageRef = useRef(null);

  const particles = useMemo(
    () =>
      Array.from({ length: 34 }, (_, index) => ({
        id: index,
        left: `${Math.round(Math.random() * 100)}%`,
        top: `${Math.round(Math.random() * 100)}%`,
        size: `${3 + Math.random() * 7}px`,
        delay: `${(Math.random() * 14).toFixed(2)}s`,
        duration: `${(10 + Math.random() * 14).toFixed(2)}s`,
        drift: `${(Math.random() * 120 - 60).toFixed(0)}px`,
        hue: index % 3 === 0 ? 'var(--secondary)' : index % 3 === 1 ? 'var(--primary)' : '#f59e0b'
      })),
    []
  );

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let frame = 0;
    const handleMove = (event) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        stage.style.setProperty('--mx', `${event.clientX}px`);
        stage.style.setProperty('--my', `${event.clientY}px`);
      });
    };
    window.addEventListener('pointermove', handleMove);
    return () => { window.removeEventListener('pointermove', handleMove); if (frame) cancelAnimationFrame(frame); };
  }, []);

  return (
    <div className="bg-stage light" ref={stageRef} aria-hidden="true">
      <div className="bg-aurora bg-aurora-1" />
      <div className="bg-aurora bg-aurora-2" />
      <div className="bg-aurora bg-aurora-3" />
      <div className="bg-aurora bg-aurora-4" />
      <div className="bg-mesh" />
      <div className="bg-grid" />
      <div className="bg-spotlight" />
      <div className="bg-orbs-float">
        <span className="orb-f a" /><span className="orb-f b" /><span className="orb-f c" />
      </div>
      <div className="bg-particles">
        {particles.map((p) => (
          <span key={p.id} style={{ left: p.left, top: p.top, width: p.size, height: p.size, animationDelay: p.delay, animationDuration: p.duration, '--drift': p.drift, background: p.hue }} />
        ))}
      </div>
    </div>
  );
}

export default AnimatedBackground;
