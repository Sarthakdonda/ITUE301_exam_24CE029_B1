import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { useFeedback } from '../FeedbackContext.jsx';

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const { notify } = useFeedback();
  const [hubs, setHubs] = useState([]);
  const [form, setForm] = useState({ originHubId: '', destinationCity: '', weightKg: '', serviceType: 'standard' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const weight = Number(form.weightKg);
  const estimatedCharge = form.weightKg && weight >= 0.1 && weight <= 30 ? Math.round((50 + 20 * weight) * (form.serviceType === 'express' ? 1.5 : 1)) : null;
  useEffect(() => { api('/hubs').then(setHubs).catch(() => setError('Unable to load hubs. Please try again.')); }, []);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    if (!form.originHubId || !form.destinationCity.trim() || estimatedCharge === null) {
      setError('Choose an origin hub, enter a destination city, and use a weight from 0.1 to 30 kg.');
      notify('Please complete the booking fields correctly.', 'error');
      setBusy(false);
      return;
    }
    try {
      const parcel = await api('/parcels', { method: 'POST', body: JSON.stringify({ ...form, weightKg: Number(form.weightKg) }) }, token);
      setMessage(`Booked successfully. Tracking ID: ${parcel.trackingId}`);
      notify(`Parcel booked: ${parcel.trackingId}`, 'success');
      setForm({ originHubId: '', destinationCity: '', weightKg: '', serviceType: 'standard' });
    } catch (err) { if (err.status === 401) logout(); else { setError(err.message); notify(err.message, 'error'); } } finally { setBusy(false); }
  }
  return <main className="page"><div className="page-heading"><span className="eyebrow">NEW SHIPMENT</span><h1>Book a parcel</h1><p>Choose an origin and see the charge before you confirm.</p></div>
    <div className="booking-grid"><form className="surface" onSubmit={submit} noValidate><label>Origin hub<select value={form.originHubId} onChange={e => setForm({ ...form, originHubId: e.target.value })}><option value="">Select an operational hub</option>{hubs.filter(h => h.isOperational).map(h => <option key={h._id} value={h._id}>{h.name} · {h.city}</option>)}</select></label>
      <label>Destination city<input required value={form.destinationCity} onChange={e => setForm({ ...form, destinationCity: e.target.value })} placeholder="e.g. Surat"/></label><label>Weight (kg)<input type="number" required min="0.1" max="30" step="0.1" value={form.weightKg} onChange={e => setForm({ ...form, weightKg: e.target.value })}/></label><label>Service type<select value={form.serviceType} onChange={e => setForm({ ...form, serviceType: e.target.value })}><option value="standard">Standard</option><option value="express">Express</option></select></label>
      {error && <p className="error" role="alert">{error}</p>}{message && <p className="success">{message}</p>}<button className="primary" disabled={busy}>{busy ? 'Booking…' : 'Confirm booking'}</button></form>
      <aside className="estimate"><span className="eyebrow">YOUR ESTIMATE</span><div className="estimate-price">{estimatedCharge === null ? '—' : `₹${estimatedCharge}`}</div><p>Estimated charge</p><div className="rule"/><small>₹50 base + ₹20 per kg. Express deliveries are charged at 1.5×. Final amount is calculated by the server.</small></aside></div></main>;
}
