import { Link, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, FileText } from 'lucide-react';
import PageHero from '../components/PageHero';
import { getPageBySlug, assetUrl } from '../api';
import { useSiteData } from '../context/SiteDataContext';
import useReveal from '../hooks/useReveal';

export default function DynamicPage() {
  const params = useParams();
  const { data } = useSiteData();
  const slug = params.slug || (typeof window !== 'undefined' ? window.location.pathname.replace(/^\/+/, '').split('/')[0] : '') || '';
  const [page, setPage] = useState(null);
  const [state, setState] = useState('loading');
  useReveal([page, data, slug]);
  useEffect(() => {
    let active = true;
    if (!slug || slug === '*') { setState('error'); return undefined; }
    setState('loading');
    const local = (data?.pages || []).find((p) => p.slug === slug);
    if (local) { setPage(local); setState('ready'); }
    getPageBySlug(slug).then((res) => { if (active && res?.data) { setPage(res.data); setState('ready'); } }).catch(() => { if (active && !local) setState('error'); });
    return () => { active = false; };
  }, [slug, data?.pages]);
  if (state === 'loading' && !page) return <div className="page"><div className="container" style={{ padding: '140px 0', textAlign: 'center', color: 'var(--muted)' }}>Yükleniyor…</div></div>;
  if (state === 'error' || !page) return <div className="page"><PageHero eyebrow="Sayfa" icon={FileText} title="Sayfa bulunamadı" subtitle="Aradığınız sayfa yayında değil veya taşınmış olabilir."><Link className="btn btn-primary btn-lg" to="/">Ana sayfaya dön <ArrowRight size={18} /></Link></PageHero></div>;
  return (
    <div className="page">
      <PageHero eyebrow="Sayfa" icon={FileText} title={page.title || 'Sayfa'} subtitle={page.summary || ''}>
        <Link className="btn btn-primary btn-lg" to="/iletisim">İletişime geç <ArrowRight size={18} /></Link>
        <Link className="btn btn-outline btn-lg" to="/"><ArrowLeft size={18} /> Ana sayfa</Link>
      </PageHero>
      {page.cover_image && <section className="section" style={{ paddingTop: 24 }}><div className="container" data-reveal><div className="page-cover-card"><img src={assetUrl(page.cover_image)} alt={page.title || ''} loading="lazy" /></div></div></section>}
      <section className="section"><div className="container"><article className="dynamic-content card" data-reveal>{page.content ? <div className="rich-html" dangerouslySetInnerHTML={{ __html: page.content }} /> : <p style={{ color: 'var(--muted)' }}>{page.summary || 'İçerik henüz eklenmemiş.'}</p>}</article></div></section>
    </div>
  );
}
