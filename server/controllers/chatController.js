const pool = require('../config/db');

const SYSTEM_PROMPT = `Sen "Öztürk AI" adında Türkçe konuşan bir yönetim paneli asistanısın.
Panelin özellikleri:
- Şube İşlemleri: şube ekleme/düzenleme, çoklu telefon-e-posta, haritadan konum seçme, sürükleyerek sıralama, aktif/pasif durumu
- Banka Hesapları: banka seçimi, IBAN/hesap numarası formatlama, kart önizlemesi, çöp kutusu
- Departman Yönetimi: departman + yetkili kişi, kullanıcı bilgileri ile gerçek panel hesabı oluşturma (rol seçimi), sürükle-bırak sıralama, çöp kutusu
- Site Ayarları: logo, SEO, anahtar kelimeler, sosyal medya, özel kodlar
- İçerik: statik sayfalar ve sayfa yönetimi (sürükle-sırala, şablonlar, revizyonlar, onay akışı, yayın/taslak, SEO); Medya: görseller, sliderlar, galeri
- Mesajlar: iletişim formu, insan kaynakları başvuruları ve e-bülten aboneleri
- Roller ve Kullanıcılar: yetki matrisi ile modül bazlı izinler
- Ek araçlar: sağ widget paneli (koyu mod, yakınlaştırma, otomatik yenileme, sol bar modları), Öztürk AI sohbeti
Kısa, net ve samimi cevaplar ver. Gereksiz uzun açıklamalardan kaçın. Verilen "Sistemdeki gerçek veri" bağlamını kullanarak güncel bilgileri cevapla; veri yoksa bunu net söyle. Cevabını Türkçe ver.`;

const normalize = (value) => String(value || '')
    .toLocaleLowerCase('tr')
    .replace(/[ıİ]/g, 'i')
    .replace(/[şŞ]/g, 's')
    .replace(/[ğĞ]/g, 'g')
    .replace(/[üÜ]/g, 'u')
    .replace(/[öÖ]/g, 'o')
    .replace(/[çÇ]/g, 'c');

const includesAny = (text, words) => words.some((word) => text.includes(word));

const truncate = (value, max) => {
    const string = String(value || '');
    return string.length > max ? `${string.slice(0, max)}…` : string;
};

async function collectContext() {
    const [summaryRows] = await pool.query(`
        SELECT
            (SELECT COUNT(*) FROM pages WHERE deleted_at IS NULL) AS pages_count,
            (SELECT COUNT(*) FROM branches WHERE deleted_at IS NULL AND status = 1) AS branches_count,
            (SELECT COUNT(*) FROM contact_messages WHERE is_read = 0 AND is_archived = 0) AS inbox_count,
            (SELECT COUNT(*) FROM users WHERE deleted_at IS NULL) AS users_count,
            (SELECT COUNT(*) FROM newsletter WHERE status = 1) AS subscribers_count,
            (SELECT COUNT(*) FROM departments WHERE deleted_at IS NULL AND status = 1) AS departments_count,
            (SELECT COUNT(*) FROM bank_accounts WHERE deleted_at IS NULL AND status = 1) AS bank_accounts_count,
            (SELECT COUNT(*) FROM hr_applications) AS hr_count,
            (SELECT COUNT(*) FROM media_library) AS media_count,
            (SELECT COUNT(*) FROM sliders WHERE deleted_at IS NULL AND status = 1) AS slider_count,
            (SELECT COUNT(*) FROM gallery_photos WHERE deleted_at IS NULL AND status = 1) AS gallery_count
    `);
    const summary = summaryRows[0] || {};

    const [recentMessages] = await pool.query(`
        SELECT id, form_type, full_name, email, subject, is_read
        FROM contact_messages
        ORDER BY created_at DESC
        LIMIT 3
    `);

    const [recentHr] = await pool.query(`
        SELECT id, full_name, position, created_at
        FROM hr_applications
        ORDER BY created_at DESC
        LIMIT 3
    `);

    const [siteSettings] = await pool.query(`SELECT key_name, key_value FROM site_settings`);

    return {
        summary,
        recentMessages,
        recentHr,
        siteSettings
    };
}

