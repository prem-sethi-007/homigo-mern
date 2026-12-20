import { createContext, useContext, useEffect, useState } from 'react';
import { setSessionEndHandler } from '../services/api';
import { authService } from '../services/authService';
import { propertyService } from '../services/propertyService';

const TOKEN_KEY = 'homigo_token';
const AuthContext = createContext(null);

function idsFromUser(user) {
  const arr = (user && user.favorites) || [];
  return new Set(arr.map(String));
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [favoriteIds, setFavoriteIds] = useState(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSessionEndHandler(logout);
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setLoading(false);
      return;
    }
    authService
      .me()
      .then((data) => {
        setUser(data.user);
        setFavoriteIds(idsFromUser(data.user));
      })
      .catch(() => {
        // The saved token is kept: only a 401 removes it (see setSessionEndHandler).
        // A cold-starting host, network blip or 5xx must not log people out.
        setUser(null);
        setFavoriteIds(new Set());
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(email, password) {
    const { token, user } = await authService.login(email, password);
    localStorage.setItem(TOKEN_KEY, token);
    setUser(user);
    setFavoriteIds(idsFromUser(user));
  }

  async function register(fields) {
    const { token, user } = await authService.register(fields);
    localStorage.setItem(TOKEN_KEY, token);
    setUser(user);
    setFavoriteIds(idsFromUser(user));
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    setFavoriteIds(new Set());
  }

  function isFavorited(id) {
    return favoriteIds.has(String(id));
  }

  async function toggleFavorite(id) {
    const sid = String(id);
    const was = favoriteIds.has(sid);
    // Changes only this one id, so hearts tapped at the same time do not undo
    // each other.
    const mark = (saved) =>
      setFavoriteIds((current) => {
        const next = new Set(current);
        if (saved) next.add(sid);
        else next.delete(sid);
        return next;
      });
    mark(!was);
    try {
      if (was) await propertyService.removeFavorite(sid);
      else await propertyService.addFavorite(sid);
    } catch (err) {
      mark(was);
      throw err;
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        favoriteIds,
        isFavorited,
        toggleFavorite,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
