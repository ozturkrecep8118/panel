import { useEffect, useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronDown, Menu, Moon, Pin, PinOff, PanelLeftOpen, PanelRight, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { applyTheme, DEFAULT_THEME, isValidHex } from '../utils/theme';
import { navigation, isModuleVisible } from '../config/navigation';
import { DEFAULT_LANGUAGES } from '../config/languages';
import { useLanguages } from '../context/LanguageContext';
import ChatWidget from './ChatWidget';
import RightPanel from './RightPanel';

const languageOptions = [
    { value: 'tr', label: 'T?rk?e', flag: 'TR' },
    { value: 'en', label: 'English', flag: 'EN' }
];

const MainLayout = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { t, i18n } = useTranslation();
    const { user, setUser } = useAuth();
    const { setLanguages } = useLanguages();
    const [theme, setTheme] = useState(() => localStorage.getItem('appTheme') || 'light');
    const [languageOpen, setLanguageOpen] = useState(false);
    const [moduleVisibility, setModuleVisibility] = useState({});
    const [now, setNow] = useState(new Date());
    const institutionPaths = ['/admin/kurum'];
    const [openGroups, setOpenGroups] = useState(() => (institutionPaths.some((p) => location.pathname.startsWith(p)) ? { institution: true } : {}));
    const [sidebarMode, setSidebarMode] = useState(() => localStorage.getItem('sidebarMode') || 'full');
    const [sidebarFixed, setSidebarFixed] = useState(() => localStorage.getItem('sidebarFixed') === '1');
    const [rightPanelOpen, setRightPanelOpen] = useState(() => {
        const saved = localStorage.getItem('rightPanelOpen');
        return saved ? saved === '1' : true;
    });
    const [chatOpen, setChatOpen] = useState(false);

    useEffect(() => {
        localStorage.setItem('sidebarMode', sidebarMode);
    }, [sidebarMode]);

    useEffect(() => {
        localStorage.setItem('sidebarFixed', sidebarFixed ? '1' : '0');
    }, [sidebarFixed]);

    useEffect(() => {
        localStorage.setItem('rightPanelOpen', rightPanelOpen ? '1' : '0');
    }, [rightPanelOpen]);

    useEffect(() => {
        const id = setInterval(() => setNow(new Date()), 1000);
        return () => clearInterval(id);
    }, []);

    useEffect(() => {
        document.documentElement.classList.remove('light', 'dark');
        document.documentElement.classList.add(theme);
        document.documentElement.lang = i18n.language || 'tr';
        localStorage.setItem('appTheme', theme);
    }, [theme, i18n.language]);

    useEffect(() => {
        let cancelled = false;

        const loadThemeSettings = async () => {
            try {
                const token = localStorage.getItem('authToken');
                const response = await api.get('/admin/settings', {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (cancelled) return;

                const values = {};
                (response.data?.data?.siteSettings || []).forEach((item) => {
                    values[item.key_name] = item.key_value;
                });

                applyTheme({
                    primary: isValidHex(values.theme_primary_color) ? values.theme_primary_color : DEFAULT_THEME.primary,
                    secondary: isValidHex(values.theme_secondary_color) ? values.theme_secondary_color : DEFAULT_THEME.secondary,
                    fontFamily: values.font_family || DEFAULT_THEME.fontFamily
                });

                try {
                    setModuleVisibility(values.module_visibility ? JSON.parse(values.module_visibility) : {});
                } catch (parseError) {
                    console.error('Module visibility parse failed:', parseError);
                    setModuleVisibility({});
                }

                try {
                    const parsedLanguages = values.site_languages ? JSON.parse(values.site_languages) : [];
                    setLanguages(Array.isArray(parsedLanguages) && parsedLanguages.length ? parsedLanguages : DEFAULT_LANGUAGES);
                } catch (parseError) {
                    console.error('Site languages parse failed:', parseError);
                    setLanguages(DEFAULT_LANGUAGES);
                }
            } catch (error) {
                console.error('Theme settings fetch failed:', error);
            }
        };

        loadThemeSettings();
        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        const handleVisibilityUpdate = (event) => {
            if (event.detail && typeof event.detail === 'object') {
                setModuleVisibility(event.detail);
            }
        };

        window.addEventListener('modules:visibility', handleVisibilityUpdate);
        return () => window.removeEventListener('modules:visibility', handleVisibilityUpdate);
    }, []);

    const permissions = user?.permissions || {};

    const canSee = (module) => {
        const permission = permissions[module];
        return !module || !permission || permission.can_view;
    };

    const visibleItems = navigation.filter((item) => {
        if (!isModuleVisible(moduleVisibility, item.key)) return false;

        if (item.children) {
            return item.children.some((child) => canSee(child.module) && isModuleVisible(moduleVisibility, child.key));
        }
        return canSee(item.module);
    });

    const toggleGroup = (key) => {
        setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const renderNavItem = (item) => {
        const Icon = item.icon;
        if (item.children) {
            const isChildActive = item.children.some((child) => location.pathname.startsWith(child.path));
            const isOpen = openGroups[item.key] || isChildActive;

            return (
                <div key={item.key} className="sidebar-group">
                    <button
                        type="button"
                        className={`sidebar-group-toggle${isChildActive ? ' active' : ''}`}
                        onClick={() => toggleGroup(item.key)}
                        aria-expanded={isOpen}
                    >
                        <span className="sidebar-item-inner">
                            {Icon && <Icon size={17} className="sidebar-icon" />}
                            <span>{t(`nav.${item.key}`)}</span>
                        </span>
                        <ChevronDown size={16} className={`sidebar-arrow${isOpen ? ' open' : ''}`} />
                    </button>

                    {isOpen && (
                        <div className="sidebar-submenu">
                            {item.children.filter((child) => canSee(child.module) && isModuleVisible(moduleVisibility, child.key)).map((child) => {
                                const ChildIcon = child.icon;
                                return (
                                    <NavLink
                                        key={child.key}
                                        to={child.path}
                                        className={({ isActive }) => `sidebar-link sidebar-sublink${isActive ? ' active' : ''}`}
                                    >
                                        {ChildIcon && <ChildIcon size={14} className="sidebar-icon" />}
                                        <span>{t(`nav.${child.key}`)}</span>
                                    </NavLink>
                                );
                            })}
                        </div>
                    )}
                </div>
            );
        }

        return (
            <NavLink
                key={item.key}
                to={item.path}
                className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
            >
                {Icon && <Icon size={17} className="sidebar-icon" />}
                <span>{t(`nav.${item.key}`)}</span>
            </NavLink>
        );
    };

    const handleLogout = () => {
        localStorage.removeItem('authToken');
        localStorage.removeItem('authUser');
        setUser(null);
        navigate('/login');
    };

    const handleLanguageChange = (lang) => {
        i18n.changeLanguage(lang);
        localStorage.setItem('appLanguage', lang);
        document.documentElement.lang = lang;
        setLanguageOpen(false);
    };

    const activeLanguage = languageOptions.find((item) => item.value === (i18n.language || 'tr')) || languageOptions[0];

    return (
        <div className={`app-shell sidebar-mode-${sidebarMode}${sidebarFixed ? ' sidebar-fixed' : ''}${rightPanelOpen ? ' right-panel-open' : ''}`}>
            <aside className="sidebar">
                <NavLink to="/admin/dashboard" className="brand-box" style={{ textDecoration: 'none', cursor: 'pointer' }}>
                    <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="Salify PMS" className="brand-logo" />
                    <div className="brand-text">
                        <div className="brand-name">{t('brand.name')}</div>
                        <div className="brand-subtitle">{t('brand.subtitle')}</div>
                    </div>
                </NavLink>

                <nav className="sidebar-nav">
                    {visibleItems.map(renderNavItem)}
                </nav>
            </aside>

            <main className="main-panel">
                <header className="topbar">
                    <div className="topbar-left">
                        <button
                            type="button"
                            className="icon-btn"
                            title="Sol barÄ± daralt / geniÅŸlet"
                            aria-label="Sol barÄ± daralt / geniÅŸlet"
                            onClick={() =>
                                setSidebarMode((prev) =>
                                    prev === 'full' ? 'compact' : prev === 'compact' ? 'hidden' : 'full'
                                )
                            }
                        >
                            {sidebarMode === 'hidden' ? <PanelLeftOpen size={18} /> : <Menu size={18} />}
                        </button>
                        <button
                            type="button"
                            className={`icon-btn${sidebarFixed ? ' active' : ''}`}
                            title={sidebarFixed ? 'Sol barÄ± sabitliÄŸi kaldÄ±r' : 'Sol barÄ± sayfaya sabitle'}
                            aria-label="Sol barÄ± sabitle"
                            onClick={() => setSidebarFixed((prev) => !prev)}
                        >
                            {sidebarFixed ? <PinOff size={18} /> : <Pin size={18} />}
                        </button>
                        <button
                            type="button"
                            className={`icon-btn${rightPanelOpen ? ' active' : ''}`}
                            title="SaÄŸ paneli aÃ§ / kapat"
                            aria-label="SaÄŸ paneli aÃ§ / kapat"
                            onClick={() => setRightPanelOpen((prev) => !prev)}
                        >
                            <PanelRight size={18} />
                        </button>
                        <div className="topbar-title">{t('brand.name')}</div>
                    </div>

                    <div className="topbar-actions">
                        <div className="topbar-clock">
                            <span className="topbar-clock-time">{now.toLocaleTimeString(i18n.language === 'en' ? 'en-GB' : 'tr-TR')}</span>
                            <span className="topbar-clock-date">{now.toLocaleDateString(i18n.language === 'en' ? 'en-GB' : 'tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
                        </div>

                        <div className="lang-dropdown">
                            <button type="button" className="lang-toggle" onClick={() => setLanguageOpen((prev) => !prev)}>
                                <span>{activeLanguage.flag}</span>
                                <span>{activeLanguage.value.toUpperCase()}</span>
                            </button>

                            {languageOpen && (
                                <div className="lang-menu">
                                    {languageOptions.map((language) => (
                                        <button
                                            key={language.value}
                                            type="button"
                                            className={`lang-option${language.value === activeLanguage.value ? ' active' : ''}`}
                                            onClick={() => handleLanguageChange(language.value)}
                                        >
                                            <span>{language.flag}</span>
                                            <span>{language.label}</span>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        <button
                            type="button"
                            className="theme-toggle"
                            onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
                            aria-label="Toggle theme"
                        >
                            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
                        </button>

                        <div className="user-chip">
                            <img
                                src={user?.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(user?.username || 'Admin')}
                                alt="Profile"
                                className="user-avatar"
                            />
                            <span>{user?.username || 'Admin'}</span>
                        </div>
                        <button className="btn" onClick={handleLogout}>{t('common.logout')}</button>
                    </div>
                </header>

                <div className="content-wrapper">
                    <Outlet />
                </div>
            </main>

            <RightPanel
                open={rightPanelOpen}
                onClose={() => setRightPanelOpen(false)}
                sidebarMode={sidebarMode}
                sidebarFixed={sidebarFixed}
                onSidebarMode={setSidebarMode}
                onSidebarFixed={setSidebarFixed}
                theme={theme}
                onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
                onOpenChat={() => setChatOpen(true)}
            />

            <ChatWidget open={chatOpen} onOpenChange={setChatOpen} />
        </div>
    );
};

export default MainLayout;
