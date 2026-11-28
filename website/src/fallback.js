export const fallbackData = {
  settings: {
    site_title: 'Salify PMS',
    site_description:
      'Kiracı, sözleşme, tahsilat ve bakım süreçlerinizi tek panelden yönetin. Salify PMS ile portföyünüzü büyütün, operasyonel yükünüzü azaltın.',
    site_slogan: 'Emlak Yönetim Yazılımı',
    theme_primary_color: '#6366f1',
    theme_secondary_color: '#06b6d4',
    font_family: 'Plus Jakarta Sans'
  },
  landing: {
    brand: { name: 'Salify', suffix: 'PMS', tagline: 'Emlak Yönetim Yazılımı' },
    hero: {
      badge: 'Emlak yönetiminde yeni nesil',
      title: 'Emlak Yönetimini',
      titleAccent: 'Kolaylaştırın',
      description:
        'Kiracı, sözleşme, tahsilat ve bakım süreçlerinizi tek panelden yönetin. Salify PMS ile portföyünüzü büyütün, operasyonel yükünüzü azaltın.',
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
      subtitle:
        'Emlak yönetiminin tüm ihtiyaçları için tasarlanmış modüler ve güçlü özellikler.',
      items: [
        { icon: 'building', title: 'Portföy & Mülk Yönetimi', text: 'Tüm mülklerinizi tek ekranda görüntüleyin, detaylı kayıtlar tutun ve portföy performansını takip edin.' },
        { icon: 'file', title: 'Kiracı & Sözleşme Takibi', text: 'Kiracı bilgileri, sözleşme süreleri ve yenileme tarihlerini otomatik hatırlatmalarla yönetin.' },
        { icon: 'wallet', title: 'Kira Tahsilat & Muhasebe', text: 'Kira ödemelerini takip edin, gecikmeleri görün ve finansal raporlarınızı anında oluşturun.' },
        { icon: 'wrench', title: 'Bakım & İş Emri Yönetimi', text: 'Bakım taleplerini kaydedin, iş emirleri oluşturun ve çözüm süreçlerini uçtan uca izleyin.' },
        { icon: 'chart', title: 'Raporlama & Analitik', text: 'Gelir-gider analizleri, doluluk oranları ve portföy performans raporlarına anında erişin.' },
        { icon: 'users', title: 'Çoklu Kullanıcı & Rol Yönetimi', text: 'Ekip üyelerinize rol bazlı erişim tanımlayın, yetkileri merkezi olarak yönetin.' },
        { icon: 'bell', title: 'Bildirim & Hatırlatıcılar', text: 'Sözleşme bitişleri, ödeme gecikmeleri ve bakım talepleri için otomatik bildirimler alın.' },
        { icon: 'smartphone', title: 'Mobil Erişim', text: 'Her yerden portföyünüze erişin. Responsive arayüz ile tablet ve telefondan yönetim yapın.' }
      ]
    },
    how: {
      title: 'Nasıl çalışır?',
      subtitle: 'Üç basit adımda emlak yönetimine başlayın.',
      steps: [
        { title: 'Hesap Oluşturun', text: '14 gün ücretsiz deneme ile kaydolun. Kredi kartı gerekmez, dakikalar içinde hazırsınız.' },
        { title: 'Portföyünüzü Ekleyin', text: 'Mülklerinizi, kiracılarınızı ve mevcut sözleşmelerinizi sisteme aktarın veya sıfırdan oluşturun.' },
        { title: 'Yönetmeye Başlayın', text: 'Tahsilat, bakım ve raporlama modülleriyle operasyonlarınızı otomatikleştirin.' }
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
          features: ['50 mülke kadar', 'Temel mülk yönetimi', 'Kiracı & sözleşme takibi', 'Temel raporlar', 'E-posta desteği', '1 kullanıcı'],
          cta: 'Başla',
          popular: false
        },
        {
          name: 'Profesyonel',
          price: '₺2.490',
          period: '/ay',
          description: 'Büyüyen emlak ofisleri için en popüler seçenek.',
          features: ['200 mülke kadar', 'Başlangıç paketindeki her şey', 'Gelişmiş raporlama', 'Bakım modülü', '5 kullanıcıya kadar', 'Öncelikli destek', 'API erişimi'],
          cta: 'Başla',
          popular: true
        },
        {
          name: 'Kurumsal',
          price: 'Özel Fiyat',
          period: '',
          description: 'Büyük portföyler ve kurumsal emlak yönetimi için.',
          features: ['Sınırsız mülk', 'Profesyonel paketteki her şey', 'Özel entegrasyonlar', 'Özel hesap yöneticisi', 'SLA garantili destek', 'On-premise seçeneği'],
          cta: 'İletişime Geç',
          popular: false
        }
      ]
    },
    faq: { title: 'Sıkça sorulan sorular', subtitle: 'Merak ettiklerinizin cevapları burada.' },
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
      description:
        'Salify Şirketinin emlak yönetim yazılımı. Mülk, kiracı ve tahsilat süreçlerini tek panelde birleştirir.',
      copyright: '© 2026 Salify. Tüm hakları saklıdır.',
      credit: 'Salify PMS, Salify Şirketi için Open Crafter ekibi tarafından geliştirilmiştir.'
    }
  },
  social: [
    { platform: 'instagram', url: 'https://instagram.com/salifypms' },
    { platform: 'linkedin', url: 'https://linkedin.com/company/salifypms' },
    { platform: 'x', url: 'https://x.com/salifypms' }
  ],
  sliders: [],
  gallery: [
    { id: 1, image: '/uploads/salify/gallery-1.jpg', title: 'Örnek daire iç mekânı' },
    { id: 2, image: '/uploads/salify/gallery-2.jpg', title: 'Ekip çalışması' },
    { id: 3, image: '/uploads/salify/gallery-3.jpg', title: 'Anahtar teslim' },
    { id: 4, image: '/uploads/salify/gallery-4.jpg', title: 'Kurumsal ofisler' },
    { id: 5, image: '/uploads/salify/gallery-5.jpg', title: 'Modern yaşam alanı' },
    { id: 6, image: '/uploads/salify/gallery-6.jpg', title: 'Tasarım detayları' }
  ],
  properties: [
    { id: 1, title: 'Deniz Manzaralı Rezidans', image: '/uploads/salify/property-1.jpg', price: '₺12.500.000', location: 'İstanbul, Beşiktaş', property_type: 'satilik', rooms: '3+1', bathrooms: 2, area_m2: 165, status_label: 'tamamlandi', is_featured: true },
    { id: 2, title: 'Bahçeli Modern Villa', image: '/uploads/salify/property-2.jpg', price: '₺24.900.000', location: 'İzmir, Çeşme', property_type: 'satilik', rooms: '4+1', bathrooms: 3, area_m2: 320, status_label: 'tamamlandi', is_featured: true },
    { id: 3, title: 'Merkezde Kiralık Daire', image: '/uploads/salify/property-3.jpg', price: '₺28.000', location: 'Ankara, Çankaya', property_type: 'kiralik', rooms: '2+1', bathrooms: 1, area_m2: 95, status_label: 'teslim', is_featured: false },
    { id: 4, title: 'Marina Konutları', image: '/uploads/salify/property-4.jpg', price: '₺18.750.000', location: 'Muğla, Bodrum', property_type: 'satilik', rooms: '3+2', bathrooms: 2, area_m2: 210, status_label: 'yeni', is_featured: true },
    { id: 5, title: 'Butik Ofis Katı', image: '/uploads/salify/property-5.jpg', price: '₺65.000', location: 'İstanbul, Levent', property_type: 'kiralik', rooms: '3+1', bathrooms: 2, area_m2: 180, status_label: 'teslim', is_featured: false },
    { id: 6, title: 'Şehir Manzaralı Çatı Dubleksi', image: '/uploads/salify/property-6.jpg', price: '₺9.850.000', location: 'İstanbul, Şişli', property_type: 'satilik', rooms: '2+1', bathrooms: 2, area_m2: 140, status_label: 'tamamlandi', is_featured: true }
  ],
  blogs: [
    { id: 1, title: '2026 kira tahsilatında otomasyonun yükselişi', excerpt: 'Manuel takip yerine otomatik hatırlatmalar ve tek tıkla mutabakat ile nakit akışınızı nasıl güçlendirebilirsiniz?', image: '/uploads/salify/blog-1.jpg', author: 'Elif Demir', reading_time: 6, published_at: '2026-01-12T00:00:00.000Z', tags: ['Tahsilat', 'Otomasyon'] },
    { id: 2, title: 'Sözleşme yenilemede 5 kritik kontrol', excerpt: 'Yenileme dönemi yaklaşırken hukuki riskleri azaltmak ve kiracı memnuniyetini korumak için pratik bir kontrol listesi.', image: '/uploads/salify/blog-2.jpg', author: 'Mert Kaya', reading_time: 5, published_at: '2026-02-13T00:00:00.000Z', tags: ['Sözleşme', 'Uyum'] },
    { id: 3, title: 'Akıllı bina yönetiminde veri odaklı bakım', excerpt: 'Bakım taleplerini reaktif olmaktan çıkarıp öngörülebilir hale getirmenin yolları ve maliyet etkisi.', image: '/uploads/salify/blog-3.jpg', author: 'Zeynep Arslan', reading_time: 7, published_at: '2026-03-14T00:00:00.000Z', tags: ['Bakım', 'Veri'] }
  ],
  team: [
    { id: 1, name: 'Selin Yılmaz', position: 'Kurucu & CEO', photo: '/uploads/salify/team-1.jpg', bio: 'Emlak ve proptech alanında 12 yıllık deneyim. Salify vizyonunu ve ürün stratejisini yönetiyor.' },
    { id: 2, name: 'Emre Aydın', position: 'Ürün Direktörü', photo: '/uploads/salify/team-2.jpg', bio: 'Kullanıcı odaklı ürün tasarımı ve veri analitiği ile panel deneyimini şekillendiriyor.' },
    { id: 3, name: 'Derya Şahin', position: 'Müşteri Başarı Lideri', photo: '/uploads/salify/team-4.jpg', bio: 'Emlak yönetim firmalarının dijital dönüşüm yolculuğuna eşlik eden ekip lideri.' },
    { id: 4, name: 'Can Öztürk', position: 'Yazılım Mimarı', photo: '/uploads/salify/team-3.jpg', bio: 'Ölçeklenebilir altyapı, entegrasyonlar ve veri güvenliği konularında çözüm üretiyor.' }
  ],
  faqs: [
    { id: 1, question: 'Ücretsiz deneme süresi ne kadar?', answer: '14 gün boyunca tüm Profesyonel paket özelliklerini ücretsiz deneyebilirsiniz. Kredi kartı bilgisi gerekmez.' },
    { id: 2, question: 'Paketler arasında geçiş yapabilir miyim?', answer: 'Evet, istediğiniz zaman paketinizi yükseltebilir veya düşürebilirsiniz. Değişiklik bir sonraki fatura döneminde geçerli olur.' },
    { id: 3, question: 'Verilerim güvende mi?', answer: 'Tüm verileriniz SSL şifrelemesi ile korunur ve düzenli yedeklenir. KVKK uyumlu altyapı kullanıyoruz.' },
    { id: 4, question: 'Mevcut verilerimi aktarabilir miyim?', answer: 'Excel ve CSV formatında toplu veri aktarımı desteklenmektedir. Kurumsal paketlerde ücretsiz migrasyon desteği sunuyoruz.' },
    { id: 5, question: 'Hangi entegrasyonlar mevcut?', answer: 'Muhasebe yazılımları, e-fatura sistemleri ve banka entegrasyonları Profesyonel ve Kurumsal paketlerde kullanılabilir.' },
    { id: 6, question: 'Destek nasıl sağlanıyor?', answer: 'E-posta, canlı sohbet ve telefon desteği sunuyoruz. Kurumsal müşterilerimize özel hesap yöneticisi atanır.' }
  ],
  partners: [
    { id: 1, title: 'Vista Gayrimenkul' },
    { id: 2, title: 'Anadolu Emlak' },
    { id: 3, title: 'Marina Yönetim' },
    { id: 4, title: 'Nova Portföy' },
    { id: 5, title: 'Kent Rehber' },
    { id: 6, title: 'Bosphorus Homes' },
    { id: 7, title: 'Ege Yönetim' },
    { id: 8, title: 'Pera Real Estate' }
  ]
};
