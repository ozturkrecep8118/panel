import { Save, X } from 'lucide-react';

const FloatingSaveBar = ({ visible, saving, onSave, onDiscard, message = 'Kaydedilmemiş değişiklikleriniz var' }) => {
    if (!visible) return null;

    return (
        <div className="floating-save-bar">
            <div className="floating-save-bar__content">
                <span className="floating-save-bar__message">{message}</span>
                <div className="floating-save-bar__actions">
                    <button type="button" className="btn floating-save-bar__discard" onClick={onDiscard}>
                        <X size={16} />
                        Vazgeç
                    </button>
                    <button type="button" className="btn floating-save-bar__save" onClick={onSave} disabled={saving}>
                        <Save size={16} />
                        {saving ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default FloatingSaveBar;
