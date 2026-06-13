import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

/**
 * Returns { user, loading, login, logout } from AuthContext.
 * Throws if used outside <AuthProvider>.
 *
 * Usage:
 *   const { user, logout } = useAuth();
 */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return ctx;
}