import { useId, useState } from 'react';
import Field from './Field.jsx';
import Icon from './Icon.jsx';
import Modal from './Modal.jsx';

export default function AddHubDialog({ onCreate, onClose }) {
  const [form, setForm] = useState({ name: '', city: '', pincode: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);
  const id = useId();

  async function submit(event) {
    event.preventDefault();
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Enter a pickup point name.';
    if (!form.city.trim()) nextErrors.city = 'Enter a city.';
    if (!/^\d{6}$/.test(form.pincode)) nextErrors.pincode = 'Enter exactly six digits.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setSaving(true); setServerError('');
    try { await onCreate({ name: form.name.trim(), city: form.city.trim(), pincode: form.pincode }); }
    catch (error) { setServerError(error.message || 'Unable to create pickup point.'); }
    finally { setSaving(false); }
  }
  function change(field, value) {
    setForm(current => ({ ...current, [field]: value }));
    setErrors(current => ({ ...current, [field]: '' }));
    setServerError('');
  }
  return <Modal className="hub-dialog" labelledBy={`${id}-title`} onClose={onClose} locked={saving}>
    <span className="modal-icon primary"><Icon name="warehouse" size={22}/></span>
    <span className="eyebrow">PICKUP NETWORK</span>
    <h2 id={`${id}-title`}>Add pickup point</h2>
    <p>The new pickup point will be available for customer bookings immediately.</p>
    <form className="modal-form" onSubmit={submit} noValidate>
      <Field label="Pickup point name" icon="warehouse" error={errors.name}><input value={form.name} maxLength={80} placeholder="e.g. Surat Central" onChange={event => change('name', event.target.value)}/></Field>
      <div className="field-row">
        <Field label="City" icon="mapPin" error={errors.city}><input value={form.city} maxLength={80} placeholder="e.g. Surat" onChange={event => change('city', event.target.value)}/></Field>
        <Field label="Pincode" icon="mail" error={errors.pincode} hint={`${form.pincode.length}/6`}><input inputMode="numeric" value={form.pincode} maxLength={6} placeholder="6 digits" onChange={event => change('pincode', event.target.value.replace(/\D/g, '').slice(0, 6))}/></Field>
      </div>
      {serverError && <div className="alert alert-error" role="alert"><Icon name="alert" size={18}/><span>{serverError}</span></div>}
      <div className="modal-actions">
        <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
        <button className="btn btn-primary" disabled={saving}>{saving ? <><span className="spinner"/>Adding…</> : <><Icon name="plus" size={17}/>Add pickup point</>}</button>
      </div>
    </form>
  </Modal>;
}
