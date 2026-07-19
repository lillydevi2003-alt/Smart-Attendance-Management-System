import { useState, useCallback } from 'react';

let showFn = null;
export const toast = { show: (msg, type='info') => showFn?.(msg, type) };

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  showFn = useCallback((message, type = 'info') => {
    const id = Date.now();
    setToasts(t => [...t, { id, message, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500);
  }, []);

  const icons = { success:'✓', error:'✕', info:'ℹ' };

  return (
    <>
      {children}
      {toasts.map(t => (
        <div key={t.id} className={`toast ${t.type}`}>
          <span style={{ fontSize:16, fontWeight:700 }}>{icons[t.type]||icons.info}</span>
          {t.message}
        </div>
      ))}
    </>
  );
}
