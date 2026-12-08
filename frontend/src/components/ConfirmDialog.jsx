export default function ConfirmDialog({ title, message, confirmLabel = 'Confirm', onConfirm, onClose }) {
  return <div className="modal-backdrop" onMouseDown={onClose}><div className="modal" role="dialog" aria-modal="true" aria-labelledby="dialog-title" onMouseDown={e => e.stopPropagation()}>
    <div className="modal-icon">?</div><h2 id="dialog-title">{title}</h2><p>{message}</p><div className="modal-actions"><button className="secondary" onClick={onClose}>Keep browsing</button><button className="primary" onClick={onConfirm}>{confirmLabel}</button></div>
  </div></div>;
}
