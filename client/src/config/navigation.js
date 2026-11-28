import {
    LayoutDashboard,
    Settings,
    Building2,
    FileText,
    Image,
    Camera,
    Mail,
    Shield,
    Users,
    Receipt,
    MapPin,
    Landmark,
    Layers,
    SlidersHorizontal,
    Images,
    Globe,
    Server,
    ScrollText,
    PenTool,
    Building,
    FolderKanban,
    Handshake,
    MessageCircleQuestion,
    Newspaper,
    UsersRound,
    Cookie,
    Languages,
    Share2,
    Inbox,
    UserCog
} from 'lucide-react';

export const navigation = [
    { key: 'dashboard', path: '/admin/dashboard', module: 'dashboard', desc: 'Genel bakış ve istatistikler', icon: LayoutDashboard },
    { key: 'settings', path: '/admin/settings', module: 'settings', desc: 'Site bilgileri, tema ve logolar', icon: Settings },
    {
        key: 'institution',
        module: 'settings',
        desc: 'Kurumsal kayıtların yönetimi',
        icon: Building2,
        children: [
            { key: 'invoice', path: '/admin/kurum/fatura', module: 'settings', desc: 'Fatura bilgi alanları', icon: Receipt },
            { key: 'branches', path: '/admin/kurum/subeler', module: 'settings', desc: 'Şube ekleme ve düzenleme', icon: MapPin },
            { key: 'bankAccounts', path: '/admin/kurum/banka-hesaplari', module: 'settings', desc: 'Banka hesap kayıtları', icon: Landmark },
            { key: 'departments', path: '/admin/kurum/departmanlar', module: 'settings', desc: 'Departman tanımları', icon: Layers }
        ]
    },
    {
        key: 'photos',
        module: 'media',
        desc: 'Slider ve galeri yönetimi',
        icon: Camera,
        children: [
            { key: 'sliders', path: '/admin/sliders', module: 'media', desc: 'Ana sayfa slider bileşenleri', icon: SlidersHorizontal },
            { key: 'gallery', path: '/admin/gallery', module: 'media', desc: 'Fotoğraf albümleri', icon: Images }
        ]
    },
    { key: 'pages', path: '/admin/pages', module: 'pages', desc: 'Sayfa yönetimi ve içerik düzenleme', icon: FileText },
    { key: 'emlak', path: '/admin/moduller/emlak', module: 'emlak', desc: 'Emlak ilanları yönetimi', icon: Building },
    { key: 'projects', path: '/admin/moduller/projeler', module: 'projects', desc: 'Proje tanıtımları', icon: FolderKanban },
    { key: 'partners', path: '/admin/moduller/cozum-ortaklari', module: 'partners', desc: 'Çözüm ortaklarımız', icon: Handshake },
    { key: 'faqs', path: '/admin/moduller/sss', module: 'faqs', desc: 'Sıkça sorulan sorular', icon: MessageCircleQuestion },
    { key: 'blogs', path: '/admin/moduller/blog', module: 'blogs', desc: 'Blog ve haber yazıları', icon: Newspaper },
    { key: 'team', path: '/admin/moduller/ekip', module: 'team', desc: 'Ekip ve kadro üyeleri', icon: UsersRound },
    { key: 'cookiePolicy', path: '/admin/moduller/cerez-aydinlatma', module: 'cookiePolicy', desc: 'Çerez aydınlatma metni', icon: Cookie },
    { key: 'googleTranslate', path: '/admin/moduller/google-ceviri', module: 'googleTranslate', desc: 'Google çeviri widget\'ı', icon: Languages },
    { key: 'socialFeeds', path: '/admin/moduller/sosyal-medya-feed', module: 'instagramFeed', desc: 'Instagram ve Facebook feed entegrasyonu', icon: Share2 },
    { key: 'forms', path: '/admin/forms', module: 'messages', desc: 'Form talepleri ve mesajlar', icon: Mail },
    {
        key: 'messages',
        module: 'messages',
        desc: 'İK başvuruları ve e-bülten aboneleri',
        icon: Inbox,
        children: [
            { key: 'hrApplications', path: '/admin/messages/hr', module: 'messages', desc: 'İK ve kariyer başvuruları', icon: UserCog },
            { key: 'newsletter', path: '/admin/messages/newsletter', module: 'messages', desc: 'E-bülten abone listesi', icon: Mail }
        ]
    },
    { key: 'users', path: '/admin/users', module: 'users', desc: 'Kullanıcı hesapları ve roller', icon: UserCog },
    {
        key: 'superadmin',
        module: 'settings',
        desc: 'Yüksek seviye yönetim araçları',
        icon: Shield,
        children: [
            { key: 'langModule', path: '/admin/dil-modul-sihirbazi', module: 'settings', desc: 'Dil ve modül yapılandırması', icon: Globe },
            { key: 'systemSettings', path: '/admin/sistem-ayarlari', module: 'settings', desc: 'Sunucu ve sistem tercihleri', icon: Server },
            { key: 'activityLogs', path: '/admin/islem-kayitlari', module: 'settings', desc: 'Kullanıcı işlem geçmişi', icon: ScrollText }
        ]
    },
    { key: 'roles', path: '/admin/roles', module: 'roles', desc: 'Rol tanımları ve yetkiler', icon: Users },
    { key: 'mailSignature', path: '/admin/mail-imza', module: 'settings', desc: 'Kişiye özel mail imzası', icon: PenTool }
];

export const isModuleVisible = (visibility = {}, key) => visibility[key] !== false;