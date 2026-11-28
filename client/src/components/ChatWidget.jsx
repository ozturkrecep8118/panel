import { useEffect, useRef, useState } from 'react';
import { Bot, Send, X, Copy, Check, Eraser, RotateCcw, Plus, Sparkles, ArrowRight } from 'lucide-react';
import api from '../services/api';
import { renderMarkdown } from '../utils/markdown';

const PLATFORMS = [
    { value: 'instagram', label: 'Instagram', build: (handle) => `https://instagram.com/${handle}` },
    { value: 'facebook', label: 'Facebook', build: (handle) => `https://facebook.com/${handle}` },
    { value: 'x', label: 'X (Twitter)', build: (handle) => `https://x.com/${handle}` },
    { value: 'linkedin', label: 'LinkedIn', build: (handle) => `https://linkedin.com/in/${handle}` },
    { value: 'youtube', label: 'YouTube', build: (handle) => `https://youtube.com/@${handle}` },
    { value: 'tiktok', label: 'TikTok', build: (handle) => `https://www.tiktok.com/@${handle}` },
    { value: 'whatsapp', label: 'WhatsApp', build: (handle) => `https://wa.me/${handle}` },
    { value: 'telegram', label: 'Telegram', build: (handle) => `https://t.me/${handle}` }
];

const PLATFORM_ALIASES = {
    insta: 'instagram', instagram: 'instagram', face: 'facebook', facebook: 'facebook',
    twitter: 'x', x: 'x', linkedin: 'linkedin', youtube: 'youtube', yt: 'youtube',
    tiktok: 'tiktok', whatsapp: 'whatsapp', wa: 'whatsapp', telegram: 'telegram'
};

const WELCOME_MESSAGE = (ctxSummary) => ({
    id: 'welcome',
    role: 'bot',
    content: `Merhaba! Ben **Ã–ztÃ¼rk AI**, yÃ¶netim panelinin asistanÄ±yÄ±m.

Sana ÅŸu konularda yardÄ±mcÄ± olabilirim:
- Sistem Ã¶zeti â€” "kaÃ§ ÅŸube var?" gibi gÃ¼ncel veriler
- En son mesajlar, Ä°K baÅŸvurularÄ±, e-bÃ¼lten aboneleri
- Åube, banka hesabÄ±, departman ve sayfa iÅŸlemleri
- Koyu mod ve saÄŸ widget paneli

Bana kayÄ±t da oluÅŸturabilirsin; Ã¶rneÄŸin **"Sosyal medya hesabÄ± ekle"** dersen birkaÃ§ soruyla hesabÄ± site ayarlarÄ±na eklerim.`,
    chips: ['Sistem Ã¶zetini gÃ¶ster', 'Son mesajlar', 'Sosyal medya hesabÄ± ekle', 'SaÄŸ panel nedir?']
});

const normalizeTr = (value) => String(value || '')
    .toLocaleLowerCase('tr')
    .replace(/[Ä±Ä°]/g, 'i')
    .replace(/[ÅŸÅ]/g, 's')
    .replace(/[ÄŸÄ]/g, 'g')
    .replace(/[Ã¼Ãœ]/g, 'u')
    .replace(/[Ã¶Ã–]/g, 'o')
    .replace(/[Ã§Ã‡]/g, 'c');

const includesAny = (text, words) => words.some((word) => text.includes(word));

const findPlatform = (text) => {
    const words = normalizeTr(text).split(/[^a-z0-9]+/).filter(Boolean);
    for (const word of words) {
        if (PLATFORM_ALIASES[word]) {
            return PLATFORMS.find((platform) => platform.value === PLATFORM_ALIASES[word]);
        }
    }
    return null;
};

const isCancelText = (text) => includesAny(text, ['iptal', 'vazgec', 'vazgeÃ§', 'istemiyorum']);

const buildProfileUrl = (platformValue, rawValue) => {
    const trimmed = String(rawValue || '').trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    const platform = PLATFORMS.find((item) => item.value === platformValue);
    const handle = trimmed.replace(/^@/, '').replace(/^\/+/, '');
    return platform ? platform.build(handle) : trimmed;
};

const STORAGE_KEY = 'chatHistory';
const MAX_SAVED = 200;

const loadHistory = () => {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
        return null;
    } catch {
        return null;
    }
};

const nowTime = () => new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

