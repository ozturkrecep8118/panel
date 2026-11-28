import { CheckCircle2, ShieldCheck, Zap } from 'lucide-react';
import LogoMark from './LogoMark';

function HeroMockup() {
  return (
    <div className="hero-visual" data-reveal style={{ '--delay': '160ms' }}>
      <div className="mockup-glow" />
      <div className="mockup-window">
        <div className="mockup-topbar">
          <div className="mockup-dots">
            <span /><span /><span />
          </div>
          <div className="mockup-address">app.salifypms.com</div>
        </div>
        <div className="mockup-body">
          <aside className="mockup-side">
            <div className="mockup-brand"><LogoMark size={22} /><span>Salify</span></div>
            {['Dashboard', 'Mülkler', 'Kiracılar', 'Tahsilat', 'Bakım', 'Raporlar'].map((item, index) => (
              <div className={`mockup-nav${index === 0 ? ' active' : ''}`} key={item}>
                <span className="mockup-nav-dot" />
                {item}
              </div>
            ))}
            <div className="mockup-side-card">
              <ShieldCheck size={16} />
              <div>
                <strong>%98,4</strong>
                <span>Tahsilat başarısı</span>
              </div>
            </div>
          </aside>
          <div className="mockup-main">
            <div className="mockup-head">
              <div>
                <span className="mockup-kicker">Genel bakış</span>
                <strong>Portföy performansı</strong>
              </div>
              <span className="mockup-pill">Bu ay</span>
            </div>
            <div className="mockup-stats">
              <div className="mockup-stat">
                <span>Aktif mülk</span>
                <strong>1.284</strong>
                <em className="up">+12,4%</em>
              </div>
              <div className="mockup-stat">
                <span>Kira geliri</span>
                <strong>₺4,2M</strong>
                <em className="up">+8,1%</em>
              </div>
              <div className="mockup-stat">
                <span>Doluluk</span>
                <strong>%96</strong>
                <em className="up">+3,2%</em>
              </div>
            </div>
            <div className="mockup-chart">
              <div className="mockup-chart-head">
                <span>Aylık tahsilat</span>
                <span className="muted">Son 7 ay</span>
              </div>
              <div className="mockup-bars">
                {[42, 58, 49, 72, 64, 88, 76].map((height, index) => (
                  <div className="mockup-bar" key={index} style={{ '--h': `${height}%`, '--i': index }} />
                ))}
              </div>
            </div>
            <div className="mockup-rows">
              <div className="mockup-row">
                <span className="mockup-avatar" />
                <div><strong>Deniz Manzaralı Rezidans</strong><span>Beşiktaş · 3+1</span></div>
                <em className="ok">Ödendi</em>
              </div>
              <div className="mockup-row">
                <span className="mockup-avatar alt" />
                <div><strong>Bahçeli Modern Villa</strong><span>Çeşme · 4+1</span></div>
                <em className="wait">Bekliyor</em>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="float-card float-card-a">
        <span className="float-icon"><CheckCircle2 size={16} /></span>
        <div><strong>Kira tahsil edildi</strong><span>₺28.000 · az önce</span></div>
      </div>
      <div className="float-card float-card-b">
        <span className="float-icon cyan"><Zap size={16} /></span>
        <div><strong>Otomatik hatırlatma</strong><span>3 sözleşme yenilenecek</span></div>
      </div>
    </div>
  );
}

export default HeroMockup;