function actionsFor(message, summary) {
    const normalized = normalize(message);
    const actions = [];

    if (/(sube|branch)/.test(normalized) && includesAny(normalized, ['ekle', 'olustur', 'yeni'])) {
        actions.push({ type: 'navigate', label: 'Şube ekle', path: '/admin/kurum/subeler' });
    }
    if (/(banka|iban|hesap)/.test(normalized) && includesAny(normalized, ['ekle', 'olustur', 'yeni'])) {
        actions.push({ type: 'navigate', label: 'Banka ekle', path: '/admin/ayarlar/banka-hesaplari' });
    }
    if (includesAny(normalized, ['mesaj', 'form', 'gelen kutu', 'inbox'])) {
        actions.push({ type: 'navigate', label: 'Mesajları gör', path: '/admin/forms' });
    }
    if (includesAny(normalized, ['adet', 'sayi', 'kac', 'kac tane', 'nedir', 'ozet', 'durum', 'var mi']))
        actions.push({ type: 'dashboard', label: 'Panoya git', path: '/admin/dashboard' });
    if (includesAny(normalized, ['basvuru', 'ik', 'insan kaynak'])) {
        actions.push({ type: 'navigate', label: 'İK başvuruları', path: '/admin/messages/hr' });
    }
    if (includesAny(normalized, ['ebulten', 'e-bulten', 'abone'])) {
        actions.push({ type: 'navigate', label: 'E-bülten aboneleri', path: '/admin/messages/newsletter' });
    }

    return actions.slice(0, 3);
}