const ChatWidget = ({ open: openProp, onOpenChange }) => {
    const [internalOpen, setInternalOpen] = useState(false);
    const open = openProp !== undefined ? openProp : internalOpen;
    const setOpen = (value) => {
        if (onOpenChange) {
            onOpenChange(typeof value === 'function' ? value(open) : value);
        } else {
            setInternalOpen(typeof value === 'function' ? value(internalOpen) : value);
        }
    };

    const saved = loadHistory();
    const [messages, setMessages] = useState(saved || [WELCOME_MESSAGE()]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [flow, setFlow] = useState(null);
    const [copiedId, setCopiedId] = useState(null);
    const [showQuick, setShowQuick] = useState(false);
    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);

    const persistedRef = useRef(false);
    useEffect(() => {
        if (!persistedRef.current) {
            persistedRef.current = true;
            return;
        }
        const id = setTimeout(() => {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-MAX_SAVED)));
            } catch {
                localStorage.removeItem(STORAGE_KEY);
            }
        }, 250);
        return () => clearTimeout(id);
    }, [messages]);

    useEffect(() => {
        if (open) {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
            setTimeout(() => inputRef.current?.focus(), 200);
        }
    }, [messages, open, loading]);

    const pushBot = (content, chips, actions) => {
        setMessages((prev) => [...prev, { id: `b-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`, role: 'bot', content, chips, actions }]);
    };

    const newChat = () => {
        setFlow(null);
        setInput('');
        setMessages([WELCOME_MESSAGE()]);
        localStorage.removeItem(STORAGE_KEY);
    };

    const copyMessage = async (item) => {
        const plain = String(item.content || '')
            .replace(/\*\*(.+?)\*\*/g, '$1')
            .replace(/\*(.+?)\*/g, '$1')
            .replace(/`([^`]+)`/g, '$1');
        try {
            await navigator.clipboard.writeText(plain);
        } catch {
            const ta = document.createElement('textarea');
            ta.value = plain;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
        }
        setCopiedId(item.id);
        setTimeout(() => setCopiedId(null), 1500);
    };

    const suggestionChips = [
        { label: 'Sistem Ã¶zeti', text: 'Sistem Ã¶zetini gÃ¶ster' },
        { label: 'Son mesajlar', text: 'Son mesajlarÄ± gÃ¶ster' },
        { label: 'Åube ekle', text: 'Yeni ÅŸube nasÄ±l eklenir?' },
        { label: 'Ä°K baÅŸvurularÄ±', text: 'Ä°K baÅŸvurularÄ± var mÄ±?' },
        { label: 'Åirket istatistiÄŸi', text: 'KullanÄ±cÄ± ve e-bÃ¼lten adedi nedir?' }
    ];

    // ---- Sosyal medya akÄ±ÅŸÄ± ----
    const startSocialFlow = (presetPlatform) => {
        if (presetPlatform) {
            setFlow({ name: 'social', step: 'username', data: { platform: presetPlatform.value } });
            pushBot(`${presetPlatform.label} iÃ§in yeni hesap ekliyoruz. KullanÄ±cÄ± adÄ±nÄ± veya profil linkini yazar mÄ±sÄ±n? (@isim ya da tam link)\n\n(VazgeÃ§mek iÃ§in "iptal" yaz)`);
            return;
        }
        setFlow({ name: 'social', step: 'platform', data: { platform: '' } });
        pushBot('Harika! Hangi platform iÃ§in hesap eklemek istersin?', PLATFORMS.map((platform) => platform.label));
    };

    const saveSocialAccount = async (data) => {
        try {
            setLoading(true);
            let sortOrder = 1;
            try {
                const settingsResponse = await api.get('/admin/settings');
                const list = settingsResponse.data?.data?.socialMedia || [];
                sortOrder = list.length ? Math.max(...list.map((item) => Number(item.sort_order) || 1)) + 1 : 1;
            } catch (settingsError) {
                console.error('Settings fetch failed during social save:', settingsError);
            }

            await api.post('/admin/settings/social', {
                platform: data.platform,
                url: data.url,
                sort_order: sortOrder,
                status: 1
            });

            setFlow(null);
            pushBot(`TamamdÄ±r! **${data.label}** hesabÄ± kaydedildi:\n\`${data.url}\`\n\nSite AyarlarÄ± > Sosyal Medya HesaplarÄ± bÃ¶lÃ¼mÃ¼nden gÃ¶rebilir, sÄ±ralayabilir veya silebilirsin.`);
        } catch (error) {
            console.error('Chat social save failed:', error);
            pushBot('KaydÄ± oluÅŸtururken bir sorun oluÅŸtu. LÃ¼tfen tekrar dener misin?');
        } finally {
            setLoading(false);
        }
    };

    const handleSocialFlow = async (text) => {
        const normalized = normalizeTr(text);
        const platform = PLATFORMS.find((item) => item.value === flow.data.platform);

        if (flow.step !== 'confirm' && isCancelText(normalized)) {
            setFlow(null);
            pushBot('Tamam, akÄ±ÅŸÄ± iptal ettim. BaÅŸka bir konuda yardÄ±mcÄ± olabilirim.');
            return;
        }

        if (flow.step === 'platform') {
            const match = findPlatform(normalized);
            if (!match) {
                pushBot('Bu platformu tanÄ±yamadÄ±m. Listeden bir tane seÃ§er misin?', PLATFORMS.map((item) => item.label));
                return;
            }
            setFlow({ ...flow, step: 'username', data: { platform: match.value } });
            pushBot(`${match.label} seÃ§ildi. KullanÄ±cÄ± adÄ± veya profil linkini yazar mÄ±sÄ±n? (@isim ya da tam link)`);
            return;
        }

        if (flow.step === 'username') {
            const rawValue = text.trim();
            if (!rawValue) {
                pushBot('BoÅŸ bÄ±raktÄ±n gibi gÃ¶rÃ¼nÃ¼yor. KullanÄ±cÄ± adÄ±nÄ± yazar mÄ±sÄ±n?');
                return;
            }
            const url = buildProfileUrl(flow.data.platform, rawValue);
            const nextData = { ...flow.data, url, label: platform?.label || flow.data.platform };
            setFlow({ ...flow, step: 'confirm', data: nextData });
            pushBot(`KayÄ±t Ã¶zeti:\nâ€¢ **Platform:** ${nextData.label}\nâ€¢ **Adres:** \`${url}\`\n\nOnaylÄ±yor musun?`, ['Kaydet', 'VazgeÃ§']);
            return;
        }

        if (flow.step === 'confirm') {
            if (includesAny(normalized, ['kaydet', 'evet', 'onayla', 'tamam', 'oldu'])) {
                await saveSocialAccount(flow.data);
                return;
            }
            setFlow(null);
            pushBot('Tamam, kayÄ±t oluÅŸturmadÄ±m. Ä°stediÄŸin zaman tekrar sÃ¶ylemen yeterli.');
        }
    };

    const isSocialIntent = (normalized) => (
        (includesAny(normalized, ['sosyal medya', 'medya hesabi', 'instagram', 'facebook', 'twitter', 'linkedin', 'tiktok', 'telegram'])
            && includesAny(normalized, ['ekle', 'olustur', 'kaydet', 'gir', 'hesabi']))
        || normalized.includes('hesap ekle')
    );

    const processMessage = async (text) => {
        const normalized = normalizeTr(text);

        if (flow) {
            await handleSocialFlow(text);
            return;
        }

        if (isSocialIntent(normalized)) {
            const preset = findPlatform(normalized);
            startSocialFlow(preset);
            return;
        }

        try {
            const token = localStorage.getItem('authToken');
            const history = messages
                .filter((item) => item.id !== 'welcome')
                .slice(-8)
                .map((item) => ({ role: item.role === 'user' ? 'user' : 'assistant', content: item.content }));

            const response = await api.post('/admin/ai-chat', { message: text, history }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const reply = response.data?.data?.reply || 'Åu anda yanÄ±t alamadÄ±m, birazdan tekrar dener misin?';
            const actions = response.data?.data?.actions || [];
            pushBot(reply, undefined, actions);
        } catch (error) {
            console.error('AI chat failed:', error);
            pushBot('ÃœzgÃ¼nÃ¼m, ÅŸu anda bir sorun oluÅŸtu. LÃ¼tfen tekrar dene.');
        }
    };

    const send = async (overrideText) => {
        const text = String(overrideText ?? input).trim();
        if (!text || loading) return;

        setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', content: text, time: nowTime() }]);
        setInput('');
        setShowQuick(false);
        setLoading(true);

        try {
            await processMessage(text);
        } finally {
            setLoading(false);
        }
    };

    const runAction = (action) => {
        if (!action) return;
        if (action.type === 'navigate' || action.type === 'dashboard') {
            window.location.href = action.path || '/admin/dashboard';
        }
    };

    return (
        <>
            <button
                type="button"
                className={`chat-launcher${open ? ' open' : ''}`}
                title="Ã–ztÃ¼rk AI"
                aria-label={open ? 'Ã–ztÃ¼rk AI sohbetini kapat' : 'Ã–ztÃ¼rk AI sohbetini aÃ§'}
                onClick={() => setOpen((prev) => !prev)}
            >
                {open ? <X size={22} /> : <Bot size={24} />}
                {!open && <span className="chat-launcher-dot" />}
            </button>

            {open && (
                <div className="chat-window">
                    <div className="chat-header">
                        <div className="chat-header__avatar">
                            <Bot size={20} />
                        </div>
                        <div className="chat-header__info">
                            <strong>Ã–ztÃ¼rk AI</strong>
                            <span><i className="chat-online-dot" /> Ã‡evrimiÃ§i</span>
                        </div>
                        <button type="button" className="chat-icon-btn" title="Yeni sohbet" aria-label="Yeni sohbet" onClick={newChat}>
                            <Plus size={17} />
                        </button>
                        <button type="button" className="chat-close" aria-label="Sohbeti kapat" onClick={() => setOpen(false)}>
                            <X size={18} />
                        </button>
                    </div>

                    <div className="chat-quickbar">
                        <button type="button" className="chat-quick-toggle" onClick={() => setShowQuick((prev) => !prev)}>
                            <Sparkles size={13} /> Ã–neriler
                        </button>
                        {showQuick && (
                            <div className="chat-quick-menu">
                                {suggestionChips.map((chip) => (
                                    <button
                                        key={chip.label}
                                        type="button"
                                        className="chat-quick-item"
                                        disabled={loading}
                                        onClick={() => { setShowQuick(false); send(chip.text); }}
                                    >
                                        {chip.label} <ArrowRight size={12} />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="chat-messages">
                        {messages.length === 0 && (
                            <div className="chat-empty">
                                <Bot size={26} />
                                <span>Merhaba! Sana nasÄ±l yardÄ±mcÄ± olabilirim?</span>
                            </div>
                        )}
                        {messages.map((message) => (
                            <div key={message.id} className="chat-msg">
                                <div className={`chat-bubble ${message.role === 'user' ? 'chat-bubble--user' : 'chat-bubble--bot'}`}>
                                    {message.role === 'bot' ? (
                                        <div className="chat-md" dangerouslySetInnerHTML={{ __html: renderMarkdown(message.content) }} />
                                    ) : (
                                        <span className="chat-plain">{message.content}</span>
                                    )}
                                </div>
                                <div className="chat-msg-meta">
                                    {message.role === 'bot' && (
                                        <button
                                            type="button"
                                            className="chat-copy-btn"
                                            title="Kopyala"
                                            onClick={() => copyMessage(message)}
                                        >
                                            {copiedId === message.id ? <Check size={12} /> : <Copy size={12} />}
                                            <span>{copiedId === message.id ? 'KopyalandÄ±' : 'Kopyala'}</span>
                                        </button>
                                    )}
                                    {message.time && <span className="chat-time">{message.time}</span>}
                                </div>
                                {message.chips && (
                                    <div className="chat-chips">
                                        {message.chips.map((chip) => (
                                            <button
                                                key={chip}
                                                type="button"
                                                className="chat-chip"
                                                disabled={loading}
                                                onClick={() => send(chip)}
                                            >
                                                {chip}
                                            </button>
                                        ))}
                                    </div>
                                )}
                                {message.actions && message.actions.length > 0 && (
                                    <div className="chat-actions">
                                        {message.actions.map((action, index) => (
                                            <button
                                                key={`${action.label}-${index}`}
                                                type="button"
                                                className="chat-action-btn"
                                                onClick={() => runAction(action)}
                                            >
                                                <ArrowRight size={13} /> {action.label}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                        {loading && (
                            <div className="chat-typing">
                                <span /><span /><span />
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    <div className="chat-footer">
                        <button
                            type="button"
                            className="chat-clear-btn"
                            title="Sohbeti temizle"
                            onClick={newChat}
                        >
                            <RotateCcw size={14} />
                            <span>Temizle</span>
                        </button>
                    </div>

                    <div className="chat-input-row">
                        <input
                            ref={inputRef}
                            type="text"
                            placeholder="Bir soru yaz..."
                            value={input}
                            onChange={(event) => setInput(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key === 'Enter') {
                                    event.preventDefault();
                                    send();
                                }
                            }}
                        />
                        <button type="button" className="chat-send-btn" aria-label="GÃ¶nder" disabled={!input.trim() || loading} onClick={() => send()}>
                            <Send size={17} />
                        </button>
                    </div>
                </div>
            )}
        </>
    );
};

export default ChatWidget;
