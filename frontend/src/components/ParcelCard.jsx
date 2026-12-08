const statusColors = { booked: 'blue', 'in-transit': 'orange', 'out-for-delivery': 'purple', delivered: 'green', cancelled: 'grey' };
export default function ParcelCard({ trackingId, destinationCity, weightKg, serviceType, charge, status, onCancel }) {
  return <article className="parcel-card">
    <div className="card-top"><strong>{trackingId}</strong><span className={`pill ${statusColors[status] || 'grey'}`}>{status}</span></div>
    <div className="parcel-destination">To {destinationCity}</div>
    <div className="parcel-meta"><span>{weightKg} kg</span><span>{serviceType === 'express' ? <b className="express">EXPRESS</b> : 'Standard'}</span><span>₹{charge}</span></div>
    {status === 'booked' && <button className="danger-link" onClick={() => onCancel?.(trackingId)}>Cancel</button>}
  </article>;
}
