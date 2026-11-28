import { useEffect, useRef, useState } from 'react';

function Counter({ value, suffix = '', decimals = 0 }) {
  const numeric = Number.isFinite(Number(value)) && value !== '' && value !== null && value !== undefined;
  const target = Number(value);
  const nodeRef = useRef(null);
  const [display, setDisplay] = useState(numeric ? 0 : value);

  useEffect(() => {
    if (!numeric) {
      setDisplay(value);
      return undefined;
    }
    const node = nodeRef.current;
    if (!node) return undefined;

    let frame = 0;
    let started = false;

    const start = () => {
      if (started) return;
      started = true;
      const duration = 1700;
      const began = performance.now();
      const tick = (now) => {
        const progress = Math.min((now - began) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplay(target * eased);
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };

    if (!('IntersectionObserver' in window)) {
      start();
      return () => cancelAnimationFrame(frame);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          start();
          observer.disconnect();
        }
      },
      { threshold: 0.35 }
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [numeric, target, value]);

  const formatted = numeric
    ? new Intl.NumberFormat('tr-TR', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      }).format(display)
    : display;

  return (
    <span ref={nodeRef}>
      {formatted}
      {suffix}
    </span>
  );
}

export default Counter;
