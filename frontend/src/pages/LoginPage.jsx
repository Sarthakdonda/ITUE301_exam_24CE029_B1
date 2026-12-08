import { useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { useFeedback } from '../FeedbackContext.jsx';
import Field from '../components/Field.jsx';
import Icon from '../components/Icon.jsx';
import { ProgressTrack, StatusPill } from '../components/Status.jsx';

const emptyForm = { name: '', email: '', phone: '', password: '', confirmPassword: '' };
const features = [
  { icon: 'wallet', title: 'Upfront pricing', text: '₹50 base + ₹20 per kg, shown before you confirm.' },
  { icon: 'route', title: 'Status at every step', text: 'Follow each parcel from booking to doorstep.' },
  { icon: 'shieldCheck', title: 'Private by default', text: 'Only you can see and cancel your shipments.' }
];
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
  const [searchParams, setSearchParams] = useSearchParams();
  const mode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const [formMode, setFormMode] = useState(mode);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const { notify } = useFeedback();
  const navigate = useNavigate();
  const location = useLocation();
  if (formMode !== mode) { setFormMode(mode); setForm(emptyForm); setErrors({}); setServerError(''); setShowPassword(false); }
  const switchMode = next => { if (next !== mode) setSearchParams(next === 'register' ? { mode: 'register' } : {}, { replace: true, state: location.state }); };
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
  const passwordToggle = <button type="button" className="field-action" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}><Icon name={showPassword ? 'eyeOff' : 'eye'} size={18}/></button>;
  return <div className="auth">
    <aside className="auth-hero">
      <div className="auth-hero-inner">
        <span className="hero-badge"><span className="hero-badge-dot"/>FAST, CLEAR, CONNECTED</span>
        <h1>Every parcel has a story. <span>Follow yours.</span></h1>
        <p className="hero-lead">Book deliveries, track progress, and keep every handoff in view.</p>
        <ul className="hero-features">{features.map(feature => <li key={feature.title}><span className="hero-feature-icon"><Icon name={feature.icon} size={18}/></span><div className="hero-feature-text"><strong>{feature.title}</strong><span>{feature.text}</span></div></li>)}</ul>
        <div className="hero-preview" aria-hidden="true">
          <div className="preview-head"><div><span className="preview-label">Tracking preview</span><strong>SP1796 •••• 3058</strong></div><StatusPill status="out-for-delivery"/></div>
          <div className="preview-route"><div><small>From</small><b>Anand</b></div><span className="preview-line"><span className="preview-truck"><Icon name="truck" size={15}/></span></span><div className="to"><small>To</small><b>Surat</b></div></div>
          <ProgressTrack status="out-for-delivery"/>
        </div>
      </div>
    </aside>
    <section className="auth-panel">
      <div className="auth-card">
        <span className="eyebrow">WELCOME TO SWIFTPARCEL</span>
        <h2>{mode === 'login' ? 'Sign in to your account' : 'Create your account'}</h2>
        <p className="muted">{mode === 'login' ? 'Enter your account details to continue.' : 'Start booking your parcels in minutes.'}</p>
        <div className="segmented" data-active={mode}>
          <span className="segmented-thumb" aria-hidden="true"/>
          <button type="button" aria-pressed={mode === 'login'} onClick={() => switchMode('login')}>Sign in</button>
          <button type="button" aria-pressed={mode === 'register'} onClick={() => switchMode('register')}>Create account</button>
        </div>
        <form className="auth-form" onSubmit={submit} noValidate>
          {mode === 'register' && <>
            <Field label="Full name" icon="user" error={errors.name}><input autoComplete="name" value={form.name} maxLength={60} onChange={e => setField('name', e.target.value.replace(/[^\p{L} ]/gu, ''))} placeholder="Your full name"/></Field>
            <Field label="Mobile number" icon="phone" error={errors.phone} hint={`${form.phone.length}/10 digits`}><input inputMode="numeric" autoComplete="tel" value={form.phone} maxLength={10} onChange={e => setField('phone', e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="10 digit number"/></Field>
          </>}
          <Field label="Email address" icon="mail" error={errors.email}><input type="email" autoComplete="email" value={form.email} onChange={e => setField('email', e.target.value)} placeholder="you@example.com"/></Field>
          <div className={mode === 'register' ? 'field-row' : 'field-stack'}>
            <Field label="Password" icon="lock" error={errors.password} trailing={passwordToggle}><input type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={form.password} onChange={e => setField('password', e.target.value)} placeholder={mode === 'login' ? 'Enter password' : 'Min. 8 characters'}/></Field>
            {mode === 'register' && <Field label="Confirm password" icon="lock" error={errors.confirmPassword}><input type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={form.confirmPassword} onChange={e => setField('confirmPassword', e.target.value)} placeholder="Repeat password"/></Field>}
          </div>
          {serverError && <div className="alert alert-error" role="alert"><Icon name="alert" size={18}/><span>{serverError}</span></div>}
          <button className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy ? <><span className="spinner"/>Please wait…</> : <>{mode === 'login' ? 'Sign in' : 'Create account'}<Icon name="arrowRight" size={18}/></>}</button>
        </form>
        <p className="auth-foot">{mode === 'login'
          ? <>New to SwiftParcel? <button type="button" className="link-btn" onClick={() => switchMode('register')}>Create an account</button></>
          : <>Already have an account? <button type="button" className="link-btn" onClick={() => switchMode('login')}>Sign in</button></>}</p>
        {mode === 'login' && <p className="auth-note"><Icon name="shield" size={14}/>Agents and admins use this same sign-in.</p>}
      </div>
    </section>
  </div>;
}
