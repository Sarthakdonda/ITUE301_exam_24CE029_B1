import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';
import Icon, { BrandMark } from './Icon.jsx';

const ROLE_LABELS = { customer: 'Customer', agent: 'Delivery agent', admin: 'Administrator' };
function initialsOf(user) {
  const words = (user?.name || '').trim().split(/\s+/).filter(Boolean);
  if (words.length) return words.slice(0, 2).map(word => word[0]).join('').toUpperCase();
  return (user?.email?.[0] || 'U').toUpperCase();
}

export default function NavBar() {
  const { token, user, logout } = useAuth();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const staff = ['agent', 'admin'].includes(user?.role);
  const home = token ? (staff ? '/agent' : '/my-parcels') : '/';
  const links = !token ? [] : user?.role === 'customer'
    ? [{ to: '/book', label: 'Book parcel', icon: 'plus' }, { to: '/my-parcels', label: 'My parcels', icon: 'package' }]
    : staff ? [{ to: '/agent', label: user.role === 'admin' ? 'Admin dashboard' : 'Agent panel', icon: 'dashboard' }] : [];
  const onRegister = location.pathname === '/' && new URLSearchParams(location.search).get('mode') === 'register';
  const displayName = user?.name || user?.email || 'Signed in';
  const roleLabel = ROLE_LABELS[user?.role] || 'Member';

  useEffect(() => { setMenuOpen(false); }, [location.pathname, location.search, token]);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = event => { if (event.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const userChip = <div className="user-chip"><span className="avatar">{initialsOf(user)}</span><span className="user-meta"><strong title={displayName}>{displayName}</strong><small>{roleLabel}</small></span></div>;
  return <>
    <header className="nav">
      <div className="nav-inner">
        <NavLink className="brand" to={home} aria-label="SwiftParcel home"><BrandMark size={36}/><span className="brand-word">Swift<span>Parcel</span></span></NavLink>
        {token ? <>
          <nav className="nav-links" aria-label="Main">{links.map(link => <NavLink key={link.to} to={link.to} className="nav-link"><Icon name={link.icon} size={17}/>{link.label}</NavLink>)}</nav>
          <div className="nav-right">
            {userChip}
            <button type="button" className="btn btn-outline btn-sm nav-logout" onClick={() => setConfirmLogout(true)}><Icon name="logout" size={16}/>Log out</button>
            <button type="button" className="nav-toggle" aria-expanded={menuOpen} aria-controls="mobile-menu" aria-label={menuOpen ? 'Close menu' : 'Open menu'} onClick={() => setMenuOpen(open => !open)}><Icon name={menuOpen ? 'x' : 'menu'} size={22}/></button>
          </div>
        </> : <div className="nav-right">
          <span className="nav-secure"><Icon name="shieldCheck" size={16}/>Secure sign-in</span>
          <Link className="btn btn-outline btn-sm" to={onRegister ? '/' : '/?mode=register'} state={location.state}>{onRegister ? 'Sign in' : 'Create account'}</Link>
        </div>}
      </div>
      {token && menuOpen && <div id="mobile-menu" className="mobile-menu">
        <div className="mobile-user">{userChip}</div>
        {links.map(link => <NavLink key={link.to} to={link.to} className="mobile-link"><Icon name={link.icon} size={18}/>{link.label}</NavLink>)}
        <button type="button" className="btn btn-outline btn-block" onClick={() => { setMenuOpen(false); setConfirmLogout(true); }}><Icon name="logout" size={16}/>Log out</button>
      </div>}
    </header>
    {token && menuOpen && <div className="nav-scrim" onClick={() => setMenuOpen(false)}/>}
    {confirmLogout && <ConfirmDialog title="Log out?" message="You will need to sign in again to manage your parcels." confirmLabel="Log out" cancelLabel="Stay signed in" icon="logout" onClose={() => setConfirmLogout(false)} onConfirm={() => { setConfirmLogout(false); logout(); navigate('/'); }}/>}
  </>;
}
