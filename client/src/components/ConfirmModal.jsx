import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const ConfirmContext = createContext(null);

export const ConfirmProvider = ({ children }) => {
    const [state, setState] = useState(null);

    const confirm = useCallback((options) => {
        return new Promise((resolve) => {
            setState({
                title: options.title || 'Are you sure?',
                message: options.message || 'This action cannot be undone.',
                confirmText: options.confirmText || 'Confirm',
                cancelText: options.cancelText || 'Cancel',
                variant: options.variant || 'danger',
                resolve,
            });
        });
    }, []);

    const value = useMemo(() => ({ confirm }), [confirm]);

    const handleClose = (result) => {
        state?.resolve(result);
        setState(null);
    };

    return (
        <ConfirmContext.Provider value={value}>
            {children}
            {state && (
                <div style={{
                    position: 'fixed',
                    inset: 0,
                    background: 'rgba(15, 23, 42, 0.45)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 9999,
                    padding: 20,
                }}>
                    <div style={{
                        width: 'min(420px, 100%)',
                        background: 'var(--panel)',
                        borderRadius: 16,
                        padding: 24,
                        color: 'var(--text)',
                        border: '1px solid var(--border)',
                        boxShadow: '0 18px 45px rgba(15, 23, 42, 0.18)',
                    }}>
                        <h3 style={{ margin: '0 0 8px', fontSize: 24 }}>{state.title}</h3>
                        <p style={{ margin: '0 0 18px', color: 'var(--text-soft)', lineHeight: 1.6 }}>{state.message}</p>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                            <button type="button" className="btn btn-secondary" onClick={() => handleClose(false)}>
                                {state.cancelText}
                            </button>
                            <button type="button" className={`btn${state.variant === 'danger' ? ' btn-danger' : ''}`} onClick={() => handleClose(true)}>
                                {state.confirmText}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </ConfirmContext.Provider>
    );
};

export const useConfirm = () => {
    const context = useContext(ConfirmContext);
    if (!context) {
        throw new Error('useConfirm must be used within ConfirmProvider');
    }
    return context;
};
