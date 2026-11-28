import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    X,
    PanelLeft,
    Moon,
    Sun,
    Contrast,
    Monitor,
    ZoomIn,
    ZoomOut,
    Bot,
    FileText,
    Building2,
    MessageSquare,
    Users,
    Mail,
    Image as ImageIcon,
    StickyNote
} from 'lucide-react';

const QUICK_LINKS = [
    { label: 'Sayfalar', icon: <FileText size={15} />, path: '/admin/pages', color: '#4f46e5', desc: 'İçerik yönetimi' },
    { label: 'Şubeler', icon: <Building2 size={15} />, path: '/admin/kurum/subeler', color: '#10b981', desc: 'Şube işlemleri' },
    { label: 'Mesajlar', icon: <MessageSquare size={15} />, path: '/admin/forms', color: '#f59e0b', desc: 'Gelen kutusu' },
    { label: 'Kullanıcılar', icon: <Users size={15} />, path: '/admin/roles', color: '#ef4444', desc: 'Rol ve yetkiler' },
    { label: 'Mail İmzası', icon: <Mail size={15} />, path: '/admin/mail-imza', color: '#8b5cf6', desc: 'İmza oluştur' },
    { label: 'Medya', icon: <ImageIcon size={15} />, path: '/admin/media', color: '#06b6d4', desc: 'Görsel yönetimi' }
];

const SIDEBAR_MODES = [
    { value: 'full', label: 'Geniş', desc: 'Tam genişlik' },
    { value: 'compact', label: 'Simge', desc: 'Simge modu' },
    { value: 'hidden', label: 'Gizle', desc: 'Tamamen gizle' }
];

