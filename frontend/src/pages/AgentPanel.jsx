import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { useFeedback } from '../FeedbackContext.jsx';

const flow = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];
const statusColors = { booked: 'blue', 'in-transit': 'orange', 'out-for-delivery': 'purple', delivered: 'green', cancelled: 'grey' };
export default function AgentPanel() {
  const { token, user, logout } = useAuth();
  const { notify } = useFeedback();
  const navigate = useNavigate();
  function handleError(err) {
    if (err.status === 401) { logout(); navigate('/', { replace: true }); notify('Session expired. Please sign in again.', 'error'); }
    else notify(err.message || 'Request failed.', 'error');
  }
  const [hubs, setHubs] = useState([]);
  const [selectedHub, setSelectedHub] = useState('');
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState('');
  useEffect(() => { api('/hubs').then(data => { setHubs(data); setSelectedHub(current => current || data[0]?._id || ''); }).catch(() => setError('Unable to load hubs.')); }, []);
  useEffect(() => {
    if (!selectedHub) return;
    let active = true;
    async function load(initial = false) {
      if (initial) setLoading(true);
      try { const data = await api(`/parcels/manage?originHubId=${selectedHub}`, {}, token); if (active) { setParcels(data); setError(''); } }
      catch (err) { if (active) { setError(err.message || 'Unable to load parcels.'); handleError(err); } }
      finally { if (active && initial) setLoading(false); }
    }
    load(true);
    const timer = setInterval(() => load(), 10000);
    return () => { active = false; clearInterval(timer); };
  }, [selectedHub, token]);
  async function advance(parcel) {
    const index = flow.indexOf(parcel.status);
    const next = index < 0 ? null : flow[index + 1];
    if (!next) return;
    setUpdatingId(parcel._id);
    try {
      const updated = await api(`/parcels/${parcel._id}/status`, { method: 'PATCH', body: JSON.stringify({ status: next }) }, token);
      setParcels(items => items.map(item => item._id === updated._id ? { ...item, ...updated } : item));
      notify(`${parcel.trackingId} moved to ${next}.`, 'success');
    } catch (err) { handleError(err); }
    finally { setUpdatingId(''); }
  }
  async function toggleHub() {
    const hub = hubs.find(item => item._id === selectedHub);
    if (!hub) return;
    try {
      const updated = await api(`/hubs/${hub._id}`, { method: 'PATCH', body: JSON.stringify({ isOperational: !hub.isOperational }) }, token);
      setHubs(items => items.map(item => item._id === updated._id ? updated : item));
      notify(`${hub.name} is now ${updated.isOperational ? 'operational' : 'closed'}.`, 'success');
    } catch (err) { handleError(err); }
  }
  const hub = hubs.find(item => item._id === selectedHub);
  return <main className="page"><div className="page-heading"><span className="eyebrow">OPERATIONS · {user?.role?.toUpperCase()}</span><h1>{user?.role === 'admin' ? 'Admin dashboard' : 'Agent panel'}</h1><p>Manage parcel movement across pickup hubs. Changes appear in customer tracking shortly after they are saved.</p></div>
    <section className="surface manage-toolbar"><label>Pickup hub<select value={selectedHub} onChange={e => setSelectedHub(e.target.value)}>{hubs.map(item => <option key={item._id} value={item._id}>{item.name} · {item.city}</option>)}</select></label><div className="hub-control"><span className={`pill ${hub?.isOperational ? 'green' : 'grey'}`}>{hub?.isOperational ? 'Operational' : 'Closed'}</span><button className="secondary" onClick={toggleHub} disabled={!hub}>{hub?.isOperational ? 'Close hub' : 'Open hub'}</button></div></section>
    <div className="section-heading"><h2>Parcels from {hub?.name || 'selected hub'}</h2><span>{parcels.length} parcels</span></div>
    {error && <p className="error" role="alert">{error}</p>}
    {loading ? <div className="empty">Loading parcels…</div> : parcels.length ? <div className="management-list">{parcels.map(parcel => {
      const index = flow.indexOf(parcel.status);
      const next = index < 0 ? null : flow[index + 1];
      return <article className="manage-card" key={parcel._id}><div><strong>{parcel.trackingId}</strong><p>To {parcel.destinationCity} · {parcel.weightKg} kg · {parcel.serviceType}</p><small>{parcel.customerId?.name || 'Customer'} · {parcel.customerId?.phone || ''}</small></div><div className="manage-actions"><span className={`pill ${statusColors[parcel.status] || 'grey'}`}>{parcel.status}</span>{next && <button className="primary" disabled={updatingId === parcel._id} onClick={() => advance(parcel)}>{updatingId === parcel._id ? 'Saving…' : `Move to ${next}`}</button>}</div></article>;
    })}</div> : <div className="empty">No parcels at this pickup hub yet.</div>}</main>;
}
