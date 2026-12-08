import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { useFeedback } from '../FeedbackContext.jsx';
import CopyButton from '../components/CopyButton.jsx';
import Field from '../components/Field.jsx';
import Icon from '../components/Icon.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Select from '../components/Select.jsx';
import { rupees } from '../format.js';

const emptyForm = { originHubId: '', destinationCity: '', weightKg: '', serviceType: 'standard' };
const WEIGHT_PRESETS = [0.5, 1, 2, 5, 10];
const SERVICES = [
  { value: 'standard', title: 'Standard', text: 'Regular delivery at the base rate.', rate: '1×', icon: 'truck' },
  { value: 'express', title: 'Express', text: 'Faster service, charged at 1.5× the standard rate.', rate: '1.5×', icon: 'zap' }
];

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const { notify } = useFeedback();
  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubError, setHubError] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [weightTouched, setWeightTouched] = useState(false);
  const [booked, setBooked] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const weight = Number(form.weightKg);
  const weightValid = form.weightKg !== '' && weight >= 0.1 && weight <= 30;
  const estimatedCharge = form.weightKg && weight >= 0.1 && weight <= 30 ? Math.round((50 + 20 * weight) * (form.serviceType === 'express' ? 1.5 : 1)) : null;
  const weightCharge = weightValid ? 20 * weight : null;
  const expressExtra = weightValid && form.serviceType === 'express' ? (50 + weightCharge) * 0.5 : 0;
  const selectedHub = hubs.find(hub => hub._id === form.originHubId);
  const bookedHub = booked && hubs.find(hub => hub._id === (booked.originHubId?._id || booked.originHubId));
  useEffect(() => {
    api('/hubs').then(setHubs).catch(() => setHubError('Unable to load hubs. Please try again.')).finally(() => setHubsLoading(false));
  }, []);
  const setField = (key, value) => { setForm(current => ({ ...current, [key]: value })); setBooked(null); setError(''); };
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(''); setBooked(null);
    if (!form.originHubId || !form.destinationCity.trim() || estimatedCharge === null) {
      setError('Choose an origin hub, enter a destination city, and use a weight from 0.1 to 30 kg.');
      setWeightTouched(true);
      notify('Please complete the booking fields correctly.', 'error');
      setBusy(false);
      return;
    }
    try {
      const parcel = await api('/parcels', { method: 'POST', body: JSON.stringify({ ...form, weightKg: Number(form.weightKg) }) }, token);
      setBooked(parcel);
      notify(`Parcel booked: ${parcel.trackingId}`, 'success');
      setForm(emptyForm);
      setWeightTouched(false);
    } catch (err) { if (err.status === 401) logout(); else { setError(err.message); notify(err.message, 'error'); } } finally { setBusy(false); }
  }
  const weightError = weightTouched && form.weightKg !== '' && !weightValid ? 'Enter a weight from 0.1 to 30 kg.' : '';
  return <main className="page">
    <PageHeader eyebrow="NEW SHIPMENT" title="Book a parcel" description="Choose an origin and see the charge before you confirm."/>
    <div className="booking-layout">
      <form id="booking-form" className="card booking-form" onSubmit={submit} noValidate>
        <section className="form-section">
          <div className="form-section-head"><span className="step">1</span><div><h2>Route</h2><p>Where the parcel starts and where it is going.</p></div></div>
          <div className="form-grid">
            <Field label="Origin hub" icon="warehouse" error={hubError}><Select value={form.originHubId} disabled={hubsLoading} placeholder={hubsLoading ? 'Loading hubs…' : 'Select an operational hub'} optionIcon="warehouse" onChange={value => setField('originHubId', value)}
              options={hubs.map(hub => ({ value: hub._id, label: hub.name, description: hub.city, disabled: !hub.isOperational, badge: hub.isOperational ? null : 'Closed' }))}/></Field>
            <Field label="Destination city" icon="mapPin"><input value={form.destinationCity} onChange={e => setField('destinationCity', e.target.value)} placeholder="e.g. Surat" autoComplete="address-level2"/></Field>
          </div>
        </section>
        <section className="form-section">
          <div className="form-section-head"><span className="step">2</span><div><h2>Package</h2><p>Weight must be between 0.1 kg and 30 kg.</p></div></div>
          <div className="weight-row">
            <Field label="Weight" icon="scale" error={weightError} trailing={<span className="field-suffix">kg</span>}><input type="number" inputMode="decimal" min="0.1" max="30" step="0.1" value={form.weightKg} placeholder="0.0" onBlur={() => setWeightTouched(true)} onChange={e => setField('weightKg', e.target.value)}/></Field>
            <div className="chip-group"><span className="field-label">Quick select</span><div className="chip-row" role="group" aria-label="Common weights">{WEIGHT_PRESETS.map(preset => <button type="button" key={preset} className={`chip${form.weightKg !== '' && weight === preset ? ' is-active' : ''}`} aria-pressed={form.weightKg !== '' && weight === preset} onClick={() => setField('weightKg', String(preset))}>{preset} kg</button>)}</div></div>
          </div>
        </section>
        <section className="form-section">
          <div className="form-section-head"><span className="step">3</span><div><h2>Service</h2><p>Pick how quickly the parcel should travel.</p></div></div>
          <div className="service-options" role="radiogroup" aria-label="Service type">{SERVICES.map(service => <label key={service.value} className={`service-option ${service.value}${form.serviceType === service.value ? ' selected' : ''}`}>
            <input type="radio" className="sr-only" name="serviceType" value={service.value} checked={form.serviceType === service.value} onChange={e => setField('serviceType', e.target.value)}/>
            <span className="service-icon"><Icon name={service.icon} size={20}/></span>
            <span className="service-text"><strong>{service.title}<em>{service.rate}</em></strong><small>{service.text}</small></span>
            <span className="service-check"><Icon name="check" size={12} strokeWidth={3.5}/></span>
          </label>)}</div>
        </section>
      </form>
      <aside className="summary" aria-live="polite">
        <div className="summary-card">{booked ? <div className="booked">
          <div className="booked-icon"><Icon name="check" size={28} strokeWidth={3}/></div>
          <h2>Parcel booked</h2>
          <p>Your shipment is confirmed. Keep the tracking ID handy.</p>
          <div className="booked-id"><span className="label-xs">Tracking ID</span><div><code>{booked.trackingId}</code><CopyButton value={booked.trackingId}/></div></div>
          <dl className="summary-list">
            <div><dt>From</dt><dd>{bookedHub ? `${bookedHub.name}, ${bookedHub.city}` : '—'}</dd></div>
            <div><dt>To</dt><dd>{booked.destinationCity}</dd></div>
            <div><dt>Package</dt><dd>{booked.weightKg} kg · {booked.serviceType === 'express' ? 'Express' : 'Standard'}</dd></div>
            <div className="total"><dt>Charged</dt><dd>{rupees(booked.charge)}</dd></div>
          </dl>
          <div className="summary-actions">
            <Link to="/my-parcels" className="btn btn-light btn-block">Track in My parcels<Icon name="arrowRight" size={17}/></Link>
            <button type="button" className="btn btn-ghost-light btn-block" onClick={() => setBooked(null)}><Icon name="plus" size={17}/>Book another parcel</button>
          </div>
        </div> : <>
          <div className="summary-head"><span className="eyebrow eyebrow-light">YOUR ESTIMATE</span><span className={`service-tag ${form.serviceType}`}>{form.serviceType === 'express' ? <><Icon name="zap" size={12}/>Express</> : 'Standard'}</span></div>
          <div className="summary-price"><span key={estimatedCharge ?? 'none'} className={`price-value${estimatedCharge === null ? ' is-empty' : ''}`}>{estimatedCharge === null ? '—' : rupees(estimatedCharge)}</span><small>Estimated charge</small></div>
          <div className="summary-route">
            <div><small>From</small><strong>{selectedHub ? selectedHub.city : 'Select hub'}</strong>{selectedHub && <span>{selectedHub.name}</span>}</div>
            <span className="summary-route-icon"><Icon name="arrowRight" size={16}/></span>
            <div className="to"><small>To</small><strong>{form.destinationCity.trim() || 'Destination'}</strong></div>
          </div>
          <dl className="summary-list">
            <div><dt>Base fare</dt><dd>₹50</dd></div>
            <div><dt>Weight {weightValid ? `(${weight} kg × ₹20)` : '(₹20 per kg)'}</dt><dd>{weightValid ? rupees(weightCharge) : '—'}</dd></div>
            <div><dt>Express (1.5×)</dt><dd>{form.serviceType === 'express' ? (weightValid ? `+${rupees(expressExtra)}` : '—') : 'Not added'}</dd></div>
          </dl>
          <p className="summary-note"><Icon name="info" size={14}/>Final amount is calculated by the server.</p>
          {error && <div className="alert alert-error" role="alert"><Icon name="alert" size={18}/><span>{error}</span></div>}
          <button type="submit" form="booking-form" className="btn btn-accent btn-lg btn-block" disabled={busy}>{busy ? <><span className="spinner"/>Booking…</> : <>Confirm booking<Icon name="arrowRight" size={18}/></>}</button>
        </>}</div>
      </aside>
    </div>
  </main>;
}