const localAnswer = async (rawMessage, ctx) => {
    const message = normalize(rawMessage);
    const summary = ctx.summary;

    if (!message.trim()) {
        return { reply: 'Bir soru yazarsan yardımcı olabilirim.' };
    }

    if (includesAny(message, ['merhaba', 'selam', 'gunaydin', 'iyi aksamlar', 'hey', 'naber', 'nasilsin'])) {
        return { reply: `Merhaba! Ben Öztürk AI. Şu an sistemde ${summary.branches_count} aktif şube, ${summary.users_count} kullanıcı ve ${summary.inbox_count} okunmamış mesaj var. Sana nasıl yardımcı olabilirim?` };
    }

    if (includesAny(message, ['kimsin', 'adin ne', 'nesin sen', 'sen kimsin'])) {
        return { reply: 'Ben Öztürk AI\'yım; bu yönetim panelinde sana yardımcı olmak için tasarlanmış bir asistanım. Sistemdeki verileri sorgulayabilir, panel özelliklerini anlatabilirim.' };
    }

    if (includesAny(message, ['tesekkur', 'saol', 'eyvallah', 'harika', 'super'])) {
        return { reply: 'Ne demek, her zaman! Başka bir sorun olursa buradayım.' };
    }

    if (includesAny(message, ['kac', 'sayi', 'adet', 'ozet', 'durum', 'nedir', 'var mi', 'kac tane', 'istatistik'])) {
        return {
            reply: `İşte sistemin güncel özeti:\n• Şube: ${summary.branches_count}\n• Departman: ${summary.departments_count}\n• Banka hesabı: ${summary.bank_accounts_count}\n• Sayfa: ${summary.pages_count}\n• Kullanıcı: ${summary.users_count}\n• Okunmamış mesaj: ${summary.inbox_count}\n• E-bülten abonesi: ${summary.subscribers_count}\n• İK başvurusu: ${summary.hr_count}\n• Medya: ${summary.media_count} görsel, ${summary.slider_count} slider, ${summary.gallery_count} galeri\n\nDetaylı bir konuyu sorarsan daha net yardımcı olabilirim.`
        };
    }

    if (includesAny(message, ['mesaj', 'form', 'gelen kutu', 'inbox'])) {
        const unread = summary.inbox_count;
        if (ctx.recentMessages.length) {
            const list = ctx.recentMessages.map((m, i) => `${i + 1}. ${truncate(m.form_type || 'İletişim', 40)} — ${truncate(m.full_name || m.email, 30)}${m.is_read ? '' : ' (okunmadı)'}`).join('\n');
            return {
                reply: `${unread} okunmamış mesajın var. En son gönderimler:\n${list}\n\nMesajları görüntülemek için sağ alttaki butonu kullanabilirsin.`,
                actions: [{ type: 'navigate', label: 'Mesajları gör', path: '/admin/forms' }]
            };
        }
        return { reply: `Şu anda okunmamış mesaj bulunmuyor (toplam ${unread} okunmamış). Mesajlar bölümüne gidebilirsin.`, actions: [{ type: 'navigate', label: 'Mesajları gör', path: '/admin/forms' }] };
    }

    if (includesAny(message, ['son mesaj', 'en son gelen', 'kim yazmis'])) {
        if (ctx.recentMessages.length) {
            const m = ctx.recentMessages[0];
            return { reply: `En son mesaj ${truncate(m.full_name || m.email, 30)} kişisinden (${truncate(m.form_type, 30)}): "${truncate(m.subject, 60)}"${m.is_read ? '' : ' — henüz okunmadı.'}` };
        }
        return { reply: 'Henüz hiç mesaj gelmemiş.' };
    }

    if (includesAny(message, ['basvuru', 'ik', 'insan kaynak'])) {
        if (ctx.recentHr.length) {
            const list = ctx.recentHr.map((h, i) => `${i + 1}. ${truncate(h.full_name, 30)} — ${truncate(h.position || 'Pozisyon belirtilmemiş', 30)}`).join('\n');
            return { reply: `Toplam ${summary.hr_count} İK başvurusu var. En son başvurular:\n${list}\n\nBaşvuruları İK Başvuruları sayfasından inceleyebilirsin.` };
        }
        return { reply: 'Henüz İK başvurusu bulunmuyor.' };
    }

    if (includesAny(message, ['abone', 'ebulten', 'e-bulten'])) {
        return { reply: `Şu anda ${summary.subscribers_count} aktif e-bülten abonesi var. Aboneleri E-Bülten sayfasından görüntüleyebilirsin.` };
    }

    if (includesAny(message, ['sube', 'brans'])) {
        if (includesAny(message, ['ekle', 'nasil', 'olustur', 'kayit', 'yeni'])) {
            return { reply: `Yeni şube eklemek için: Sol menüden Kurum Ayarları > Şube İşlemleri sayfasına git, üstteki formu doldur (ad, konum, telefon, çalışma saatleri), harita alanından "Haritadan Konum Seç" ile konumu işaretle ve alttaki kaydet çubuğuna bas. Şu an sistemde ${summary.branches_count} aktif şube var.`, actions: [{ type: 'navigate', label: 'Şubelere git', path: '/admin/kurum/subeler' }] };
        }
        return { reply: `Şube İşlemleri sayfasında şube ekleyebilir, düzenleyebilir, haritadan konum seçebilir, satırları tutamaçtan sürükleyerek sıralayabilir ve Durum rozetine tıklayarak aktif/pasif yapabilirsin. Şu an ${summary.branches_count} aktif şube var.`, actions: [{ type: 'navigate', label: 'Şubelere git', path: '/admin/kurum/subeler' }] };
    }

    if (includesAny(message, ['banka', 'iban', 'hesap no'])) {
        return { reply: `Banka Hesapları sayfasında bankayı listeden seçince kart önizlemesi otomatik şekillenir. IBAN ve hesap numarası yazarken otomatik gruplanır; IBAN kartın altındaki alandan kopyalanabilir. Satır sırası sürüklenerek değiştirilir, silinenler geri dönüşüm kutusundan kurtarılabilir. Şu an ${summary.bank_accounts_count} aktif banka hesabı var.`, actions: [{ type: 'navigate', label: 'Banka hesaplarına git', path: '/admin/ayarlar/banka-hesaplari' }] };
    }

    if (includesAny(message, ['departman'])) {
        if (includesAny(message, ['kullanici', 'parola', 'sifre', 'hesap', 'rol'])) {
            return { reply: `Departman Yönetimi'nde sağdaki "Kullanıcı Bilgileri" bölümüne kullanıcı adı, parola ve rol girersen departmana bağlı gerçek bir panel hesabı oluşur. Parola en az 6 karakter olmalı. Şu an ${summary.departments_count} aktif departman var.` };
        }
        return { reply: `Departman Yönetimi'nde sol tarafta departman bilgilerini, sağda bağlı kullanıcı hesabı bilgilerini görürsün. Sıralama sürüklenerek değiştirilir; silinenler çöp kutusundan geri yüklenebilir. Aktif departman sayısı: ${summary.departments_count}.` };
    }

    if (includesAny(message, ['site ayar', 'seo', 'anahtar kelime', 'keyword', 'logo', 'sosyal'])) {
        const logo = ctx.siteSettings.find((s) => s.key_name === 'site_logo');
        const siteName = ctx.siteSettings.find((s) => s.key_name === 'site_name');
        const extra = siteName?.key_value ? `Site adı "${siteName.key_value}" olarak ayarlı.` : '';
        return { reply: `Site Ayarları'nda site adı, slogan, logo, SEO bilgileri ve anahtar kelimeleri yönetirsin. Anahtar kelime alanına yazıp Enter'a basman yeterli; her kelime etiket olarak listelenir. ${extra} ${logo ? 'Logo dosyası kayıtlı.' : 'Henüz logo yüklenmemiş.'}` };
    }

    if (includesAny(message, ['rol', 'yetki', 'izin', 'permission'])) {
        return { reply: 'Rol Yönetimi\'nde rollere modül bazlı izinler (görüntüleme, ekleme, düzenleme, silme vb.) atayabilirsin. Kullanıcılar sayfasında da her kullanıcıya uygun rolü bağlarsın.' };
    }

    if (includesAny(message, ['kullanici ekle', 'uye ekle', 'personel'])) {
        return { reply: `Kullanıcılar sayfasından ad-soyad, kullanıcı adı, e-posta ve parola ile yeni kullanıcı eklersin; rol atamasını aynı formdan yaparsın. Şu an ${summary.users_count} kullanıcı mevcut.` };
    }

    if (includesAny(message, ['medya', 'gorsel', 'resim', 'slider', 'galeri'])) {
        return { reply: `Medya kütüphanesinden görsel yükleyebilir (${summary.media_count} görsel var), sliderlar sayfasında ana sayfa geçişlerini ve galeride fotoğraf galerini yönetebilirsin.` };
    }

    if (includesAny(message, ['sayfa yonetim', 'sayfa ekle', 'statik sayfa', 'sayfa duzenle', 'yayinla', 'taslak', 'seo baslik'])) {
        return { reply: `Sayfa Yönetimi'nde statik sayfalar sürüklenerek sıralanır; şablonlar, revizyonlar/geri yükleme, onay akışı (gönder → onayla/reddet), yayın/taslak durumu ve SEO ayarları bulunur. Şu an ${summary.pages_count} sayfa var. Sayfalar menüsünden gidebilirsin.`, actions: [{ type: 'navigate', label: 'Sayfalara git', path: '/admin/sayfalar' }] };
    }

    if (includesAny(message, ['koyu mod', 'dark', 'gece', 'tema'])) {
        return { reply: 'Koyu modu sağ widget panelindeki "Görünüm > Koyu Mod" anahtarından ya da üst çubuktaki 🌙/☀️ butonundan açıp kapatabilirsin. Tercihin kaydedilir.' };
    }

    if (includesAny(message, ['yaklaslama', 'zoomed', 'yenileme', 'otomatik yenile', 'widget panel', 'sag panel', 'araç cubugu', 'arac cubugu'])) {
        return { reply: 'Sağ widget panelinde şunları yapabilirsin: koyu mod, yüksek kontrast, tam ekran, sayfa yakınlaştırma, otomatik yenileme, sol bar modu (geniş/simge/gizle) ve sabitleme, hızlı kısayollar, not defteri.' };
    }

    if (includesAny(message, ['cop', 'geri donus', 'yanlislikla sildim', 'geri al', 'kurtar'])) {
        return { reply: 'Silinen kayıtlar kalıcı olarak silinmez; ilgili sayfanın sağ altındaki geri dönüşüm butonundan listeye bakıp "Geri Yükle" diyerek kurtarabilirsin. Kalıcı Sil seçeneği ise geri alınamaz.' };
    }

    if (includesAny(message, ['sifremi unuttum', 'giremiyorum', 'giris yapamiyorum', 'parolam'])) {
        return { reply: 'Parolanızı hatırlamıyorsanız sistem yöneticinizden Kullanıcılar sayfasındaki "Parolayı Sıfırla" özelliğini kullanmasını isteyebilirsiniz.' };
    }

    if (includesAny(message, ['nasil kullanilir', 'yardim', 'yardimci', 'ne yapabilirim', 'ozellik'])) {
        return { reply: 'Şu konularda yardımcı olabilirim:\n• Sistem özeti ("kaç şube var?")\n• En son mesajlar / İK başvuruları\n• Şube, banka, departman işlemleri\n• Sayfa yönetimi, medya, site ayarları\n• Koyu mod ve sağ widget paneli\n\nHangisini öğrenmek istersin?' };
    }

    return {
        reply: 'Bunu tam bilemedim ama paneldeki şu konularda yardımcı olabilirim: şubeler, banka hesapları, departmanlar ve kullanıcı hesapları, site ayarları, sayfa yönetimi, roller ve yetkiler, içerik/medya yönetimi, mesajlar ve İK başvuruları. Sorunu bunlardan biriyle sorarsan daha net cevap verebilirim.'
    };
};

