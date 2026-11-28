import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Clock, FileText, User } from 'lucide-react';
import PageHero from '../components/PageHero';
import { useSiteData, formatDate } from '../context/SiteDataContext';
import { assetUrl } from '../api';
import useReveal from '../hooks/useReveal';

export default function BlogPage() {
  const { data } = useSiteData();
  const blog = data.landing?.blog || {};
  useReveal(data);
  return (
    <div className="page page-blog">
      <PageHero eyebrow="Blog" icon={FileText} title={blog.title || 'Blog'} subtitle={blog.subtitle}>
        <Link className="btn btn-primary btn-lg" to="/iletisim">E-bültene Abone Ol <ArrowRight size={18} /></Link>
      </PageHero>
      <section className="section">
        <div className="container">
          <div className="blog-grid blog-grid-lg">
            {(data.blogs || []).map((post, i) => (
              <article className="blog-card" key={post.id || i} data-reveal style={{ '--delay': `${(i % 6) * 60}ms` }}>
                <div className="blog-media"><img src={assetUrl(post.image)} alt={post.title} loading="lazy" /></div>
                <div className="blog-body">
                  <div className="blog-meta"><span><Calendar size={14} /> {formatDate(post.published_at)}</span><span><Clock size={14} /> {post.reading_time} dk</span></div>
                  <h3>{post.title}</h3><p>{post.excerpt}</p>
                  <div className="blog-foot"><span className="blog-author"><User size={14} /> {post.author}</span></div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
