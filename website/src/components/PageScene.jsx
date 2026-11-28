const THEMES = {
  home: { a: 'rgba(99,102,241,.10)', b: 'rgba(6,182,212,.08)' },
  features: { a: 'rgba(124,58,237,.10)', b: 'rgba(236,72,153,.06)' },
  how: { a: 'rgba(6,182,212,.10)', b: 'rgba(16,185,129,.07)' },
  portfolio: { a: 'rgba(245,158,11,.10)', b: 'rgba(239,68,68,.05)' },
  pricing: { a: 'rgba(16,185,129,.10)', b: 'rgba(6,182,212,.07)' },
  blog: { a: 'rgba(59,130,246,.10)', b: 'rgba(244,114,182,.06)' },
  faq: { a: 'rgba(139,92,246,.10)', b: 'rgba(6,182,212,.06)' },
  contact: { a: 'rgba(99,102,241,.10)', b: 'rgba(245,158,11,.06)' },
  page: { a: 'rgba(99,102,241,.08)', b: 'rgba(6,182,212,.06)' }
};

function PageScene({ variant = 'page', className = '', children }) {
  const t = THEMES[variant] || THEMES.page;
  return (
    <div className={`page-scene scene-${variant} ${className}`.trim()} style={{ '--sa': t.a, '--sb': t.b }}>
      <div className="scene-bg" aria-hidden="true"><span className="scene-soft" /></div>
      <div className="scene-content">{children}</div>
    </div>
  );
}

export default PageScene;
