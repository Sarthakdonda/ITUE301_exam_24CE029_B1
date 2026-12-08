import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { useFeedback } from '../FeedbackContext.jsx';
import AddHubDialog from '../components/AddHubDialog.jsx';
import CopyButton from '../components/CopyButton.jsx';
import Icon from '../components/Icon.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';
import { FLOW, ProgressTrack, STATUS_LABELS, StatusPill } from '../components/Status.jsx';

export default function AgentPanel() {
  const { token, user, logout } = useAuth();
  const { notify } = useFeedback();
  const navigate = useNavigate();
  function handleError(err) {
    if (err.status === 401) { logout(); navigate('/', { replace: true }); notify('Session expired. Please sign in again.', 'error'); }
    else notify(err.message || 'Request failed.', 'error');
  }
  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [selectedHub, setSelectedHub] = useState('');
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState('');
  const [hubBusy, setHubBusy] = useState(false);
  const [addingHub, setAddingHub] = useState(false);
  useEffect(() => {
    api('/hubs').then(data => { setHubs(data); setSelectedHub(current => current || data[0]?._id || ''); }).catch(() => setError('Unable to load hubs.')).finally(() => setHubsLoading(false));
  }, []);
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
    const index = FLOW.indexOf(parcel.status);
    const next = index < 0 ? null : FLOW[index + 1];
    if (!next) return;
    setUpdatingId(parcel._id);
    try {
      const updated = await api(`/parcels/${parcel._id}/status`, { method: 'PATCH', body: JSON.stringify({ status: next }) }, token);
      // Keep the populated customer details so the row does not flicker until the next refresh.
      setParcels(items => items.map(item => item._id === updated._id ? { ...item, ...updated, customerId: item.customerId } : item));
      notify(`${parcel.trackingId} moved to ${STATUS_LABELS[next]}.`, 'success');
    } catch (err) { handleError(err); }
    finally { setUpdatingId(''); }
  }
  async function toggleHub() {
    const hub = hubs.find(item => item._id === selectedHub);
    if (!hub || hubBusy) return;
    setHubBusy(true);
    try {
      const updated = await api(`/hubs/${hub._id}`, { method: 'PATCH', body: JSON.stringify({ isOperational: !hub.isOperational }) }, token);
      setHubs(items => items.map(item => item._id === updated._id ? updated : item));
      notify(`${hub.name} is now ${updated.isOperational ? 'operational' : 'closed'}.`, 'success');
    } catch (err) { handleError(err); }
    finally { setHubBusy(false); }
  }
  async function createHub(details) {
    try {
      const hub = await api('/hubs', { method: 'POST', body: JSON.stringify(details) }, token);
      setHubs(items => [...items, hub].sort((a, b) => a.name.localeCompare(b.name)));
      setSelectedHub(hub._id);
      setAddingHub(false);
      notify(`${hub.name} added as a pickup point.`, 'success');
    } catch (error) { if (error.status === 401) handleError(error); throw error; }
  }
  const hub = hubs.find(item => item._id === selectedHub);
  const counts = useMemo(() => parcels.reduce((acc, parcel) => ({ ...acc, [parcel.status]: (acc[parcel.status] || 0) + 1 }), {}), [parcels]);
  const openHubs = hubs.filter(item => item.isOperational).length;
  return <main className="page">
    <PageHeader eyebrow={`OPERATIONS · ${user?.role?.toUpperCase() || ''}`} title={user?.role === 'admin' ? 'Admin dashboard' : 'Agent panel'} description="Manage parcel movement across pickup hubs. Changes appear in customer tracking shortly after they are saved.">
      <span className="live-badge"><span className="live-dot"/>Live · refreshes every 10s</span>
      {user?.role === 'admin' && <button type="button" className="btn btn-accent" onClick={() => setAddingHub(true)}><Icon name="plus" size={17}/>Add pickup point</button>}
    </PageHeader>

    <div className="section-title first"><h2>Pickup hubs</h2>{!hubsLoading && <span>{hubs.length} hubs · {openHubs} operational</span>}</div>
    {hubsLoading ? <div className="hub-grid">{[0, 1, 2].map(i => <span key={i} className="skeleton" style={{ height: 76, borderRadius: 16 }}/>)}</div>
      : hubs.length ? <div className="hub-grid">{hubs.map(item => <button type="button" key={item._id} className={`hub-card${item._id === selectedHub ? ' is-selected' : ''}`} aria-pressed={item._id === selectedHub} onClick={() => setSelectedHub(item._id)}>
        <span className="hub-card-icon"><Icon name="warehouse" size={19}/></span>
        <span className="hub-card-text"><strong>{item.name}</strong><small>{item.city}{item.pincode ? ` · ${item.pincode}` : ''}</small></span>
        <span className={`hub-status ${item.isOperational ? 'is-open' : 'is-closed'}`}>{item.isOperational ? 'Open' : 'Closed'}</span>
      </button>)}</div>
      : <div className="empty-state compact"><span className="empty-icon"><Icon name="warehouse" size={24}/></span><h3>No pickup hubs found</h3>{user?.role === 'admin' && <p>Add a pickup point to start accepting bookings.</p>}</div>}

    {hub && <section className="card hub-detail">
      <div className="hub-detail-info"><span className="hub-detail-icon"><Icon name="warehouse" size={22}/></span><div><span className="label-xs">Selected hub</span><h3>{hub.name}</h3><p>{hub.city}{hub.pincode ? ` · PIN ${hub.pincode}` : ''}</p></div></div>
      <div className="hub-toggle">
        <div><strong>{hub.isOperational ? 'Accepting new bookings' : 'Closed for new bookings'}</strong><small>{hub.isOperational ? 'Customers can choose this hub as the origin.' : 'Customers cannot book parcels from this hub.'}</small></div>
        <button type="button" role="switch" aria-checked={hub.isOperational} aria-label={`${hub.name} accepts new bookings`} className={`switch${hub.isOperational ? ' is-on' : ''}${hubBusy ? ' is-busy' : ''}`} onClick={toggleHub} disabled={hubBusy}><span className="switch-thumb"/></button>
      </div>
    </section>}

    <section className="stats-grid stats-5" aria-label="Hub parcel summary">
      <StatCard icon="layers" tone="navy" label="Total" value={parcels.length} loading={loading}/>
      <StatCard icon="package" label="Booked" value={counts.booked || 0} loading={loading}/>
      <StatCard icon="truck" label="In transit" value={counts['in-transit'] || 0} loading={loading}/>
      <StatCard icon="mapPin" tone="red" label="Out for delivery" value={counts['out-for-delivery'] || 0} loading={loading}/>
      <StatCard icon="checkCircle" tone="slate" label="Delivered" value={counts.delivered || 0} loading={loading}/>
    </section>

    <div className="section-title"><h2>Parcels from {hub?.name || 'selected hub'}</h2><span>{parcels.length} parcels</span></div>
    {error && <div className="alert alert-error page-alert" role="alert"><Icon name="alert" size={18}/><span>{error}</span></div>}
    {loading ? <div className="manage-list">{[0, 1, 2].map(i => <span key={i} className="skeleton" style={{ height: 92, borderRadius: 16 }}/>)}</div>
      : parcels.length ? <div className="manage-list">{parcels.map((parcel, i) => {
        const index = FLOW.indexOf(parcel.status);
        const next = index < 0 ? null : FLOW[index + 1];
        const saving = updatingId === parcel._id;
        return <article className={`manage-card${parcel.serviceType === 'express' ? ' is-express' : ''}`} key={parcel._id} style={{ '--i': Math.min(i, 8) }}>
          <div className="manage-main">
            <div className="manage-id"><code>{parcel.trackingId}</code><CopyButton value={parcel.trackingId}/>{parcel.serviceType === 'express' && <span className="badge-express"><Icon name="zap" size={11}/>EXPRESS</span>}</div>
            <div className="manage-meta">
              <span><Icon name="mapPin" size={14}/>To {parcel.destinationCity}</span>
              <span><Icon name="scale" size={14}/>{parcel.weightKg} kg</span>
              <span><Icon name="user" size={14}/>{parcel.customerId?.name || 'Customer'}{parcel.customerId?.phone ? ` · ${parcel.customerId.phone}` : ''}</span>
            </div>
          </div>
          <div className="manage-progress"><ProgressTrack status={parcel.status} compact/></div>
          <div className="manage-actions">
            <StatusPill status={parcel.status}/>
            {next ? <button type="button" className="btn btn-primary btn-sm" disabled={saving} onClick={() => advance(parcel)}>{saving ? <><span className="spinner"/>Saving…</> : <>Move to {STATUS_LABELS[next]}<Icon name="arrowRight" size={15}/></>}</button>
              : <span className="manage-done"><Icon name={parcel.status === 'delivered' ? 'checkCircle' : 'info'} size={15}/>{parcel.status === 'delivered' ? 'Completed' : 'No further action'}</span>}
          </div>
        </article>;
      })}</div>
      : <div className="empty-state"><span className="empty-icon"><Icon name="inbox" size={26}/></span><h3>No parcels here yet</h3><p>No parcels at this pickup hub yet.</p></div>}
    {addingHub && <AddHubDialog onCreate={createHub} onClose={() => setAddingHub(false)}/>}
  </main>;
}
