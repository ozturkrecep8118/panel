/*
 * Salify PMS seed script
 * - Veritabanindaki tum verileri temizler
 * - Panelin calismasi icin gerekli sistem kayitlarini yeniden olusturur
 * - Salify PMS web sitesinin icerigini (landing, SSS, portfoy, ekip, blog, galeri) yukler
 *
 * Kullanim: cd server && node scripts/seed-salify.js
 */
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const ADMIN_USERNAME = 'admin';
const ADMIN_PASSWORD = 'Admin1234!';

const img = (name) => `/uploads/salify/${name}`;

const landing = {
    brand: {
        name: 'Salify',
        suffix: 'PMS',
        tagline: 'Emlak Yönetim Yazılımı'
    },
    hero: {
        badge: 'Emlak yönetiminde yeni nesil',
        title: 'Emlak Yönetimini',
        titleAccent: 'Kolaylaştırın',
        description: 'Kiracı, sözleşme, tahsilat ve bakım süreçlerinizi tek panelden yönetin. Salify PMS ile portföyünüzü büyütün, operasyonel yükünüzü azaltın.',
        primaryCta: 'Ücretsiz Dene',
        secondaryCta: 'Demo Talep Et',
        note: '14 gün ücretsiz deneme · Kredi kartı gerekmez',
        trust: [
            { value: 500, suffix: '+', label: 'Yönetilen Mülk' },
            { value: 120, suffix: '+', label: 'Emlak Yönetim Firması' },
            { value: '7/24', suffix: '', label: 'Teknik Destek' }
        ]
    },
    stats: [
        { value: 1.28, suffix: ' Milyar+', label: 'Toplam İşlem Hacmi', decimals: 2 },
        { value: 42580, suffix: '+', label: 'Yönetilen Portföy' },
        { value: 18900, suffix: '+', label: 'Tamamlanan Satış & Kiralama' },
        { value: 124500, suffix: '+', label: 'Aktif İlan' }
    ],
    marquee: [
        'Vista Gayrimenkul',
        'Anadolu Emlak',
        'Marina Yönetim',
        'Nova Portföy',
        'Kent Rehber',
        'Bosphorus Homes',
        'Ege Yönetim',
        'Pera Real Estate'
    ],
    features: {
        title: 'Her şey tek platformda',
        subtitle: 'Emlak yönetiminin tüm ihtiyaçları için tasarlanmış modüler ve güçlü özellikler.',
        items: [
            {
                icon: 'building',
                title: 'Portföy & Mülk Yönetimi',
                text: 'Tüm mülklerinizi tek ekranda görüntüleyin, detaylı kayıtlar tutun ve portföy performansını takip edin.'
            },
            {
                icon: 'file',
                title: 'Kiracı & Sözleşme Takibi',
                text: 'Kiracı bilgileri, sözleşme süreleri ve yenileme tarihlerini otomatik hatırlatmalarla yönetin.'
            },
            {
                icon: 'wallet',
                title: 'Kira Tahsilat & Muhasebe',
                text: 'Kira ödemelerini takip edin, gecikmeleri görün ve finansal raporlarınızı anında oluşturun.'
            },
            {
                icon: 'wrench',
                title: 'Bakım & İş Emri Yönetimi',
                text: 'Bakım taleplerini kaydedin, iş emirleri oluşturun ve çözüm süreçlerini uçtan uca izleyin.'
            },
            {
                icon: 'chart',
                title: 'Raporlama & Analitik',
                text: 'Gelir-gider analizleri, doluluk oranları ve portföy performans raporlarına anında erişin.'
            },
            {
                icon: 'users',
                title: 'Çoklu Kullanıcı & Rol Yönetimi',
                text: 'Ekip üyelerinize rol bazlı erişim tanımlayın, yetkileri merkezi olarak yönetin.'
            },
            {
                icon: 'bell',
                title: 'Bildirim & Hatırlatıcılar',
                text: 'Sözleşme bitişleri, ödeme gecikmeleri ve bakım talepleri için otomatik bildirimler alın.'
            },
            {
                icon: 'smartphone',
                title: 'Mobil Erişim',
                text: 'Her yerden portföyünüze erişin. Responsive arayüz ile tablet ve telefondan yönetim yapın.'
            }
        ]
    },
    how: {
        title: 'Nasıl çalışır?',
        subtitle: 'Üç basit adımda emlak yönetimine başlayın.',
        steps: [
            {
                title: 'Hesap Oluşturun',
                text: '14 gün ücretsiz deneme ile kaydolun. Kredi kartı gerekmez, dakikalar içinde hazırsınız.'
            },
            {
                title: 'Portföyünüzü Ekleyin',
                text: 'Mülklerinizi, kiracılarınızı ve mevcut sözleşmelerinizi sisteme aktarın veya sıfırdan oluşturun.'
            },
            {
                title: 'Yönetmeye Başlayın',
                text: 'Tahsilat, bakım ve raporlama modülleriyle operasyonlarınızı otomatikleştirin.'
            }
        ]
    },
    portfolio: {
        show: true,
        title: 'Yönetilen portföyden örnekler',
        subtitle: 'Emlak modülünüzdeki kayıtlar web sitesinde otomatik olarak listelenir.',
        cta: 'Tüm portföyü gör'
    },
    gallery: {
        show: true,
        title: 'Salify deneyimi',
        subtitle: 'Sahadan, ofisten ve portföyden kareler.'
    },
    team: {
        show: true,
        title: 'Sizi dinleyen ekip',
        subtitle: 'Emlak operasyonlarını bilen bir ekiple çalışın.'
    },
    blog: {
        show: true,
        title: 'Emlak yönetimi gündemi',
        subtitle: 'Sektörden içgörüler, pratik rehberler ve ürün notları.'
    },
    pricing: {
        title: 'Size uygun paketi seçin',
        subtitle: 'İhtiyacınıza göre ölçeklenebilir paketler. İstediğiniz zaman yükseltin.',
        plans: [
            {
                name: 'Başlangıç',
                price: '₺990',
                period: '/ay',
                description: 'Bireysel emlakçılar ve küçük portföyler için.',
                features: [
                    '50 mülke kadar',
                    'Temel mülk yönetimi',
                    'Kiracı & sözleşme takibi',
                    'Temel raporlar',
                    'E-posta desteği',
                    '1 kullanıcı'
                ],
                cta: 'Başla',
                popular: false
            },
            {
                name: 'Profesyonel',
                price: '₺2.490',
                period: '/ay',
                description: 'Büyüyen emlak ofisleri için en popüler seçenek.',
                features: [
                    '200 mülke kadar',
                    'Başlangıç paketindeki her şey',
                    'Gelişmiş raporlama',
                    'Bakım modülü',
                    '5 kullanıcıya kadar',
                    'Öncelikli destek',
                    'API erişimi'
                ],
                cta: 'Başla',
                popular: true
            },
            {
                name: 'Kurumsal',
                price: 'Özel Fiyat',
                period: '',
                description: 'Büyük portföyler ve kurumsal emlak yönetimi için.',
                features: [
                    'Sınırsız mülk',
                    'Profesyonel paketteki her şey',
                    'Özel entegrasyonlar',
                    'Özel hesap yöneticisi',
                    'SLA garantili destek',
                    'On-premise seçeneği'
                ],
                cta: 'İletişime Geç',
                popular: false
            }
        ]
    },
    faq: {
        title: 'Sıkça sorulan sorular',
        subtitle: 'Merak ettiklerinizin cevapları burada.'
    },
    cta: {
        title: 'Hemen başlayın',
        description: "14 gün ücretsiz deneme ile Salify PMS'i keşfedin. Kurulum ve eğitim desteği dahil.",
        primary: 'Ücretsiz Dene',
        secondary: 'Bize Ulaşın'
    },
    contact: {
        title: 'Konuşalım',
        subtitle: 'Demo talebi, sorularınız ve kurumsal teklifler için formu doldurun.',
        email: 'merhaba@salifypms.com',
        phone: '+90 850 000 00 00',
        address: 'İstanbul, Türkiye'
    },
    footer: {
        description: 'Salify Şirketinin emlak yönetim yazılımı. Mülk, kiracı ve tahsilat süreçlerini tek panelde birleştirir.',
        copyright: '© 2026 Salify. Tüm hakları saklıdır.',
        credit: 'Salify PMS, Salify Şirketi için Open Crafter ekibi tarafından geliştirilmiştir.'
    }
};

