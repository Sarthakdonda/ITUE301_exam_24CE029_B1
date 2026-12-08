import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

// Accessible modal shell: portal, scroll lock, Escape to close, focus trap and focus restore.
export default function Modal({ labelledBy, describedBy, onClose, locked = false, className = '', role = 'dialog', initialFocus, children }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(onClose);
  const lockedRef = useRef(locked);
  useEffect(() => { closeRef.current = onClose; lockedRef.current = locked; });
  useEffect(() => {
    const previous = document.activeElement;
    const target = initialFocus?.current || dialogRef.current?.querySelector('input, button:not([disabled])');
    target?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    function onKeyDown(event) {
      if (event.key === 'Escape' && !lockedRef.current) { event.preventDefault(); closeRef.current?.(); }
      if (event.key !== 'Tab') return;
      const items = dialogRef.current?.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href]');
      if (!items?.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = overflow;
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);
  return createPortal(<div className="modal-backdrop" onMouseDown={() => { if (!lockedRef.current) closeRef.current?.(); }}>
    <div ref={dialogRef} className={`modal ${className}`.trim()} role={role} aria-modal="true" aria-labelledby={labelledBy} aria-describedby={describedBy} onMouseDown={event => event.stopPropagation()}>{children}</div>
  </div>, document.body);
}
