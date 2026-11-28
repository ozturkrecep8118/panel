// İçerik modüllerinin alan şemaları. ContentModulePage bu şemalarla
// listeden form alanlarına kadar tüm arayüzü üretir.
//
// Alan tipleri:
//  text | textarea | richtext | image | gallery | number | select | tags |
//  date | url | checkbox | color | email | tel | password |
//  money | counter | rating | slider | toggle
//  trans: true -> alan aktif dillere çevrilebilir (translations JSON'da saklanır)
//  options: select için seçenek listesi { value, label }
//  main: true -> kaydın başlık (listede görünen) alanı

export const CM_FIELD_TYPES = {
    text: { label: 'Metin', icon: 'Type' },
    textarea: { label: 'Çoklu Satır Metin', icon: 'AlignLeft' },
    richtext: { label: 'Zengin Metin Editörü', icon: 'FileText' },
    image: { label: 'Tek Görsel', icon: 'Image' },
    gallery: { label: 'Galeri (Çoklu Görsel)', icon: 'Images' },
    number: { label: 'Sayı', icon: 'Hash' },
    money: { label: 'Para', icon: 'Banknote' },
    counter: { label: 'Sayaç (+/-)', icon: 'PlusMinus' },
    room: { label: 'Oda (X+Y)', icon: 'Home' },
    rating: { label: 'Yıldız Değerlendirme', icon: 'Star' },
    slider: { label: 'Kaydırıcı (Aralık)', icon: 'SlidersHorizontal' },
    toggle: { label: 'Açma/Kapama', icon: 'ToggleRight' },
    select: { label: 'Açılır Menü', icon: 'ChevronDown' },
    tags: { label: 'Etiketler (Chip)', icon: 'Tags' },
    date: { label: 'Tarih', icon: 'Calendar' },
    url: { label: 'URL Bağlantısı', icon: 'Link' },
    checkbox: { label: 'Onay Kutusu', icon: 'CheckSquare' },
    color: { label: 'Renk Seçici', icon: 'Palette' },
    email: { label: 'E-posta', icon: 'Mail' },
    tel: { label: 'Telefon', icon: 'Phone' },
    password: { label: 'Şifre', icon: 'Lock' }
};