const moduleVisibility = {
    dashboard: true,
    settings: true,
    institution: false,
    invoice: false,
    branches: false,
    bankAccounts: false,
    departments: false,
    photos: true,
    sliders: true,
    gallery: true,
    pages: true,
    emlak: true,
    projects: false,
    partners: true,
    faqs: true,
    blogs: true,
    team: true,
    cookiePolicy: false,
    googleTranslate: false,
    socialFeeds: false,
    instagramFeed: false,
    facebookFeed: false,
    forms: true,
    messages: true,
    hrApplications: false,
    newsletter: true,
    users: true,
    superadmin: true,
    langModule: true,
    systemSettings: true,
    activityLogs: true,
    roles: true,
    mailSignature: false,
    landing: true
};

const faqs = [
    {
        q: 'Ücretsiz deneme süresi ne kadar?',
        a: '14 gün boyunca tüm Profesyonel paket özelliklerini ücretsiz deneyebilirsiniz. Kredi kartı bilgisi gerekmez.'
    },
    {
        q: 'Paketler arasında geçiş yapabilir miyim?',
        a: 'Evet, istediğiniz zaman paketinizi yükseltebilir veya düşürebilirsiniz. Değişiklik bir sonraki fatura döneminde geçerli olur.'
    },
    {
        q: 'Verilerim güvende mi?',
        a: 'Tüm verileriniz SSL şifrelemesi ile korunur ve düzenli yedeklenir. KVKK uyumlu altyapı kullanıyoruz.'
    },
    {
        q: 'Mevcut verilerimi aktarabilir miyim?',
        a: 'Excel ve CSV formatında toplu veri aktarımı desteklenmektedir. Kurumsal paketlerde ücretsiz migrasyon desteği sunuyoruz.'
    },
    {
        q: 'Hangi entegrasyonlar mevcut?',
        a: 'Muhasebe yazılımları, e-fatura sistemleri ve banka entegrasyonları Profesyonel ve Kurumsal paketlerde kullanılabilir.'
    },
    {
        q: 'Destek nasıl sağlanıyor?',
        a: 'E-posta, canlı sohbet ve telefon desteği sunuyoruz. Kurumsal müşterilerimize özel hesap yöneticisi atanır.'
    }
];

