import Icon from './Icon.jsx';

export const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];
export const STATUS_LABELS = { booked: 'Booked', 'in-transit': 'In transit', 'out-for-delivery': 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled' };
export const statusLabel = status => STATUS_LABELS[status] || status;

export function StatusPill({ status }) {
  const known = Boolean(STATUS_LABELS[status]);
  return <span className={`pill pill-${known ? status : 'unknown'}`}>
    {status === 'delivered' ? <Icon name="check" size={12} strokeWidth={3}/> : status === 'cancelled' ? <Icon name="x" size={12} strokeWidth={3}/> : <span className="pill-dot"/>}
    {statusLabel(status)}
  </span>;
}

export function ProgressTrack({ status, compact = false }) {
  if (status === 'cancelled') return <div className="track-cancelled"><Icon name="x" size={14} strokeWidth={2.5}/>Shipment cancelled</div>;
  const index = Math.max(FLOW.indexOf(status), 0);
  const done = status === 'delivered';
  return <div className={`track${compact ? ' compact' : ''}${done ? ' is-done' : ''}`} style={{ '--progress': index / (FLOW.length - 1) }} role="img" aria-label={`Progress: ${statusLabel(status)}, step ${index + 1} of ${FLOW.length}`}>
    <div className="track-rail"><span className="track-fill"/></div>
    <ol className="track-steps">{FLOW.map((step, i) => {
      const complete = i < index || done;
      return <li key={step} className={complete ? 'is-complete' : i === index ? 'is-current' : ''}>
        <span className="track-dot">{complete && <Icon name="check" size={compact ? 8 : 11} strokeWidth={3.5}/>}</span>
        {!compact && <span className="track-label">{STATUS_LABELS[step]}</span>}
      </li>;
    })}</ol>
  </div>;
}
