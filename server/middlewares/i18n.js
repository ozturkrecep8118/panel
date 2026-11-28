const translations = {
    tr: {
        auth: {
            missing_token: 'Yetki tokeni eksik.',
            invalid_token: 'Geçersiz veya süresi dolmuş token.',
            invalid_credentials: 'Geçersiz kimlik bilgileri.',
            login_success: 'Giriş başarılı.',
            logout_success: 'Çıkış başarılı.'
        },
        common: {
            success: 'İşlem başarılı.',
            error: 'İşlem sırasında bir hata oluştu.'
        }
    },
    en: {
        auth: {
            missing_token: 'Authorization token is missing.',
            invalid_token: 'Invalid or expired token.',
            invalid_credentials: 'Invalid credentials.',
            login_success: 'Login successful.',
            logout_success: 'Logout successful.'
        },
        common: {
            success: 'Operation successful.',
            error: 'An error occurred while processing the request.'
        }
    }
};

const getPreferredLanguage = (req) => {
    const acceptLanguage = req.headers['accept-language'];
    const headerValue = Array.isArray(acceptLanguage) ? acceptLanguage[0] : acceptLanguage || 'tr';
    const normalized = (headerValue || 'tr').split(',')[0].split('-')[0].toLowerCase();
    return translations[normalized] ? normalized : 'tr';
};

const i18nMiddleware = (req, res, next) => {
    const lang = getPreferredLanguage(req);
    req.lang = lang;
    req.t = (key, fallback) => {
        const keys = key.split('.');
        let value = translations[lang];

        for (const partial of keys) {
            if (!value || !Object.prototype.hasOwnProperty.call(value, partial)) {
                value = null;
                break;
            }
            value = value[partial];
        }

        return value || fallback || key;
    };
    next();
};

module.exports = { i18nMiddleware, translations };