const properties = [
    {
        title: 'Deniz Manzaralı Rezidans',
        location: 'İstanbul, Beşiktaş',
        price: '₺12.500.000',
        property_type: 'satilik',
        rooms: '3+1',
        bathrooms: 2,
        floor: 8,
        area_m2: 165,
        heating: 'merkezi',
        furnished: false,
        status_label: 'tamamlandi',
        features: ['Otopark', 'Güvenlik', 'Asansör', 'Spor Salonu'],
        is_featured: true,
        image: img('property-1.jpg'),
        description: '<p>Boğaz manzarasına açılan geniş teras, akıllı ev sistemi ve site içi sosyal olanaklarla premium bir yaşam.</p>'
    },
    {
        title: 'Bahçeli Modern Villa',
        location: 'İzmir, Çeşme',
        price: '₺24.900.000',
        property_type: 'satilik',
        rooms: '4+1',
        bathrooms: 3,
        floor: 2,
        area_m2: 320,
        heating: 'dogalgaz',
        furnished: true,
        status_label: 'tamamlandi',
        features: ['Özel Havuz', 'Bahçe', 'Otopark', 'Akıllı Ev'],
        is_featured: true,
        image: img('property-2.jpg'),
        description: '<p>Doğayla iç içe, özel havuzlu ve geniş bahçeli modern mimari. Eşyalı teslim seçeneği mevcuttur.</p>'
    },
    {
        title: 'Merkezde Kiralık Daire',
        location: 'Ankara, Çankaya',
        price: '₺28.000',
        property_type: 'kiralik',
        rooms: '2+1',
        bathrooms: 1,
        floor: 3,
        area_m2: 95,
        heating: 'dogalgaz',
        furnished: false,
        status_label: 'teslim',
        features: ['Asansör', 'Otopark', 'Yakın Ulaşım'],
        is_featured: false,
        image: img('property-3.jpg'),
        description: '<p>İş merkezlerine ve metroya yürüme mesafesinde, ferah ve aydınlık kiralık daire.</p>'
    },
    {
        title: 'Marina Konutları',
        location: 'Muğla, Bodrum',
        price: '₺18.750.000',
        property_type: 'satilik',
        rooms: '3+2',
        bathrooms: 2,
        floor: 5,
        area_m2: 210,
        heating: 'klima',
        furnished: true,
        status_label: 'yeni',
        features: ['Deniz Manzarası', 'Marina', 'Güvenlik', 'Plaj'],
        is_featured: true,
        image: img('property-4.jpg'),
        description: '<p>Marina yaşamının kalbinde, geniş balkonlu ve tam donanımlı rezidans daireleri.</p>'
    },
    {
        title: 'Butik Ofis Katı',
        location: 'İstanbul, Levent',
        price: '₺65.000',
        property_type: 'kiralik',
        rooms: '3+1',
        bathrooms: 2,
        floor: 12,
        area_m2: 180,
        heating: 'merkezi',
        furnished: true,
        status_label: 'teslim',
        features: ['Otopark', 'Resepsiyon', 'Toplantı Odası', '7/24 Güvenlik'],
        is_featured: false,
        image: img('property-5.jpg'),
        description: '<p>Prestijli iş bölgesinde, teknik altyapısı hazır ve esnek kullanıma uygun butik ofis katı.</p>'
    },
    {
        title: 'Şehir Manzaralı Çatı Dubleksi',
        location: 'İstanbul, Şişli',
        price: '₺9.850.000',
        property_type: 'satilik',
        rooms: '2+1',
        bathrooms: 2,
        floor: 12,
        area_m2: 140,
        heating: 'merkezi',
        furnished: false,
        status_label: 'tamamlandi',
        features: ['Teras', 'Panoramik Manzara', 'Asansör', 'Otopark'],
        is_featured: true,
        image: img('property-6.jpg'),
        description: '<p>Şehrin siluetine hâkim geniş teraslı dubleks. Modern mutfak ve özel iç tasarım detayları.</p>'
    }
];

