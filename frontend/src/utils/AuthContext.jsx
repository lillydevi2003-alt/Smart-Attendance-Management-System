import { createContext, useContext, useState, useEffect } from 'react';
import api from './api';

const AuthContext = createContext(null);

const getSafeUser = () => {
  try {
    const u = localStorage.getItem('user');
    if (!u || u === 'undefined') return null;
    const parsed = JSON.parse(u);
    if (parsed && !parsed.name && parsed.full_name) {
      parsed.name = parsed.full_name;
    }
    return parsed;
  } catch {
    return null;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(getSafeUser);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      api.get('/auth/me').then(r => {
        const u = r.data;
        if (u && !u.name && u.full_name) {
          u.name = u.full_name;
        }
        setUser(u);
        localStorage.setItem('user', JSON.stringify(u));
      })
        .catch(() => { localStorage.clear(); setUser(null); })
        .finally(() => setLoading(false));
    } else { setLoading(false); }
  }, []);

  const login = async (username, password) => {
    const r = await api.post('/auth/login', { username, password });
    localStorage.setItem('token', r.data.token);
    localStorage.setItem('user', JSON.stringify(r.data.user));
    setUser(r.data.user);
    return r.data.user;
  };

  const logout = () => {
    localStorage.clear(); setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading, isAdmin: user?.role === 'admin' }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