export const CONTENT_MODULES = {
    emlak: {
        key: 'emlak',
        icon: 'Building',
        singular: 'emlakSingular',
        plural: 'emlak',
        emptyText: 'emlakEmpty',
        fields: [
            { key: 'title', type: 'text', label: 'cmTitle', trans: true, main: true, placeholder: 'cmTitlePh', section: 'general' },
            { key: 'property_type', type: 'select', label: 'cmPropertyType', options: [
                { value: 'satilik', label: 'cmForSale' }, { value: 'kiralik', label: 'cmForRent' }
            ], section: 'general' },
            { key: 'price', type: 'money', label: 'cmPrice', placeholder: 'cmPricePh', currency: '₺', section: 'general' },
            { key: 'location', type: 'text', label: 'cmLocation', trans: true, section: 'general' },
            { key: 'rooms', type: 'room', label: 'cmRooms', options: ['1+0', '1+1', '2+1', '3+1', '3+2', '4+1', '4+2', '5+2', '5+3'], section: 'general' },
            { key: 'bathrooms', type: 'counter', label: 'cmBathrooms', min: 0, max: 10, suffixLabel: 'cmBathroomsLabel', section: 'general' },
            { key: 'floor', type: 'counter', label: 'cmFloor', min: 0, max: 40, suffixLabel: 'cmFloorLabel', section: 'general' },
            { key: 'area_m2', type: 'number', label: 'cmArea', min: 1, max: 10000, suffix: ' m²', section: 'general' },
            { key: 'heating', type: 'select', label: 'cmHeating', options: [
                { value: 'merkezi', label: 'cmHeatingCentral' }, { value: 'dogalgaz', label: 'cmHeatingGas' },
                { value: 'klima', label: 'cmHeatingAc' }, { value: 'soguk', label: 'cmHeatingCold' }
            ], section: 'general' },
            { key: 'furnished', type: 'toggle', label: 'cmFurnished', section: 'general' },
            { key: 'status_label', type: 'select', label: 'cmStatus', options: [
                { value: 'yeni', label: 'cmNew' }, { value: 'insaat', label: 'cmUnderConstruction' },
                { value: 'tamamlandi', label: 'cmCompleted' }, { value: 'teslim', label: 'cmDelivered' }
            ], section: 'general' },
            { key: 'features', type: 'tags', label: 'cmFeatures', placeholder: 'cmFeaturesPh', section: 'general' },
            { key: 'is_featured', type: 'checkbox', label: 'cmIsFeatured', section: 'general' },
            { key: 'image', type: 'image', label: 'cmCoverImage', section: 'media' },
            { key: 'gallery', type: 'gallery', label: 'cmGallery', section: 'media' },
            { key: 'description', type: 'richtext', label: 'cmDescription', trans: true, section: 'content' }
        ],
        listField: { key: 'description', label: 'cmDescription' },
        imageField: 'image'
    },
    projects: {
        key: 'projects',
        icon: 'FolderKanban',
        singular: 'projectsSingular',
        plural: 'projects',
        emptyText: 'projectsEmpty',
        fields: [
            { key: 'title', type: 'text', label: 'cmTitle', trans: true, main: true, placeholder: 'cmTitlePh', section: 'general' },
            { key: 'category', type: 'text', label: 'cmCategory', trans: true, section: 'general' },
            { key: 'location', type: 'text', label: 'cmLocation', trans: true, section: 'general' },
            { key: 'start_date', type: 'date', label: 'cmStartDate', section: 'general' },
            { key: 'end_date', type: 'date', label: 'cmEndDate', section: 'general' },
            { key: 'progress', type: 'slider', label: 'cmProgress', min: 0, max: 100, step: 5, suffix: '%', section: 'general' },
            { key: 'budget', type: 'money', label: 'cmBudget', placeholder: 'cmBudgetPh', currency: '₺', section: 'general' },
            { key: 'status_label', type: 'select', label: 'cmStatus', options: [
                { value: 'planlama', label: 'cmPlanning' }, { value: 'insaat', label: 'cmUnderConstruction' },
                { value: 'tamamlandi', label: 'cmCompleted' }, { value: 'teslim', label: 'cmDelivered' }
            ], section: 'general' },
            { key: 'is_featured', type: 'toggle', label: 'cmIsFeatured', section: 'general' },
            { key: 'image', type: 'image', label: 'cmCoverImage', section: 'media' },
            { key: 'gallery', type: 'gallery', label: 'cmGallery', section: 'media' },
            { key: 'description', type: 'richtext', label: 'cmDescription', trans: true, section: 'content' }
        ],
        listField: { key: 'description', label: 'cmDescription' },
        imageField: 'image'
    },
    partners: {
        key: 'partners',
        icon: 'Handshake',
        singular: 'partnersSingular',
        plural: 'partners',
        emptyText: 'partnersEmpty',
        fields: [
            { key: 'title', type: 'text', label: 'cmPartnerName', trans: true, main: true, placeholder: 'cmPartnerNamePh', section: 'general' },
            { key: 'category', type: 'select', label: 'cmCategory', options: [
                { value: 'cozum', label: 'cmSolutionPartner' }, { value: 'is', label: 'cmBusinessPartner' }
            ], section: 'general' },
            { key: 'rating', type: 'rating', label: 'cmRating', max: 5, section: 'general' },
            { key: 'website', type: 'url', label: 'cmWebsite', placeholder: 'https://...', section: 'general' },
            { key: 'image', type: 'image', label: 'cmLogo', section: 'media' },
            { key: 'description', type: 'textarea', label: 'cmDescription', trans: true, section: 'content' }
        ],
        listField: { key: 'description', label: 'cmDescription' },
        imageField: 'image'
    },
    faqs: {
        key: 'faqs',
        icon: 'MessageCircleQuestion',
        singular: 'faqsSingular',
        plural: 'faqs',
        emptyText: 'faqsEmpty',
        fields: [
            { key: 'title', type: 'text', label: 'cmQuestion', trans: true, main: true, placeholder: 'cmQuestionPh', section: 'general' },
            { key: 'category', type: 'text', label: 'cmCategory', trans: true, section: 'general' },
            { key: 'answer', type: 'richtext', label: 'cmAnswer', trans: true, section: 'content' }
        ],
        listField: { key: 'answer', label: 'cmAnswer' },
        imageField: null
    },
    blogs: {
        key: 'blogs',
        icon: 'Newspaper',
        singular: 'blogsSingular',
        plural: 'blogs',
        emptyText: 'blogsEmpty',
        fields: [
            { key: 'title', type: 'text', label: 'cmTitle', trans: true, main: true, placeholder: 'cmTitlePh', section: 'general' },
            { key: 'author', type: 'text', label: 'cmAuthor', section: 'general' },
            { key: 'published_at', type: 'date', label: 'cmPublishDate', section: 'general' },
            { key: 'reading_time', type: 'counter', label: 'cmReadingTime', min: 1, max: 60, suffixLabel: 'cmReadingTimeLabel', section: 'general' },
            { key: 'is_featured', type: 'toggle', label: 'cmIsFeatured', section: 'general' },
            { key: 'image', type: 'image', label: 'cmCoverImage', section: 'media' },
            { key: 'tags', type: 'tags', label: 'cmTags', placeholder: 'cmTagsPh', section: 'general' },
            { key: 'excerpt', type: 'textarea', label: 'cmExcerpt', trans: true, section: 'content' },
            { key: 'content', type: 'richtext', label: 'cmContent', trans: true, section: 'content' }
        ],
        listField: { key: 'excerpt', label: 'cmExcerpt' },
        imageField: 'image'
    },
    team: {
        key: 'team',
        icon: 'UsersRound',
        singular: 'teamSingular',
        plural: 'team',
        emptyText: 'teamEmpty',
        fields: [
            { key: 'title', type: 'text', label: 'cmMemberName', trans: true, main: true, placeholder: 'cmMemberNamePh', section: 'general' },
            { key: 'position', type: 'text', label: 'cmPosition', trans: true, placeholder: 'cmPositionPh', section: 'general' },
            { key: 'photo', type: 'image', label: 'cmPhoto', section: 'media' },
            { key: 'email', type: 'email', label: 'cmEmail', section: 'general' },
            { key: 'phone', type: 'tel', label: 'cmPhone', section: 'general' },
            { key: 'rating', type: 'rating', label: 'cmRating', max: 5, section: 'general' },
            { key: 'is_featured', type: 'toggle', label: 'cmIsFeatured', section: 'general' },
            { key: 'bio', type: 'textarea', label: 'cmBio', trans: true, maxLength: 500, section: 'content' }
        ],
        listField: { key: 'position', label: 'cmPosition' },
        imageField: 'photo'
    }
};