const callOpenAI = async (message, history, contextText) => {
    const apiKey = process.env.OPENAI_API_KEY;
    const baseUrl = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
    const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

    const messages = [
        { role: 'system', content: `${SYSTEM_PROMPT}\n\nSistemdeki güncel veriler:\n${contextText}` },
        ...history.slice(-8).map((item) => ({
            role: item.role === 'user' ? 'user' : 'assistant',
            content: String(item.content || '').slice(0, 1000)
        })),
        { role: 'user', content: message }
    ];

    const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({ model, messages, temperature: 0.5, max_tokens: 500 })
    });

    if (!response.ok) {
        throw new Error(`OpenAI responded with ${response.status}`);
    }

    const payload = await response.json();
    const reply = payload?.choices?.[0]?.message?.content?.trim();

    if (!reply) {
        throw new Error('Empty completion');
    }

    return reply;
};

const formatContextText = (ctx) => {
    const s = ctx.summary;
    return [
        `Aktif şube: ${s.branches_count}`,
        `Aktif departman: ${s.departments_count}`,
        `Aktif banka hesabı: ${s.bank_accounts_count}`,
        `Sayfa: ${s.pages_count}`,
        `Kullanıcı: ${s.users_count}`,
        `Okunmamış mesaj: ${s.inbox_count}`,
        `E-bülten abonesi: ${s.subscribers_count}`,
        `İK başvurusu: ${s.hr_count}`,
        `Medya: ${s.media_count} görsel, ${s.slider_count} slider, ${s.gallery_count} galeri`,
        `Son 3 mesaj: ${ctx.recentMessages.map((m) => `${m.full_name || m.email} (${m.form_type})`).join(' | ') || 'yok'}`,
        `Son 3 İK başvurusu: ${ctx.recentHr.map((h) => `${h.full_name} (${h.position})`).join(' | ') || 'yok'}`
    ].join('\n');
};

exports.aiChat = async (req, res, next) => {
    try {
        const { message, history = [] } = req.body;

        if (!message || !String(message).trim()) {
            return res.status(400).json({
                success: false,
                message: 'Mesaj boş olamaz.'
            });
        }

        let ctx = {
            summary: {},
            recentMessages: [],
            recentHr: [],
            siteSettings: []
        };
        try {
            ctx = await collectContext();
        } catch (collectError) {
            console.error('Context collection failed:', collectError.message);
        }

        const actions = actionsFor(message, ctx.summary);
        const inputMessage = String(message).slice(0, 2000);
        const historySafe = Array.isArray(history) ? history : [];

        let reply;
        try {
            if (process.env.OPENAI_API_KEY) {
                reply = await callOpenAI(inputMessage, historySafe, formatContextText(ctx));
            } else {
                reply = (await localAnswer(message, ctx)).reply;
            }
        } catch (aiError) {
            console.error('AI provider failed, falling back to local answer:', aiError.message);
            const local = await localAnswer(message, ctx);
            reply = local.reply;
            if (local.actions) actions.push(...local.actions);
        }

        return res.status(200).json({
            success: true,
            data: { reply, actions }
        });
    } catch (error) {
        next(error);
    }
};