import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
    LayoutDashboard,
    FileText,
    Building2,
    MessageSquare,
    Users,
    Mail,
    Settings,
    PenTool,
    Activity,
    Lightbulb,
    HardDrive,
    AlertTriangle,
    Layers,
    FileText as FileTextIcon,
    Inbox,
    Image as ImageIcon,
    Bell,
    TrendingUp,
    UserCheck,
    Database,
    Globe,
    Banknote,
    FolderTree,
    Clock,
    ArrowRight
} from 'lucide-react';
import api from '../services/api';
import EmptyState from '../components/EmptyState';

const DashboardPage = () => {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const [summary, setSummary] = useState({});
    const [activities, setActivities] = useState([]);
    const [usersByRole, setUsersByRole] = useState([]);
    const [messagesByWeek, setMessagesByWeek] = useState([]);
    const [messagesByMonth, setMessagesByMonth] = useState([]);
    const [activitiesByModule, setActivitiesByModule] = useState([]);
    const [messagesByType, setMessagesByType] = useState([]);
    const [recentMessages, setRecentMessages] = useState([]);
    const [pageStats, setPageStats] = useState(null);
    const [settings, setSettings] = useState({
        site_title: 'Admin Panel',
        site_description: 'Kurumsal Yönetim Sistemi',
        site_slogan: 'Modern ve güvenli operasyon yönetimi'
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem('authToken');

        Promise.all([
            api.get('/admin/dashboard', {
                headers: { Authorization: `Bearer ${token}` }
            }),
            api.get('/admin/settings', {
                headers: { Authorization: `Bearer ${token}` }
            })
        ])
            .then(([dashboardResponse, settingsResponse]) => {
                const dashboardData = dashboardResponse.data.data || {};
                const siteSettings = settingsResponse.data.data?.siteSettings || [];
                const map = {};

                siteSettings.forEach((item) => {
                    map[item.key_name] = item.key_value;
                });

                const sum = dashboardData.summary || {};
                setSummary(sum);
                setActivities(dashboardData.recentActivities || []);
                setUsersByRole(dashboardData.usersByRole || []);
                setMessagesByWeek(dashboardData.messagesByWeek || []);
                setMessagesByMonth(dashboardData.messagesByMonth || []);
                setActivitiesByModule(dashboardData.activitiesByModule || []);
                setMessagesByType(dashboardData.messagesByType || []);
                setRecentMessages(dashboardData.recentMessages || []);
                setSettings({
                    site_title: map.site_title || 'Admin Panel',
                    site_description: map.site_description || 'Kurumsal Yönetim Sistemi',
                    site_slogan: map.site_slogan || 'Modern ve güvenli operasyon yönetimi'
                });
            })
            .catch((error) => {
                console.error('Dashboard fetch failed:', error);
            })
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        const token = localStorage.getItem('authToken');
        api.get('/admin/pages/stats', {
            headers: { Authorization: `Bearer ${token}` }
        })
            .then((response) => {
                setPageStats(response.data.data || {});
            })
            .catch(() => { /* yoksay */ });
    }, []);

    const today = new Date();
    const dateLabel = new Intl.DateTimeFormat(i18n.language || 'tr-TR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        weekday: 'long'
    }).format(today);

    const quickLinks = [
        { label: 'Sayfalar', icon: <FileText size={16} />, path: '/admin/pages', color: '#4f46e5', desc: 'İçerik yönetimi' },
        { label: 'Şubeler', icon: <Building2 size={16} />, path: '/admin/kurum/subeler', color: '#10b981', desc: 'Şube işlemleri' },
        { label: 'Mesajlar', icon: <MessageSquare size={16} />, path: '/admin/forms', color: '#f59e0b', desc: 'Gelen kutusu' },
        { label: 'Kullanıcılar', icon: <Users size={16} />, path: '/admin/roles', color: '#ef4444', desc: 'Rol ve yetkiler' },
        { label: 'Mail İmzası', icon: <PenTool size={16} />, path: '/admin/mail-imza', color: '#8b5cf6', desc: 'İmza oluştur' },
        { label: 'Sistem Ayarları', icon: <Settings size={16} />, path: '/admin/sistem-ayarlari', color: '#64748b', desc: 'Sunucu yapılandırması' }
    ];

    const tips = [
        'Mail imzası oluşturarak profesyonel e-postalar gönderin.',
        'İşlem kayıtlarından tüm değişiklikleri takip edebilirsiniz.',
        'Sistem ayarlarından SMTP yapılandırmanızı kontrol edin.',
        'Dil ve Modül Sihirbazı ile yeni diller ekleyebilirsiniz.',
        'Medya kütüphanesinden görselleri tek merkezden yönetin.',
        'Bülten abonelerinizi e-posta listeleriyle yönetin.'
    ];
    const currentTip = tips[today.getDate() % tips.length];

    const socialLinks = [
        { label: 'Instagram', icon: '◎', color: '#E1306C' },
        { label: 'Facebook', icon: 'f', color: '#1877F2' },
        { label: 'Twitter', icon: 'X', color: '#1DA1F2' },
        { label: 'LinkedIn', icon: 'in', color: '#0A66C2' },
        { label: 'Youtube', icon: '▶', color: '#FF0000' }
    ];

    const totalWeekMessages = messagesByWeek.reduce((a, b) => a + (b.count || 0), 0);
    const maxWeek = Math.max(1, ...messagesByWeek.map((m) => m.count || 0));
    const sortedWeek = [...messagesByWeek].sort((a, b) => a.day_index - b.day_index);

    const totalMonthMessages = messagesByMonth.reduce((a, b) => a + (b.count || 0), 0);
    const maxMonth = Math.max(1, ...messagesByMonth.map((m) => m.count || 0));

    const totalModuleActivity = activitiesByModule.reduce((a, b) => a + (b.count || 0), 0);
    const maxModule = Math.max(1, ...activitiesByModule.map((m) => m.count || 0));

    const maxRole = Math.max(1, ...usersByRole.map((r) => r.count || 0));

    const KPI = [
        { key: 'pages', label: 'Sayfalar', value: summary.pages_count || 0, icon: <FileText size={18} />, color: '#4f46e5', bg: 'rgba(79,70,229,0.10)', path: '/admin/pages' },
        { key: 'branches', label: 'Şubeler', value: summary.branches_count || 0, icon: <Building2 size={18} />, color: '#10b981', bg: 'rgba(16,185,129,0.10)', path: '/admin/kurum/subeler' },
        { key: 'inbox', label: 'Gelen Mesaj', value: summary.inbox_count || 0, icon: <MessageSquare size={18} />, color: '#f59e0b', bg: 'rgba(245,158,11,0.10)', path: '/admin/forms' },
        { key: 'users', label: 'Kullanıcılar', value: summary.users_count || 0, icon: <Users size={18} />, color: '#ef4444', bg: 'rgba(239,68,68,0.10)', path: '/admin/roles' },
        { key: 'subscribers', label: 'Bülten', value: summary.subscribers_count || 0, icon: <Mail size={18} />, color: '#8b5cf6', bg: 'rgba(139,92,246,0.10)', path: '/admin/sistem-ayarlari' },
        { key: 'media', label: 'Medya', value: summary.media_count || 0, icon: <ImageIcon size={18} />, color: '#06b6d4', bg: 'rgba(6,182,212,0.10)', path: '/admin/media' }
    ];

    const moduleColors = {
        pages: '#4f46e5',
        content: '#10b981',
        media: '#06b6d4',
        settings: '#f59e0b',
        messages: '#ef4444',
        users: '#8b5cf6',
        roles: '#ec4899',
        gallery: '#14b8a6'
    };

    function moduleColor(name) {
        const n = (name || '').toLowerCase();
        if (moduleColors[n]) return moduleColors[n];
        let hash = 0;
        for (let i = 0; i < n.length; i++) hash = (hash * 31 + n.charCodeAt(i)) % 360;
        return `hsl(${hash}, 65%, 55%)`;
    }

    if (loading) {
        return (
            <div className="page dashboard-page">
                <div className="dashboard-banner card">
                    <div className="dashboard-date">Bugün {dateLabel}</div>
                    <h2 className="page-title dashboard-title">Gösterge Paneli Yükleniyor...</h2>
                </div>
            </div>
        );
    }

    return (
        <div className="page dashboard-page">
            <div className="dashboard-banner card">
                <div className="banner-top-row">
                    <div>
                        <div className="dashboard-date">Bugün {dateLabel}</div>
                        <h2 className="page-title dashboard-title">Kontrol Panelinize Tekrar Hoş Geldiniz, Admin</h2>
                        <p style={{ margin: '4px 0 0', fontSize: '13px', opacity: 0.7 }}>{settings.site_slogan}</p>
                    </div>
                    <div className="banner-badges">
                        <span className="banner-badge"><span className="dot-green" /> Sistem Çevrimiçi</span>
                        <span className="banner-badge"><Bell size={13} /> {summary.inbox_count || 0} yeni mesaj</span>
                    </div>
                </div>
            </div>

            {(pageStats && pageStats.urlConflicts && pageStats.urlConflicts.length > 0) || (pageStats && pageStats.titleConflicts && pageStats.titleConflicts.length > 0) ? (
                <div className="dashboard-alerts">
                    {pageStats && pageStats.urlConflicts && pageStats.urlConflicts.length > 0 && (
                        <div className="pages-alert">
                            <div className="pages-alert-title"><span className="pages-alert-ico"><AlertTriangle size={15} /></span> {t('pages.pagesModule.urlConflictTitle')}</div>
                            <div className="pages-alert-body">
                                {pageStats.urlConflicts.map((conf) => (
                                    <div className="pages-conflict-row" key={conf.slug}>
                                        <code className="pages-conflict-url">/{conf.slug}</code>
                                        <div className="pages-conflict-pages">
                                            {conf.pages.map((pg) => (
                                                <button key={pg.id} type="button" className="pages-conflict-chip" onClick={() => navigate('/admin/pages')}>
                                                    <FileTextIcon size={12} /> {pg.title}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    {pageStats && pageStats.titleConflicts && pageStats.titleConflicts.length > 0 && (
                        <div className="pages-alert pages-alert-title-dup">
                            <div className="pages-alert-title"><span className="pages-alert-ico"><Layers size={15} /></span> {t('pages.pagesModule.titleConflictTitle')}</div>
                            <div className="pages-alert-body">
                                {pageStats.titleConflicts.map((conf) => (
                                    <div className="pages-conflict-row" key={conf.title}>
                                        <code className="pages-conflict-url">{conf.title}</code>
                                        <div className="pages-conflict-pages">
                                            {conf.pages.map((pg) => (
                                                <button key={pg.id} type="button" className="pages-conflict-chip" onClick={() => navigate('/admin/pages')}>
                                                    <FileTextIcon size={12} /> /{pg.slug}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            ) : null}

            <div className="dashboard-kpi-grid">
                {KPI.map((kpi) => (
                    <button key={kpi.key} type="button" className="dashboard-kpi-card" onClick={() => navigate(kpi.path)} style={{ '--kpi-color': kpi.color }}>
                        <span className="kpi-icon" style={{ background: kpi.bg, color: kpi.color }}>{kpi.icon}</span>
                        <span className="kpi-body">
                            <strong>{kpi.value}</strong>
                            <span>{kpi.label}</span>
                        </span>
                        <ArrowRight className="kpi-arrow" size={15} />
                    </button>
                ))}
            </div>

            {pageStats && pageStats.counts && (
                <div className="pages-stats">
                    <div className="pages-stat-card blue"><span className="lbl">{t('pages.pagesModule.totalPages')}</span><span className="val">{pageStats.counts.total}</span><span className="sub">{pageStats.counts.views} {t('pages.pagesModule.views')}</span></div>
                    <div className="pages-stat-card green"><span className="lbl">{t('pages.pagesModule.published')}</span><span className="val">{pageStats.counts.published}</span><span className="sub">%{pageStats.counts.total ? Math.round((pageStats.counts.published / pageStats.counts.total) * 100) : 0}</span></div>
                    <div className="pages-stat-card orange"><span className="lbl">{t('pages.pagesModule.draftCount')}</span><span className="val">{pageStats.counts.drafts}</span></div>
                    <div className="pages-stat-card purple"><span className="lbl">{t('pages.pagesModule.pendingApproval')}</span><span className="val">{pageStats.counts.pending}</span></div>
                    <div className="pages-stat-card red"><span className="lbl">{t('pages.pagesModule.scheduledCount')}</span><span className="val">{pageStats.counts.scheduled}</span></div>
                </div>
            )}

            {pageStats && ((pageStats.topViewed && pageStats.topViewed.length > 0) || (pageStats.recentActivity && pageStats.recentActivity.length > 0)) && (
                <div className="pages-dash-grid">
                    {pageStats.topViewed && pageStats.topViewed.length > 0 && (
                        <div className="pages-mini-card">
                            <div className="mhead"><Activity size={14} /> {t('pages.pagesModule.topViewed')}</div>
                            {pageStats.topViewed.map((r) => (
                                <div className="pages-toprow" key={r.id} onClick={() => navigate('/admin/pages')} style={{ cursor: 'pointer' }}>
                                    <span className="t1">{r.title}</span>
                                    <span className="t2">{r.view_count}</span>
                                </div>
                            ))}
                        </div>
                    )}
                    {pageStats.recentActivity && pageStats.recentActivity.length > 0 && (
                        <div className="pages-mini-card">
                            <div className="mhead"><Activity size={14} /> {t('pages.pagesModule.recentActivity')}</div>
                            {pageStats.recentActivity.map((a) => {
                                const cls = { publish: 'pub', unpublish: 'unpub', approved: 'appv', reject: 'rej', submit: 'sub' }[a.action] || 'gray';
                                const actLabel = {
                                    publish: t('pages.pagesModule.activityPublished'),
                                    unpublish: t('pages.pagesModule.activityUnpublished'),
                                    approved: t('pages.pagesModule.activityApproved'),
                                    reject: t('pages.pagesModule.activityRejected'),
                                    submit: t('pages.pagesModule.activitySubmitted')
                                }[a.action] || a.action;
                                return (
                                    <div className="pages-activity" key={a.id}>
                                        <span className={`dots ${cls}`} />
                                        <div style={{ flex: 1 }}>
                                            <div className="act-txt"><b>{a.user || '—'}</b> {actLabel} «{a.title || a.page_id}» {a.note && a.note !== actLabel && <em style={{ color: '#94a3b8' }}>({a.note})</em>}</div>
                                            <div className="act-time">{new Date(a.created_at).toLocaleString('tr-TR')}</div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            <div className="dashboard-widget-grid">
                <div className="dashboard-main-col">
                    <div className="dashboard-charts-row">
                        <div className="card chart-card bar-chart-card">
                            <div className="chart-head">
                                <h4><TrendingUp size={15} /> Gelen Mesajlar (Son 7 Gün)</h4>
                                <span className="chart-total">{totalWeekMessages} toplam</span>
                            </div>
                            <div className="bar-chart">
                                {sortedWeek.length === 0 ? (
                                    <EmptyState title={t('common.emptyTitle')} description="Son 7 günde mesaj bulunamadı." />
                                ) : (
                                    sortedWeek.map((m, i) => (
                                        <div className="bar-col" key={i}>
                                            <div className="bar-tooltip" tooltip={`${m.day_label}: ${m.count}`}>
                                                <div className="bar-value">{m.count}</div>
                                                <div className="bar-track">
                                                    <div className="bar-fill" style={{ height: `${(m.count / maxWeek) * 100}%`, background: 'linear-gradient(180deg,#818cf8,#4f46e5)' }} />
                                                </div>
                                            </div>
                                            <span className="bar-label">{m.day_label?.slice(0, 3)}</span>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        <div className="card chart-card line-chart-card">
                            <div className="chart-head">
                                <h4><Database size={15} /> Mesaj Trendi (Son 6 Ay)</h4>
                                <span className="chart-total">{totalMonthMessages} toplam</span>
                            </div>
                            <div className="line-chart">
                                {messagesByMonth.length === 0 ? (
                                    <EmptyState title={t('common.emptyTitle')} description="Aylık veri bulunamadı." />
                                ) : (
                                    <>
                                        <div className="line-y-axis">
                                            {[4, 3, 2, 1, 0].map((i) => (
                                                <span key={i} style={{ bottom: `${(i / 4) * 100}%` }}>{Math.round((maxMonth * i) / 4)}</span>
                                            ))}
                                        </div>
                                        <div className="line-plot-area">
                                            <div className="line-grid-h">
                                                {[0, 1, 2, 3, 4].map((i) => <span key={i} style={{ top: `${(i / 4) * 100}%` }} />)}
                                            </div>
                                            <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="line-svg">
                                                <defs>
                                                    <linearGradient id="lineFill" x1="0" y1="0" x2="0" y2="1">
                                                        <stop offset="0%" stopColor="#818cf8" stopOpacity="0.35" />
                                                        <stop offset="100%" stopColor="#818cf8" stopOpacity="0" />
                                                    </linearGradient>
                                                </defs>
                                                {messagesByMonth.length > 1 && (() => {
                                                    const pts = messagesByMonth.map((m, i) => {
                                                        const x = (i / (messagesByMonth.length - 1)) * 100;
                                                        const y = 40 - (m.count / maxMonth) * 36 - 2;
                                                        return { x, y, m };
                                                    });
                                                    const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
                                                    const area = `${line} L100,40 L0,40 Z`;
                                                    return (
                                                        <>
                                                            <path d={area} fill="url(#lineFill)" />
                                                            <path d={line} fill="none" stroke="#4f46e5" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
                                                            {pts.map((p, i) => (
                                                                <circle key={i} cx={p.x} cy={p.y} r="1" fill="#fff" stroke="#4f46e5" strokeWidth="0.4" vectorEffect="non-scaling-stroke" />
                                                            ))}
                                                        </>
                                                    );
                                                })()}
                                            </svg>
                                            <div className="line-x-axis">
                                                {messagesByMonth.map((m, i) => (
                                                    <span key={i}>{m.month_label}</span>
                                                ))}
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="dashboard-charts-row charts-two">
                        <div className="card chart-card">
                            <div className="chart-head">
                                <h4><Activity size={15} /> Modül Aktivitesi (Son 7 Gün)</h4>
                                <span className="chart-total">{totalModuleActivity} işlem</span>
                            </div>
                            {activitiesByModule.length === 0 ? (
                                <EmptyState title={t('common.emptyTitle')} description="Aktivite bulunamadı." />
                            ) : (
                                <div className="hbar-list">
                                    {activitiesByModule.map((m) => (
                                        <div className="hbar-row" key={m.module}>
                                            <span className="hbar-label">{m.module}</span>
                                            <div className="hbar-track">
                                                <div className="hbar-fill" style={{ width: `${(m.count / maxModule) * 100}%`, background: moduleColor(m.module) }} />
                                            </div>
                                            <span className="hbar-val">{m.count}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="card chart-card">
                            <div className="chart-head">
                                <h4><UserCheck size={15} /> Kullanıcılar (Rol Dağılımı)</h4>
                                <span className="chart-total">{summary.users_count || 0} kullanıcı</span>
                            </div>
                            {usersByRole.length === 0 ? (
                                <EmptyState title={t('common.emptyTitle')} description="Kullanıcı verisi bulunamadı." />
                            ) : (
                                <div className="role-bars">
                                    {usersByRole.map((r) => (
                                        <div className="role-bar-row" key={r.role_name}>
                                            <span className="role-bar-label">{r.role_name}</span>
                                            <div className="role-bar-track">
                                                <div className="role-bar-fill" style={{ width: `${(r.count / maxRole) * 100}%` }} />
                                            </div>
                                            <span className="role-bar-val">{r.count}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="card activity-card">
                        <h3><Activity size={16} /> {t('pages.dashboard.recentActivities')}</h3>
                        {activities.length === 0 ? (
                            <EmptyState title={t('common.emptyTitle')} description={t('pages.dashboard.noActivity')} />
                        ) : (
                            <div className="table-wrap">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>{t('pages.dashboard.user')}</th>
                                            <th>{t('pages.dashboard.action')}</th>
                                            <th>{t('pages.dashboard.module')}</th>
                                            <th>{t('pages.dashboard.date')}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {activities.map((activity) => (
                                            <tr key={activity.id}>
                                                <td>
                                                    <div className="act-avatar">{activity.username ? activity.username[0].toUpperCase() : 'S'}</div>
                                                    {activity.username || 'System'}
                                                </td>
                                                <td>{activity.action}</td>
                                                <td><span className="module-chip" style={{ background: `${moduleColor(activity.module)}1a`, color: moduleColor(activity.module) }}>{activity.module}</span></td>
                                                <td>{new Date(activity.created_at).toLocaleString(i18n.language || 'tr-TR')}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>

                <div className="widget-stack">
                    <div className="card widget-card">
                        <h4><Inbox size={15} /> Son Mesajlar</h4>
                        {recentMessages.length === 0 ? (
                            <EmptyState title={t('common.emptyTitle')} description="Mesaj bulunamadı." />
                        ) : (
                            <div className="inbox-list">
                                {recentMessages.map((msg) => (
                                    <button key={msg.id} type="button" className="inbox-item" onClick={() => navigate('/admin/forms')}>
                                        <span className={`inbox-dot ${msg.is_read ? 'read' : 'unread'}`} />
                                        <span className="inbox-body">
                                            <span className="inbox-name">{msg.full_name} {!msg.is_read && <em className="inbox-new">Yeni</em>}</span>
                                            <span className="inbox-subject">{msg.subject || msg.form_type}</span>
                                            <span className="inbox-time">{new Date(msg.created_at).toLocaleString('tr-TR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                                        </span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="card widget-card">
                        <h4><LayoutDashboard size={15} /> Hızlı Erişim</h4>
                        <div className="widget-list">
                            {quickLinks.map((item) => (
                                <button key={item.label} type="button" className="widget-list-item" onClick={() => navigate(item.path)}>
                                    <span className="widget-icon" style={{ background: `${item.color}18`, color: item.color }}>
                                        {item.icon}
                                    </span>
                                    <span className="widget-text">
                                        {item.label}
                                        <small>{item.desc}</small>
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="card widget-card">
                        <h4><HardDrive size={15} /> Sistem Durumu</h4>
                        <div className="widget-status-grid status-four">
                            <div className="widget-status-item" style={{ background: 'rgba(16,185,129,0.08)' }}>
                                <strong style={{ color: '#10b981' }}>Aktif</strong>
                                <span>Sunucu</span>
                            </div>
                            <div className="widget-status-item" style={{ background: 'rgba(79,70,229,0.08)' }}>
                                <strong style={{ color: '#4f46e5' }}>{summary.users_count || 0}</strong>
                                <span>Kullanıcı</span>
                            </div>
                            <div className="widget-status-item" style={{ background: 'rgba(245,158,11,0.08)' }}>
                                <strong style={{ color: '#f59e0b' }}>{summary.inbox_count || 0}</strong>
                                <span>Gelen Kutusu</span>
                            </div>
                            <div className="widget-status-item" style={{ background: 'rgba(139,92,246,0.08)' }}>
                                <strong style={{ color: '#8b5cf6' }}>v1.0</strong>
                                <span>Sürüm</span>
                            </div>
                        </div>

                        <div className="sys-stats">
                            <div className="sys-stat-row">
                                <span><Database size={13} /> Toplam İşlem</span>
                                <strong>{summary.total_activities || 0}</strong>
                            </div>
                            <div className="sys-stat-row">
                                <span><Clock size={13} /> Bugünkü İşlem</span>
                                <strong>{summary.activities_today || 0}</strong>
                            </div>
                            <div className="sys-stat-row">
                                <span><Globe size={13} /> Aktif Dil</span>
                                <strong>{summary.languages_count || 0}</strong>
                            </div>
                            <div className="sys-stat-row">
                                <span><FolderTree size={13} /> Departman</span>
                                <strong>{summary.departments_count || 0}</strong>
                            </div>
                            <div className="sys-stat-row">
                                <span><Banknote size={13} /> Banka Hesabı</span>
                                <strong>{summary.bank_accounts_count || 0}</strong>
                            </div>
                        </div>
                    </div>

                    <div className="card widget-card">
                        <h4><Lightbulb size={15} /> İpucu</h4>
                        <div className="widget-tip-card">
                            <span className="tip-icon">💡</span>
                            <span>{currentTip}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DashboardPage;
