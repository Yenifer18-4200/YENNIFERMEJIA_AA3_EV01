/**
 * Authentication context.
 * The backend returns the authenticated user (without a token), so the user is kept
 * in React state and in sessionStorage to survive a page reload in the same tab.
 */
import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const STORAGE_KEY = 'virtual_store_user';

const AuthContext = createContext(null);

/** Read the stored user, or null if there is none or the data is not valid. */
function readStoredUser() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** Provider that exposes { user, isAdmin, login, logout } to the whole application. */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);

  const login = useCallback((authenticatedUser) => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(authenticatedUser));
    setUser(authenticatedUser);
  }, []);

  const logout = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, isAdmin: user?.role === 'admin', login, logout }),
    [user, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Hook to read the authentication data from any component. */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}
