import { createContext, useContext, useState } from 'react';
import api from '../api';

const AuthContext = createContext(null);
const TOKEN_KEY = 'noorah_admin_token';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [username, setUsername] = useState(() => localStorage.getItem('noorah_admin_username'));

  async function login(usernameInput, password) {
    const { data } = await api.post('/auth/login', { username: usernameInput, password });
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem('noorah_admin_username', data.username);
    setToken(data.token);
    setUsername(data.username);
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem('noorah_admin_username');
    setToken(null);
    setUsername(null);
  }

  return (
    <AuthContext.Provider value={{ token, username, isAuthenticated: !!token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
