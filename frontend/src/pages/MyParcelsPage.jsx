import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import ParcelCard from '../components/ParcelCard.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Icon from '../components/Icon.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';
import { STATUS_LABELS } from '../components/Status.jsx';
import { useFeedback } from '../FeedbackContext.jsx';
import { rupees } from '../format.js';

const FILTERS = ['All', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

function SkeletonCard() {
  return <div className="parcel-card skeleton-card" aria-hidden="true">
    <div className="skeleton-row"><span className="skeleton" style={{ width: '55%', height: 28 }}/><span className="skeleton" style={{ width: 84, height: 26, borderRadius: 999 }}/></div>
    <span className="skeleton" style={{ width: '100%', height: 54 }}/>
    <span className="skeleton" style={{ width: '100%', height: 58 }}/>
    <span className="skeleton" style={{ width: '100%', height: 40 }}/>
    <span className="skeleton" style={{ width: '40%', height: 16 }}/>
  </div>;
}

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
      // Keep the populated origin hub so the card does not flicker until the next refresh.
      setParcels(items => items.map(item => item._id === updated._id ? { ...item, ...updated, originHubId: item.originHubId } : item));
      notify('Parcel cancelled.', 'success');
    } catch (err) { if (err.status === 401) { logout(); navigate('/'); } else { setError(err.message); notify(err.message, 'error'); } }
    finally { setPendingCancel(null); }
  }
  const counts = useMemo(() => parcels.reduce((acc, parcel) => ({ ...acc, [parcel.status]: (acc[parcel.status] || 0) + 1 }), {}), [parcels]);
  const inProgress = (counts.booked || 0) + (counts['in-transit'] || 0) + (counts['out-for-delivery'] || 0);
  const spend = parcels.filter(parcel => parcel.status !== 'cancelled').reduce((sum, parcel) => sum + (Number(parcel.charge) || 0), 0);
  const visible = filter === 'All' ? parcels : parcels.filter(parcel => parcel.status === filter);
  return <main className="page">
    <PageHeader eyebrow="YOUR SHIPMENTS" title="My parcels" description="Track every delivery from booking to arrival.">
      <span className="live-badge"><span className="live-dot"/>Live · refreshes every 10s</span>
      <Link to="/book" className="btn btn-accent"><Icon name="plus" size={17}/>Book a parcel</Link>
    </PageHeader>
    <section className="stats-grid" aria-label="Shipment summary">
      <StatCard icon="package" label="Total parcels" value={parcels.length} loading={loading}/>
      <StatCard icon="truck" tone="red" label="In progress" value={inProgress} loading={loading}/>
      <StatCard icon="checkCircle" tone="navy" label="Delivered" value={counts.delivered || 0} loading={loading}/>
      <StatCard icon="wallet" tone="slate" label="Total spend" value={rupees(spend)} loading={loading}/>
    </section>
    <div className="filter-chips" role="group" aria-label="Filter by status">{FILTERS.map(status => <button key={status} type="button" className={`filter-chip${filter === status ? ' is-active' : ''}`} aria-pressed={filter === status} onClick={() => setFilter(status)}>
      {status === 'All' ? 'All' : STATUS_LABELS[status]}<span className="count">{status === 'All' ? parcels.length : counts[status] || 0}</span>
    </button>)}</div>
    {error && <div className="alert alert-error page-alert" role="alert"><Icon name="alert" size={18}/><span>{error}</span></div>}
    {loading ? <div className="parcel-grid">{[0, 1, 2].map(i => <SkeletonCard key={i}/>)}</div>
      : visible.length ? <div className="parcel-grid">{visible.map((parcel, i) => <ParcelCard key={parcel._id} index={i} {...parcel} onCancel={setPendingCancel}/>)}</div>
      : parcels.length ? <div className="empty-state"><span className="empty-icon"><Icon name="inbox" size={26}/></span><h3>No {STATUS_LABELS[filter]?.toLowerCase()} parcels</h3><p>No parcels match this status yet.</p><button type="button" className="btn btn-secondary" onClick={() => setFilter('All')}>Show all parcels</button></div>
      : !error && <div className="empty-state"><span className="empty-icon"><Icon name="package" size={26}/></span><h3>No parcels yet</h3><p>Book your first shipment and it will appear here with live status.</p><Link to="/book" className="btn btn-accent"><Icon name="plus" size={17}/>Book your first parcel</Link></div>}
    {pendingCancel && <ConfirmDialog title="Cancel this parcel?" message={`Tracking ID ${pendingCancel} will be cancelled. This cannot be undone.`} confirmLabel="Cancel parcel" cancelLabel="Keep parcel" tone="danger" icon="alert" onClose={() => setPendingCancel(null)} onConfirm={() => cancel(pendingCancel)}/>}
  </main>;
}