const partners = [
    'Vista Gayrimenkul',
    'Anadolu Emlak',
    'Marina Yönetim',
    'Nova Portföy',
    'Kent Rehber',
    'Bosphorus Homes',
    'Ege Yönetim',
    'Pera Real Estate'
];

const blogs = [
    {
        title: '2026 kira tahsilatında otomasyonun yükselişi',
        excerpt: 'Manuel takip yerine otomatik hatırlatmalar ve tek tıkla mutabakat ile nakit akışınızı nasıl güçlendirebilirsiniz?',
        content: '<p>Kira tahsilatı, emlak yönetiminin en kritik ve en çok zaman alan süreçlerinden biri. Otomasyon; hatırlatma, eşleştirme ve raporlama adımlarını tek akışta birleştirir.</p><p>Salify PMS ile gecikmeleri anında görün, kiracıya nazik hatırlatmalar gönderin ve finans ekibinize haftalık raporları otomatik iletin.</p>',
        author: 'Elif Demir',
        image: img('blog-1.jpg'),
        reading_time: 6,
        tags: ['Tahsilat', 'Otomasyon', 'Finans']
    },
    {
        title: 'Sözleşme yenilemede 5 kritik kontrol',
        excerpt: 'Yenileme dönemi yaklaşırken hukuki riskleri azaltmak ve kiracı memnuniyetini korumak için pratik bir kontrol listesi.',
        content: '<p>Sözleşme yenileme süreci yalnızca tarih güncellemesi değildir. Kira artış oranı, depozito, tadilat durumu ve sigorta gibi başlıklar birlikte değerlendirilmelidir.</p><p>Salify PMS üzerinde yenileme tarihlerini otomatik hatırlatmaya alın, belgeleri tek yerde saklayın ve tarafları süreçten haberdar edin.</p>',
        author: 'Mert Kaya',
        image: img('blog-2.jpg'),
        reading_time: 5,
        tags: ['Sözleşme', 'Uyum', 'Süreç']
    },
    {
        title: 'Akıllı bina yönetiminde veri odaklı bakım',
        excerpt: 'Bakım taleplerini reaktif olmaktan çıkarıp öngörülebilir hale getirmenin yolları ve maliyet etkisi.',
        content: '<p>Bakım ve iş emri yönetimi, portföy memnuniyetini doğrudan etkiler. Tekrarlayan arızaları analiz ederek kök nedene inmek, maliyetleri ciddi biçimde düşürür.</p><p>Salify PMS ile iş emirlerini önceliklendirin, çözüm sürelerini ölçün ve tedarikçi performansını raporlayın.</p>',
        author: 'Zeynep Arslan',
        image: img('blog-3.jpg'),
        reading_time: 7,
        tags: ['Bakım', 'Veri', 'Operasyon']
    }
];

