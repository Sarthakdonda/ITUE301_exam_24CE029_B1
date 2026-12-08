import { useEffect, useId, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import Modal from './Modal.jsx';

export default function ConfirmDialog({ title, message, confirmLabel = 'Confirm', cancelLabel = 'Keep browsing', tone = 'primary', icon = 'info', onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const mounted = useRef(true);
  const cancelRef = useRef(null);
  const id = useId();
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  async function handleConfirm() {
    if (busy) return;
    const result = onConfirm?.();
    if (result && typeof result.then === 'function') {
      setBusy(true);
      try { await result; } finally { if (mounted.current) setBusy(false); }
    }
  }
  return <Modal role="alertdialog" labelledBy={`${id}-title`} describedBy={`${id}-message`} onClose={onClose} locked={busy} initialFocus={cancelRef}>
    <span className={`modal-icon ${tone}`}><Icon name={icon} size={22}/></span>
    <h2 id={`${id}-title`}>{title}</h2>
    <p id={`${id}-message`}>{message}</p>
    <div className="modal-actions">
      <button ref={cancelRef} type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>{cancelLabel}</button>
      <button type="button" className={`btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}`} onClick={handleConfirm} disabled={busy}>{busy ? <><span className="spinner"/>Working…</> : confirmLabel}</button>
    </div>
  </Modal>;
}