const RightPanel = ({ open, onClose, sidebarMode, sidebarFixed, onSidebarMode, onSidebarFixed, theme, onToggleTheme, onOpenChat }) => {
    const navigate = useNavigate();
    const [notes, setNotes] = useState(() => localStorage.getItem('rpNotes') || '');
    useEffect(() => {
        const id = setTimeout(() => localStorage.setItem('rpNotes', notes), 400);
        return () => clearTimeout(id);
    }, [notes]);

    const [hc, setHc] = useState(() => document.documentElement.classList.contains('hc'));

    useEffect(() => {
        document.documentElement.classList.toggle('hc', hc);
        localStorage.setItem('rpHC', hc ? '1' : '0');
        return () => document.documentElement.classList.remove('hc');
    }, [hc]);

    const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement));
    useEffect(() => {
        const handler = () => setIsFullscreen(Boolean(document.fullscreenElement));
        document.addEventListener('fullscreenchange', handler);
        return () => document.removeEventListener('fullscreenchange', handler);
    }, []);

    const [zoom, setZoom] = useState(() => Number(localStorage.getItem('rpZoom') || 100));
    useEffect(() => {
        localStorage.setItem('rpZoom', String(zoom));
        document.body.style.zoom = String(zoom / 100);
        return () => { document.body.style.zoom = ''; };
    }, [zoom]);

    if (!open) return null;

    const toggleFullscreen = () => {
        if (document.fullscreenElement) {
            document.exitFullscreen();
        } else {
            document.documentElement.requestFullscreen?.();
        }
    };

    const changeZoom = (delta) => setZoom((prev) => Math.min(150, Math.max(80, prev + delta)));

    return (
        <aside className="right-panel">
            <div className="rp-header">
                <div>
                    <h3 className="rp-title">Araç Çubuğu</h3>
                    <span className="rp-sub">Paneli özelleştir</span>
                </div>
                <button type="button" className="icon-btn rp-close" title="Panel'i kapat" aria-label="Paneli kapat" onClick={onClose}>
                    <X size={16} />
                </button>
            </div>

            <div className="rp-body">
                <div className="rp-section">
                    <div className="rp-section-head"><Moon size={14} /> Görünüm</div>
                    <div className="rp-feature">
                        <span className="rp-feature-icon" style={{ background: 'rgba(124,58,237,0.12)', color: '#8b5cf6' }}>
                            {theme === 'dark' ? <Moon size={15} /> : <Sun size={15} />}
                        </span>
                        <span className="rp-feature-body">
                            <span className="rp-feature-title">Koyu Mod</span>
                            <span className="rp-feature-desc">Arayüzü karanlık temaya geçir</span>
                        </span>
                        <button
                            type="button"
                            className={`rp-toggle${theme === 'dark' ? ' on' : ''}`}
                            aria-pressed={theme === 'dark'}
                            aria-label="Koyu modu değiştir"
                            onClick={onToggleTheme}
                        />
                    </div>

                    <div className="rp-feature">
                        <span className="rp-feature-icon" style={{ background: 'rgba(245,158,11,0.12)', color: '#f59e0b' }}>
                            <Contrast size={15} />
                        </span>
                        <span className="rp-feature-body">
                            <span className="rp-feature-title">Yüksek Kontrast</span>
                            <span className="rp-feature-desc">Renk kontrastını güçlendir</span>
                        </span>
                        <button
                            type="button"
                            className={`rp-toggle${hc ? ' on' : ''}`}
                            aria-pressed={hc}
                            aria-label="Yüksek kontrastı değiştir"
                            onClick={() => setHc((prev) => !prev)}
                        />
                    </div>

                    <div className="rp-feature">
                        <span className="rp-feature-icon" style={{ background: 'rgba(16,185,129,0.12)', color: '#10b981' }}>
                            <Monitor size={15} />
                        </span>
                        <span className="rp-feature-body">
                            <span className="rp-feature-title">Tam Ekran</span>
                            <span className="rp-feature-desc">{isFullscreen ? 'Pencereden çık' : 'Tam ekrana geç'}</span>
                        </span>
                        <button
                            type="button"
                            className={`rp-toggle${isFullscreen ? ' on' : ''}`}
                            aria-pressed={isFullscreen}
                            aria-label="Tam ekranı değiştir"
                            onClick={toggleFullscreen}
                        />
                    </div>
                </div>

                <div className="rp-section">
                    <div className="rp-section-head"><ZoomIn size={14} /> Ekran</div>
                    <div className="rp-feature">
                        <span className="rp-feature-icon" style={{ background: 'rgba(6,182,212,0.12)', color: '#06b6d4' }}>
                            <ZoomIn size={15} />
                        </span>
                        <span className="rp-feature-body">
                            <span className="rp-feature-title">Sayfa Yakınlaştırma</span>
                            <span className="rp-feature-desc">%{zoom} ölçek</span>
                        </span>
                        <div className="rp-zoom-group">
                            <button type="button" className="rp-zoom-btn" aria-label="Küçült" onClick={() => changeZoom(-10)}>−</button>
                            <button type="button" className="rp-zoom-btn" aria-label="Sıfırla" onClick={() => setZoom(100)}>%</button>
                            <button type="button" className="rp-zoom-btn" aria-label="Büyüt" onClick={() => changeZoom(10)}>+</button>
                        </div>
                    </div>
                </div>

                <div className="rp-section">
                    <div className="rp-section-head"><PanelLeft size={14} /> Sol Bar</div>
                    <div className="rp-seg">
                        {SIDEBAR_MODES.map((mode) => (
                            <button
                                key={mode.value}
                                type="button"
                                className={`rp-seg-btn${sidebarMode === mode.value ? ' active' : ''}`}
                                title={mode.desc}
                                onClick={() => onSidebarMode(mode.value)}
                            >
                                {mode.label}
                            </button>
                        ))}
                    </div>
                    <button
                        type="button"
                        className={`rp-action${sidebarFixed ? ' active' : ''}`}
                        onClick={() => onSidebarFixed(!sidebarFixed)}
                    >
                        <span className="rp-action-icon">{sidebarFixed ? '📌' : '📍'}</span>
                        <span className="rp-action-body">
                            <span className="rp-action-title">Barı Sabitle</span>
                            <span className="rp-action-desc">{sidebarFixed ? 'Sabit — kaydırma bağımsız' : 'Akışta — içerikle birlikte'}</span>
                        </span>
                        <span className={`rp-toggle${sidebarFixed ? ' on' : ''}`} />
                    </button>
                </div>

                <div className="rp-section">
                    <div className="rp-section-head"><Bot size={14} /> Asistan</div>
                    <button type="button" className="rp-action" onClick={onOpenChat}>
                        <span className="rp-action-icon" style={{ background: 'rgba(79,70,229,0.12)', color: '#4f46e5' }}><Bot size={16} /></span>
                        <span className="rp-action-body">
                            <span className="rp-action-title">Öztürk AI Sohbeti</span>
                            <span className="rp-action-desc">Asistanı hemen aç</span>
                        </span>
                        <span className="rp-action-chev">›</span>
                    </button>
                </div>

                <div className="rp-section">
                    <div className="rp-section-head"><FileText size={14} /> Kısayollar</div>
                    <div className="rp-links">
                        {QUICK_LINKS.map((item) => (
                            <button key={item.path} type="button" className="rp-link" onClick={() => navigate(item.path)}>
                                <span className="rp-link-icon" style={{ background: `${item.color}18`, color: item.color }}>{item.icon}</span>
                                <span className="rp-link-text">
                                    {item.label}
                                    <small>{item.desc}</small>
                                </span>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="rp-section">
                    <div className="rp-section-head"><StickyNote size={14} /> Hızlı Not</div>
                    <textarea
                        className="rp-notes"
                        placeholder="Buraya not yaz..."
                        value={notes}
                        onChange={(event) => setNotes(event.target.value)}
                        rows={4}
                    />
                    <span className="rp-notes-hint">Otomatik kaydedilir.</span>
                </div>
            </div>
        </aside>
    );
};

export default RightPanel;