// Basit içerik/ayar modülleri (site_settings JSON)
export const SIMPLE_MODULES = {
    cookiePolicy: {
        key: 'cookiePolicy',
        icon: 'Cookie',
        title: 'cookiePolicyTitle',
        desc: 'cookiePolicyDesc',
        action: 'PUT',
        fields: [
            { key: 'title', type: 'text', label: 'cmTitle', trans: true },
            { key: 'content', type: 'richtext', label: 'cmCookieContent', trans: true }
        ],
        activeLabel: 'cmCookieActive'
    },
    googleTranslate: {
        key: 'googleTranslate',
        icon: 'Languages',
        title: 'googleTranslateTitle',
        desc: 'googleTranslateDesc',
        fields: [
            { key: 'layout', type: 'select', label: 'cmGtLayout', options: [
                { value: 'floating', label: 'cmGtFloating' }, { value: 'inline', label: 'cmGtInline' },
                { value: 'horizontal', label: 'cmGtHorizontal' }
            ] },
            { key: 'pageLanguage', type: 'lang', label: 'cmGtPageLanguage', description: 'cmGtPageLanguageHint' },
            { key: 'languages', type: 'multiselect', label: 'cmGtLanguages', optionsFrom: 'languages', placeholder: 'cmGtLanguagesPh', description: 'cmGtLanguagesHint' },
            { key: 'position', type: 'select', label: 'cmGtPosition', options: [
                { value: 'bottom-right', label: 'cmGtPosBottomRight' }, { value: 'bottom-left', label: 'cmGtPosBottomLeft' },
                { value: 'top-right', label: 'cmGtPosTopRight' }, { value: 'top-left', label: 'cmGtPosTopLeft' }
            ] },
            { key: 'autoDisplay', type: 'checkbox', label: 'cmGtAutoDisplay' }
        ],
        activeLabel: 'cmGtActive'
    },
    instagramFeed: {
        key: 'instagramFeed',
        icon: 'Instagram',
        title: 'instagramTitle',
        desc: 'instagramDesc',
        fields: [
            { key: 'username', type: 'text', label: 'cmIgUsername', placeholder: '@kullaniciadi', description: 'cmIgUsernameHint' },
            { key: 'url', type: 'url', label: 'cmIgUrl', placeholder: 'https://instagram.com/...', description: 'cmIgUrlHint' },
            { key: 'embedCode', type: 'textarea', label: 'cmIgEmbed', placeholder: '<iframe src="https://www.instagram.com/.../embed/"></iframe>', description: 'cmIgEmbedHint' }
        ],
        activeLabel: 'cmIgActive'
    },
    facebookFeed: {
        key: 'facebookFeed',
        icon: 'Facebook',
        title: 'facebookTitle',
        desc: 'facebookDesc',
        fields: [
            { key: 'page', type: 'text', label: 'cmFbPage', placeholder: 'facebook.com/sayfaadi', description: 'cmFbPageHint' },
            { key: 'url', type: 'url', label: 'cmFbUrl', placeholder: 'https://www.facebook.com/...', description: 'cmFbUrlHint' },
            { key: 'embedCode', type: 'textarea', label: 'cmFbEmbed', placeholder: '<div class="fb-page" ...></div>', description: 'cmFbEmbedHint' }
        ],
        activeLabel: 'cmFbActive'
    }
};
