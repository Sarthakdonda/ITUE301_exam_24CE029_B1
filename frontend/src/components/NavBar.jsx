import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';

export default function NavBar() {
  const { token, user, logout } = useAuth();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const navigate = useNavigate();
  return <><header className="nav"><NavLink className="brand" to={token ? (['agent', 'admin'].includes(user?.role) ? '/agent' : '/my-parcels') : '/'}>Swift<span>Parcel</span></NavLink><nav>
    {token && user?.role === 'customer' && <><NavLink to="/book">Book parcel</NavLink><NavLink to="/my-parcels">My parcels</NavLink></>}
    {token && ['agent', 'admin'].includes(user?.role) && <NavLink to="/agent">{user.role === 'admin' ? 'Admin dashboard' : 'Agent panel'}</NavLink>}
    {token ? <button className="text-button" onClick={() => setConfirmLogout(true)}>Log out</button> : <NavLink to="/">Log in</NavLink>}
  </nav></header>{confirmLogout && <ConfirmDialog title="Log out?" message="You will need to sign in again to manage your parcels." confirmLabel="Log out" onClose={() => setConfirmLogout(false)} onConfirm={() => { setConfirmLogout(false); logout(); navigate('/'); }}/>}</>;
}
