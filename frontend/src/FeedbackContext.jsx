import { createContext, useContext, useEffect, useState } from 'react';
const FeedbackContext = createContext(null);
export function FeedbackProvider({ children }) {
  const [notice, setNotice] = useState(null);
  const notify = (message, type = 'info') => setNotice({ message, type, id: Date.now() });
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(null), 4500); return () => clearTimeout(timer); }, [notice]);
  return <FeedbackContext.Provider value={{ notify }}>{children}{notice && <div className={`toast ${notice.type}`} role="alert"><span>{notice.message}</span><button aria-label="Dismiss message" onClick={() => setNotice(null)}>×</button></div>}</FeedbackContext.Provider>;
}
export function useFeedback() { return useContext(FeedbackContext); }
