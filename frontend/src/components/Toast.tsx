import { useState, useEffect, createContext, useContext, useCallback } from 'react';
import type { ReactNode } from 'react';

type ToastType = 'success' | 'error' | 'info';

interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  toast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType>({ toast: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((message: string, type: ToastType = 'success') => {
    const id = crypto.randomUUID();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3000);
  }, []);

  const isHC = document.documentElement.getAttribute('data-theme') === 'high-contrast';

  const colors: Record<ToastType, { bg: string; border: string; icon: string; accent: string }> = {
    success: isHC
      ? { bg: 'rgba(255,255,255,0.1)', border: 'rgba(255,255,255,0.25)', icon: '✓', accent: '#ffffff' }
      : { bg: 'rgba(232,72,85,0.12)', border: 'rgba(255,107,53,0.3)', icon: '✓', accent: '#ff6b35' },
    error: isHC
      ? { bg: 'rgba(255,255,255,0.08)', border: 'rgba(255,255,255,0.2)', icon: '✕', accent: '#ffffff' }
      : { bg: 'rgba(232,72,85,0.15)', border: 'rgba(232,72,85,0.4)', icon: '✕', accent: '#e84855' },
    info: isHC
      ? { bg: 'rgba(255,255,255,0.08)', border: 'rgba(255,255,255,0.2)', icon: 'ℹ', accent: '#ffffff' }
      : { bg: 'rgba(255,107,53,0.1)', border: 'rgba(255,107,53,0.25)', icon: 'ℹ', accent: '#ff6b35' },
  };

  return (
    <ToastContext.Provider value={{ toast: addToast }}>
      {children}
      <div style={{
        position: 'fixed', bottom: 24, right: 24, zIndex: 9999,
        display: 'flex', flexDirection: 'column', gap: 8,
        pointerEvents: 'none',
      }}>
        {toasts.map(t => (
          <div key={t.id}
            className="fade-in"
            style={{
              background: colors[t.type].bg,
              border: `1px solid ${colors[t.type].border}`,
              backdropFilter: 'blur(12px)',
              borderRadius: 12,
              padding: '12px 20px',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
              pointerEvents: 'auto',
              animation: 'toastSlide 0.3s ease-out',
            }}>
            <span style={{
              fontSize: 14,
              fontWeight: 700,
              color: colors[t.type].accent,
            }}>
              {colors[t.type].icon}
            </span>
            <span style={{
              fontSize: 13,
              fontFamily: 'IBM Plex Sans, system-ui',
              color: 'var(--color-text)',
            }}>
              {t.message}
            </span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}