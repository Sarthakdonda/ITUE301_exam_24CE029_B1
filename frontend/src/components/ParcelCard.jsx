import CopyButton from './CopyButton.jsx';
import Icon from './Icon.jsx';
import { ProgressTrack, StatusPill } from './Status.jsx';
import { formatDate, rupees } from '../format.js';

export default function ParcelCard({ trackingId, destinationCity, weightKg, serviceType, charge, status, originHubId, createdAt, onCancel, index = 0 }) {
  const origin = originHubId && typeof originHubId === 'object' ? originHubId : null;
  const express = serviceType === 'express';
  const bookedOn = formatDate(createdAt);
  return <article className={`parcel-card${express ? ' is-express' : ''}${status === 'cancelled' ? ' is-cancelled' : ''}`} style={{ '--i': Math.min(index, 8) }}>
    <header className="parcel-card-head">
      <div className="tracking"><span className="label-xs">Tracking ID</span><span className="tracking-row"><code>{trackingId}</code><CopyButton value={trackingId}/></span></div>
      <StatusPill status={status}/>
    </header>
    <div className="route">
      <div className="route-end"><span className="label-xs">From</span><strong title={origin?.city}>{origin?.city || 'Origin hub'}</strong>{origin?.name && <small title={origin.name}>{origin.name}</small>}</div>
      <div className="route-mid" aria-hidden="true"><span className="route-icon"><Icon name="truck" size={15}/></span></div>
      <div className="route-end to"><span className="label-xs">To</span><strong title={destinationCity}>{destinationCity}</strong></div>
    </div>
    <dl className="parcel-meta">
      <div><dt>Weight</dt><dd>{weightKg} kg</dd></div>
      <div><dt>Service</dt><dd>{express ? <span className="badge-express"><Icon name="zap" size={11}/>EXPRESS</span> : 'Standard'}</dd></div>
      <div><dt>Charge</dt><dd>{rupees(charge)}</dd></div>
    </dl>
    <ProgressTrack status={status}/>
    <footer className="parcel-card-foot">
      <span className="parcel-date">{bookedOn && <><Icon name="calendar" size={14}/>Booked {bookedOn}</>}</span>
      {status === 'booked' && <button type="button" className="btn-cancel" onClick={() => onCancel?.(trackingId)}><Icon name="x" size={14} strokeWidth={2.5}/>Cancel</button>}
    </footer>
  </article>;
}
