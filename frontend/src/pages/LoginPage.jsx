import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { useFeedback } from '../FeedbackContext.jsx';

const emptyForm = { name: '', email: '', phone: '', password: '', confirmPassword: '' };
function validate(form, mode) {
  const errors = {};
  if (mode === 'register') {
    if (!/^[\p{L}]+(?: [\p{L}]+)*$/u.test(form.name.trim()) || form.name.trim().length < 2) errors.name = 'Enter a name using letters and spaces only.';
    if (!/^\d{10}$/.test(form.phone)) errors.phone = 'Enter exactly 10 digits.';
  }
  if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errors.email = 'Enter a valid email address.';
  if (!form.password) errors.password = 'Enter your password.';
  else if (mode === 'register' && form.password.length < 8) errors.password = 'Use at least 8 characters.';
  if (mode === 'register' && form.confirmPassword !== form.password) errors.confirmPassword = 'Passwords do not match.';
  return errors;
}

export default function LoginPage() {
  const [mode, setMode] = useState(() => new URLSearchParams(window.location.search).get('mode') === 'register' ? 'register' : 'login');
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const { notify } = useFeedback();
  const navigate = useNavigate();
  const location = useLocation();
  const setField = (key, value) => { setForm(current => ({ ...current, [key]: value })); setErrors(current => ({ ...current, [key]: '' })); setServerError(''); };
  async function submit(event) {
    event.preventDefault();
    const nextErrors = validate(form, mode);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) { notify('Please fix the highlighted fields.', 'error'); return; }
    setBusy(true); setServerError('');
    try {
      if (mode === 'register') await api('/auth/register', { method: 'POST', body: JSON.stringify({ name: form.name.trim(), email: form.email.trim(), phone: form.phone, password: form.password }) });
      const { token, customer } = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email: form.email.trim(), password: form.password }) });
      login(token, customer);
      notify(mode === 'register' ? 'Account created. Welcome to SwiftParcel!' : 'Signed in successfully.', 'success');
      navigate(location.state?.from?.pathname || (['agent', 'admin'].includes(customer.role) ? '/agent' : '/my-parcels'), { replace: true });
    } catch (err) { setServerError(err.message); notify(err.message, 'error'); }
    finally { setBusy(false); }
  }
  return <div className="auth-layout"><div className="hero"><span className="eyebrow">FAST, CLEAR, CONNECTED</span><h1>Every parcel has a story. Follow yours.</h1><p>Book deliveries, track progress, and keep every handoff in view.</p><div className="hero-art"><span>●</span><div className="route-line"/><span>📦</span><div className="route-line"/><span>⌖</span></div></div>
    <section className="form-panel"><span className="eyebrow">WELCOME TO SWIFTPARCEL</span><h2>{mode === 'login' ? 'Sign in' : 'Create account'}</h2><p className="muted">{mode === 'login' ? 'Enter your account details to continue.' : 'Start booking your parcels in minutes.'}</p>
      <form onSubmit={submit} noValidate>{mode === 'register' && <><label>Name<input autoComplete="name" value={form.name} maxLength={60} onChange={e => setField('name', e.target.value.replace(/[^\p{L} ]/gu, ''))} placeholder="Your full name" className={errors.name ? 'invalid' : ''}/>{errors.name && <small className="field-error">{errors.name}</small>}</label>
        <label>Mobile number<input inputMode="numeric" autoComplete="tel" value={form.phone} maxLength={10} onChange={e => setField('phone', e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="10 digit number" className={errors.phone ? 'invalid' : ''}/><span className="field-hint">{form.phone.length}/10 digits</span>{errors.phone && <small className="field-error">{errors.phone}</small>}</label></>}
      <label>Email<input type="email" autoComplete="email" value={form.email} onChange={e => setField('email', e.target.value)} placeholder="you@example.com" className={errors.email ? 'invalid' : ''}/>{errors.email && <small className="field-error">{errors.email}</small>}</label>
      <div className={mode === 'register' ? 'password-row' : ''}><label>Password<div className="password-input"><input type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={form.password} onChange={e => setField('password', e.target.value)} placeholder="Enter password" className={errors.password ? 'invalid' : ''}/></div>{errors.password && <small className="field-error">{errors.password}</small>}</label>
      {mode === 'register' && <label>Confirm password<input type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={form.confirmPassword} onChange={e => setField('confirmPassword', e.target.value)} placeholder="Repeat password" className={errors.confirmPassword ? 'invalid' : ''}/>{errors.confirmPassword && <small className="field-error">{errors.confirmPassword}</small>}</label>}</div>
      <label className="check-label"><input type="checkbox" checked={showPassword} onChange={e => setShowPassword(e.target.checked)}/>Show password</label>
      {serverError && <p className="error" role="alert">{serverError}</p>}<button className="primary" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button></form>
      <button className="switch" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErrors({}); setServerError(''); setForm(emptyForm); setShowPassword(false); }}>{mode === 'login' ? 'New here? Create an account' : 'Have an account? Sign in'}</button></section></div>;
}