const team = [
    {
        name: 'Selin Yılmaz',
        position: 'Kurucu & CEO',
        photo: img('team-1.jpg'),
        bio: 'Emlak ve proptech alanında 12 yıllık deneyim. Salify vizyonunu ve ürün stratejisini yönetiyor.',
        email: 'selin@salifypms.com',
        phone: '+90 532 000 00 01'
    },
    {
        name: 'Emre Aydın',
        position: 'Ürün Direktörü',
        photo: img('team-2.jpg'),
        bio: 'Kullanıcı odaklı ürün tasarımı ve veri analitiği ile panel deneyimini şekillendiriyor.',
        email: 'emre@salifypms.com',
        phone: '+90 532 000 00 02'
    },
    {
        name: 'Derya Şahin',
        position: 'Müşteri Başarı Lideri',
        photo: img('team-4.jpg'),
        bio: 'Emlak yönetim firmalarının dijital dönüşüm yolculuğuna eşlik eden ekip lideri.',
        email: 'derya@salifypms.com',
        phone: '+90 532 000 00 03'
    },
    {
        name: 'Can Öztürk',
        position: 'Yazılım Mimarı',
        photo: img('team-3.jpg'),
        bio: 'Ölçeklenebilir altyapı, entegrasyonlar ve veri güvenliği konularında çözüm üretiyor.',
        email: 'can@salifypms.com',
        phone: '+90 532 000 00 04'
    }
];

const gallery = [
    { image: img('gallery-1.jpg'), title: 'Örnek daire iç mekânı', description: 'Portföy sunumları için hazır görsel deneyimi.' },
    { image: img('gallery-2.jpg'), title: 'Ekip çalışması', description: 'Operasyon ve müşteri başarı ekipleri bir arada.' },
    { image: img('gallery-3.jpg'), title: 'Anahtar teslim', description: 'Sözleşme ve teslim süreçleri tek panelde.' },
    { image: img('gallery-4.jpg'), title: 'Kurumsal ofisler', description: 'Büyük portföyler için ölçeklenebilir yönetim.' },
    { image: img('gallery-5.jpg'), title: 'Modern yaşam alanı', description: 'Mülk tanıtımında güçlü görsel deneyim.' },
    { image: img('gallery-6.jpg'), title: 'Tasarım detayları', description: 'Portföyünüzü öne çıkaran içerik yönetimi.' }
];

