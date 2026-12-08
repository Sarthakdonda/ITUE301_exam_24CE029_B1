import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import ParcelCard from '../components/ParcelCard.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { useFeedback } from '../FeedbackContext.jsx';

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const { notify } = useFeedback();
  const navigate = useNavigate();
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('All');
  const [pendingCancel, setPendingCancel] = useState(null);
  useEffect(() => {
    let active = true;
    async function load() {
      try { const data = await api('/parcels/my', {}, token); if (active) { setParcels(data); setError(''); } }
      catch (err) { if (!active) return; if (err.status === 401) { logout(); navigate('/', { replace: true }); } else setError('Unable to load your parcels. Please try again.'); }
      finally { if (active) setLoading(false); }
    }
    load();
    const timer = setInterval(load, 10000);
    return () => { active = false; clearInterval(timer); };
  }, [token]);
  async function cancel(trackingId) {
    const parcel = parcels.find(item => item.trackingId === trackingId);
    if (!parcel) return;
    try {
      const updated = await api(`/parcels/${parcel._id}/cancel`, { method: 'PATCH' }, token);
      setParcels(items => items.map(item => item._id === updated._id ? { ...item, ...updated } : item));
      notify('Parcel cancelled.', 'success');
    } catch (err) { if (err.status === 401) { logout(); navigate('/'); } else { setError(err.message); notify(err.message, 'error'); } }
    finally { setPendingCancel(null); }
  }
  const visible = filter === 'All' ? parcels : parcels.filter(parcel => parcel.status === filter);
  return <main className="page"><div className="page-heading row"><div><span className="eyebrow">YOUR SHIPMENTS</span><h1>My parcels</h1><p>Track every delivery from booking to arrival. Status refreshes every 10 seconds.</p></div><label className="filter">Status <select value={filter} onChange={e => setFilter(e.target.value)}>{['All', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'].map(status => <option key={status}>{status}</option>)}</select></label></div>
    {loading ? <div className="empty">Loading your parcels…</div> : error ? <p className="error">{error}</p> : visible.length ? <div className="parcel-grid">{visible.map(parcel => <ParcelCard key={parcel._id} {...parcel} onCancel={setPendingCancel}/>)}</div> : <div className="empty">No parcels match this status yet.</div>}
    {pendingCancel && <ConfirmDialog title="Cancel this parcel?" message={`Tracking ID ${pendingCancel} will be cancelled. This cannot be undone.`} confirmLabel="Cancel parcel" onClose={() => setPendingCancel(null)} onConfirm={() => cancel(pendingCancel)}/>}</main>;
}
