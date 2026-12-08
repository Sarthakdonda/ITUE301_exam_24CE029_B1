import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => {
    try { return JSON.parse(localStorage.getItem('swiftparcel-auth')) || { token: null, user: null }; }
    catch { return { token: null, user: null }; }
  });
  const login = (token, user) => {
    const next = { token, user };
    localStorage.setItem('swiftparcel-auth', JSON.stringify(next));
    setAuth(next);
  };
  const logout = () => { localStorage.removeItem('swiftparcel-auth'); setAuth({ token: null, user: null }); };
  return <AuthContext.Provider value={{ ...auth, login, logout }}>{children}</AuthContext.Provider>;
}
export function useAuth() { return useContext(AuthContext); }
