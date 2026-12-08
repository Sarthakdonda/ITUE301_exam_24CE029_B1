import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import Icon from './components/Icon.jsx';

const FeedbackContext = createContext(null);
const DURATION = 4500;
const EXIT_MS = 200;
const ICONS = { success: 'checkCircle', error: 'alert', info: 'info' };

export function FeedbackProvider({ children }) {
  const [notice, setNotice] = useState(null);
  const notify = useCallback((message, type = 'info') => setNotice({ message, type, id: `${Date.now()}-${Math.random()}`, leaving: false }), []);
  const dismiss = useCallback(() => setNotice(current => (current && !current.leaving ? { ...current, leaving: true } : current)), []);
  useEffect(() => {
    if (!notice) return;
    const timer = notice.leaving
      ? setTimeout(() => setNotice(current => (current?.id === notice.id ? null : current)), EXIT_MS)
      : setTimeout(dismiss, DURATION);
    return () => clearTimeout(timer);
  }, [notice, dismiss]);
  const value = useMemo(() => ({ notify }), [notify]);
  const type = notice && ICONS[notice.type] ? notice.type : 'info';
  return <FeedbackContext.Provider value={value}>{children}
    <div className="toast-region" aria-live="polite">{notice && <div key={notice.id} className={`toast toast-${type}${notice.leaving ? ' is-leaving' : ''}`} role={type === 'error' ? 'alert' : undefined} style={{ '--toast-duration': `${DURATION}ms` }}>
      <span className="toast-icon"><Icon name={ICONS[type]} size={18}/></span>
      <span className="toast-message">{notice.message}</span>
      <button type="button" className="toast-close" aria-label="Dismiss message" onClick={dismiss}><Icon name="x" size={16}/></button>
      <span className="toast-progress" aria-hidden="true"/>
    </div>}</div>
  </FeedbackContext.Provider>;
}
export function useFeedback() { return useContext(FeedbackContext); }
