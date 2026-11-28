const SaveSuccessModal = ({ visible, title = 'Ayarlar Başarıyla Kaydedildi!' }) => {
    if (!visible) return null;

    return (
        <div className="save-success-overlay">
            <div className="save-success-modal" role="dialog" aria-live="polite" aria-modal="true">
                <div className="save-success-check" aria-hidden="true">
                    <svg viewBox="0 0 52 52" className="save-success-svg">
                        <circle className="save-success-ring-bg" cx="26" cy="26" r="22" fill="none" />
                        <circle className="save-success-ring-progress" cx="26" cy="26" r="22" fill="none" />
                        <path className="save-success-path" d="M14 27.2l7.3 7.3L38 9.5" fill="none" />
                    </svg>
                </div>
                <h3>{title}</h3>
            </div>
        </div>
    );
};

export default SaveSuccessModal;