const truncateAll = async (connection) => {
    const [tables] = await connection.query('SHOW TABLES');
    const names = tables.map((row) => Object.values(row)[0]);
    await connection.query('SET FOREIGN_KEY_CHECKS = 0');
    for (const name of names) {
        await connection.query(`TRUNCATE TABLE \`${name}\``);
    }
    await connection.query('SET FOREIGN_KEY_CHECKS = 1');
    return names;
};

const insertSetting = async (connection, key, value, group = 'general') => {
    await connection.query(
        `INSERT INTO site_settings (key_name, key_value, group_name) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE key_value = VALUES(key_value), group_name = VALUES(group_name)`,
        [key, typeof value === 'string' ? value : JSON.stringify(value), group]
    );
};

const run = async () => {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT) || 3306,
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'cork_admin',
        multipleStatements: true,
        charset: 'utf8mb4'
    });

    try {
        const tables = await truncateAll(connection);
        console.log(`Temizlenen tablo sayisi: ${tables.length}`);

        const passwordHash = bcrypt.hashSync(ADMIN_PASSWORD, 10);

        await connection.query(
            `INSERT INTO roles (id, name, is_system, description) VALUES
             (1, 'Super Admin', 1, 'Tam sistem yonetimi'),
             (2, 'Editor', 0, 'Icerik editoru')`
        );

        const modules = [
            'dashboard', 'settings', 'content', 'media', 'messages', 'users', 'roles',
            'emlak', 'projects', 'partners', 'faqs', 'blogs', 'team',
            'cookiePolicy', 'googleTranslate', 'instagramFeed', 'facebookFeed', 'landing'
        ];
        for (const moduleName of modules) {
            await connection.query(
                `INSERT INTO permissions
                 (role_id, module, can_view, can_add, can_edit, can_delete, can_publish, can_sort, can_export)
                 VALUES (1, ?, 1, 1, 1, 1, 1, 1, 1)`,
                [moduleName]
            );
        }
        for (const moduleName of ['dashboard', 'content', 'media', 'messages', 'emlak', 'faqs', 'blogs', 'team', 'partners', 'landing']) {
            await connection.query(
                `INSERT INTO permissions
                 (role_id, module, can_view, can_add, can_edit, can_delete, can_publish, can_sort, can_export)
                 VALUES (2, ?, 1, 1, 1, 0, 1, 1, 0)`,
                [moduleName]
            );
        }

        await connection.query(
            `INSERT INTO languages (id, code, name, flag, is_default, status, sort_order) VALUES
             (1, 'tr', 'Türkçe', '🇹🇷', 1, 1, 1),
             (2, 'en', 'English', '🇬🇧', 0, 1, 2)`
        );

        await connection.query(
            `INSERT INTO users (id, role_id, first_name, last_name, username, email, phone, password_hash, status)
             VALUES (1, 1, 'Salify', 'Admin', ?, 'admin@salifypms.com', '+90 850 000 00 00', ?, 1)`,
            [ADMIN_USERNAME, passwordHash]
        );

        const generalSettings = {
            site_title: 'Salify PMS — Emlak Yönetim Yazılımı',
            site_description: 'Salify PMS ile mülk, kiracı, sözleşme ve tahsilat yönetimini tek panelden yapın. Emlak ofisleri ve portföy sahipleri için modern emlak yönetim yazılımı.',
            site_slogan: 'Emlak yönetiminde yeni nesil dijital deneyim',
            keywords: 'emlak yönetimi, pms, kira takibi, portföy yönetimi, salify',
            default_language: 'tr',
            maintenance_mode: '0',
            google_indexing: '1',
            copyright_text: '© 2026 Salify. Tüm hakları saklıdır.',
            theme_primary_color: '#6366f1',
            theme_secondary_color: '#06b6d4',
            font_family: 'Plus Jakarta Sans',
            logo_light: '',
            logo_dark: '',
            favicon: '',
            site_languages: JSON.stringify([
                { code: 'tr', name: 'Türkçe', flag: '🇹🇷', isMain: true, active: true },
                { code: 'en', name: 'English', flag: '🇬🇧', isMain: false, active: true }
            ]),
            module_visibility: JSON.stringify(moduleVisibility)
        };
        for (const [key, value] of Object.entries(generalSettings)) {
            await insertSetting(connection, key, value, 'general');
        }

        await insertSetting(connection, 'landing_content', landing, 'content');

        await connection.query(
            `INSERT INTO social_media (platform, url, sort_order, status) VALUES
             ('instagram', 'https://instagram.com/salifypms', 1, 1),
             ('linkedin', 'https://linkedin.com/company/salifypms', 2, 1),
             ('x', 'https://x.com/salifypms', 3, 1)`
        );

        await connection.query(
            `INSERT INTO form_settings (form_name, form_code, to_email, sender_name, status) VALUES
             ('İletişim Formu', 'contact_form', 'merhaba@salifypms.com', 'Salify PMS', 1),
             ('Demo Talebi', 'demo_form', 'merhaba@salifypms.com', 'Salify PMS', 1),
             ('E-Bülten', 'newsletter_form', 'merhaba@salifypms.com', 'Salify PMS', 1)`
        );

        for (let i = 0; i < faqs.length; i += 1) {
            const item = faqs[i];
            await connection.query(
                `INSERT INTO faqs (title, active, sort_order, translations, extra)
                 VALUES (?, 1, ?, ?, ?)`,
                [
                    item.q,
                    i + 1,
                    JSON.stringify({
                        tr: { title: item.q, answer: item.a },
                        en: { title: item.q, answer: item.a }
                    }),
                    JSON.stringify({ category: 'Genel' })
                ]
            );
        }

        for (let i = 0; i < properties.length; i += 1) {
            const item = properties[i];
            const extra = {
                property_type: item.property_type,
                price: item.price,
                location: item.location,
                rooms: item.rooms,
                bathrooms: item.bathrooms,
                floor: item.floor,
                area_m2: item.area_m2,
                heating: item.heating,
                furnished: item.furnished,
                status_label: item.status_label,
                features: item.features,
                is_featured: item.is_featured,
                gallery: []
            };
            await connection.query(
                `INSERT INTO emlak (title, image, active, sort_order, translations, extra)
                 VALUES (?, ?, 1, ?, ?, ?)`,
                [
                    item.title,
                    item.image,
                    i + 1,
                    JSON.stringify({
                        tr: { title: item.title, location: item.location, description: item.description },
                        en: { title: item.title, location: item.location, description: item.description }
                    }),
                    JSON.stringify(extra)
                ]
            );
        }

        const projects = [
            {
                title: 'Salify Dijital Dönüşüm Programı',
                category: 'Danışmanlık',
                location: 'İstanbul',
                progress: 78,
                budget: '₺1.200.000',
                status_label: 'insaat',
                description: '<p>Emlak ofisleri için uçtan uca dijital dönüşüm ve süreç otomasyonu.</p>'
            },
            {
                title: 'Marina Portföy Entegrasyonu',
                category: 'Entegrasyon',
                location: 'Bodrum',
                progress: 100,
                budget: '₺850.000',
                status_label: 'tamamlandi',
                description: '<p>Muhasebe ve banka entegrasyonlarıyla uçtan uca tahsilat otomasyonu.</p>'
            }
        ];
        for (let i = 0; i < projects.length; i += 1) {
            const item = projects[i];
            await connection.query(
                `INSERT INTO projects (title, image, active, sort_order, translations, extra)
                 VALUES (?, NULL, 1, ?, ?, ?)`,
                [
                    item.title,
                    i + 1,
                    JSON.stringify({ tr: { title: item.title, description: item.description } }),
                    JSON.stringify({
                        category: item.category,
                        location: item.location,
                        progress: item.progress,
                        budget: item.budget,
                        status_label: item.status_label
                    })
                ]
            );
        }

        for (let i = 0; i < partners.length; i += 1) {
            await connection.query(
                `INSERT INTO partners (title, image, active, sort_order, translations, extra)
                 VALUES (?, NULL, 1, ?, ?, ?)`,
                [
                    partners[i],
                    i + 1,
                    JSON.stringify({ tr: { title: partners[i], description: 'Salify çözüm ortağı' } }),
                    JSON.stringify({ category: 'cozum', rating: 5, website: 'https://salifypms.com' })
                ]
            );
        }

        for (let i = 0; i < blogs.length; i += 1) {
            const item = blogs[i];
            await connection.query(
                `INSERT INTO blogs (title, image, active, sort_order, translations, extra)
                 VALUES (?, ?, 1, ?, ?, ?)`,
                [
                    item.title,
                    item.image,
                    i + 1,
                    JSON.stringify({
                        tr: { title: item.title, excerpt: item.excerpt, content: item.content },
                        en: { title: item.title, excerpt: item.excerpt, content: item.content }
                    }),
                    JSON.stringify({
                        author: item.author,
                        published_at: `2026-0${(i % 9) + 1}-1${i + 2}`,
                        reading_time: item.reading_time,
                        tags: item.tags,
                        is_featured: i === 0
                    })
                ]
            );
        }

        for (let i = 0; i < team.length; i += 1) {
            const item = team[i];
            await connection.query(
                `INSERT INTO team (title, image, active, sort_order, translations, extra)
                 VALUES (?, ?, 1, ?, ?, ?)`,
                [
                    item.name,
                    item.photo,
                    i + 1,
                    JSON.stringify({
                        tr: { title: item.name, position: item.position, bio: item.bio },
                        en: { title: item.name, position: item.position, bio: item.bio }
                    }),
                    JSON.stringify({
                        email: item.email,
                        phone: item.phone,
                        rating: 5,
                        is_featured: i < 3
                    })
                ]
            );
        }

        for (let i = 0; i < gallery.length; i += 1) {
            const item = gallery[i];
            await connection.query(
                `INSERT INTO gallery_photos (image, title, description, sort_order, status)
                 VALUES (?, ?, ?, ?, 1)`,
                [item.image, item.title, item.description, i + 1]
            );
        }

        await connection.query(
            `INSERT INTO sliders (type, title, subtitle, description, web_image, link_url, link_title, sort_order, status)
             VALUES
             ('slider', 'Emlak yönetiminde yeni nesil', 'Salify PMS', 'Portföyünüzü büyütün, operasyonel yükünüzü azaltın.', ?, '#ozellikler', 'Keşfet', 1, 1),
             ('slider', 'Tahsilat ve bakım tek panelde', 'Daha az manuel iş', 'Otomatik hatırlatmalar ve raporlarla kontrol sizde.', ?, '#paketler', 'Paketler', 2, 1)`,
            [img('property-1.jpg'), img('property-4.jpg')]
        );

        await connection.query(
            `INSERT INTO pages (id, category_id, slug, cover_image, sort_order, status) VALUES
             (1, NULL, 'hakkimizda', NULL, 1, 1)`
        );
        await connection.query(
            `INSERT INTO content_translations
             (rel_type, rel_id, lang_code, title, short_title, summary, content, seo_title, seo_description, seo_keywords)
             VALUES ('page', 1, 'tr', 'Hakkımızda', 'Hakkımızda',
                     'Salify PMS, emlak yönetimini tek panelde birleştiren modern bir platformdur.',
                     '<p>Salify PMS; mülk, kiracı, sözleşme ve tahsilat süreçlerini tek panelde birleştirir. Emlak ofisleri ve portföy sahiplerinin operasyonel yükünü azaltmayı hedefler.</p>',
                     'Hakkımızda | Salify PMS', 'Salify PMS hakkında', 'salify, emlak, pms')`
        );

        console.log('Veritabani basariyla sifirlandi ve Salify içerigi yuklendi.');
        console.log(`Panel girisi -> kullanici: ${ADMIN_USERNAME} | sifre: ${ADMIN_PASSWORD}`);
    } finally {
        await connection.end();
    }
};

run().catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
});
