import { useEffect, useState, useCallback } from 'react';
import { registerApi, loginApi, getMeApi, telegramCallbackApi, telegramWebAppLoginApi } from '../features/auth/authApi';
import { getInitData, getLaunchReferral, isMiniApp } from '../features/telegram/miniApp';
import { AuthContext } from './AuthContextDefinition';

/**
 * AuthProvider owns the single source of truth for "who is logged in."
 *
 * On mount, it checks localStorage for a persisted token and, if found,
 * verifies it against GET /api/auth/me to hydrate the user — this is
 * what makes login persistent across page reloads/browser restarts.
 *
 * `isLoading` distinguishes "we don't know yet" from "we know there's
 * no user" — without this, ProtectedRoute would flash a redirect to
 * /login on every page refresh before the token check completes.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    // Inside the Telegram Mini App: no login screen — Telegram vouches for the user.
    const signInFromTelegram = async () => {
      try {
        const { user: tgUser, token } = await telegramWebAppLoginApi(getInitData(), getLaunchReferral());
        localStorage.setItem('token', token);
        setUser(tgUser);
      } catch {
        // Not confirmed (e.g. stale launch data): the normal login page still works.
      }
    };

    const restoreSession = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        if (isMiniApp()) await signInFromTelegram();
        setIsLoading(false);
        return;
      }

      try {
        const { user: restoredUser } = await getMeApi();
        setUser(restoredUser);
      } catch {
        // Token expired, invalid, or user deleted — clear it silently.
        localStorage.removeItem('token');
        if (isMiniApp()) await signInFromTelegram();
      } finally {
        setIsLoading(false);
      }
    };

    restoreSession();
  }, []);

  const register = useCallback(async (formData) => {
    setAuthError(null);
    const { user: newUser, token } = await registerApi(formData);
    localStorage.setItem('token', token);
    setUser(newUser);
    return newUser;
  }, []);

  const login = useCallback(async (formData) => {
    setAuthError(null);
    const { user: loggedInUser, token } = await loginApi(formData);
    localStorage.setItem('token', token);
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  // Finishes "Log in with Telegram" with the code Telegram sent back.
  const telegramLogin = useCallback(async ({ code, codeVerifier, redirectUri, referralCode }) => {
    setAuthError(null);
    const { user: tgUser, token, isNew } = await telegramCallbackApi({ code, codeVerifier, redirectUri, referralCode });
    localStorage.setItem('token', token);
    setUser(tgUser);
    return { user: tgUser, isNew };
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setUser(null);
  }, []);

  const value = {
    user,
    isAuthenticated: !!user,
    isLoading,
    authError,
    setAuthError,
    register,
    login,
    telegramLogin,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
