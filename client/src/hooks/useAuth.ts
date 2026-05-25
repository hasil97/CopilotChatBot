import { useState, useEffect, useCallback } from 'react';
import { AuthState } from '../types/auth';
import { authService } from '../services/authService';

export function useAuth() {
  const [auth, setAuth] = useState<AuthState>({
    authenticated: false,
    tokenSource: null,
    user: null,
    hasOAuthConfig: false,
    hasPATFallback: false,
    hasAnthropicKey: false,
    loading: true,
  });

  const checkStatus = useCallback(async () => {
    const status = await authService.getStatus();
    setAuth(status);
  }, []);

  useEffect(() => {
    checkStatus();
  }, [checkStatus]);

  const login = useCallback(async () => {
    await authService.login();
  }, []);

  const loginWithPAT = useCallback(async (token: string) => {
    await authService.loginWithPAT(token);
    await checkStatus();
  }, [checkStatus]);

  const loginWithAnthropic = useCallback(async (apiKey: string) => {
    await authService.loginWithAnthropic(apiKey);
    await checkStatus();
  }, [checkStatus]);

  const skipLogin = useCallback(async () => {
    await authService.skipLogin();
    await checkStatus();
  }, [checkStatus]);

  const logout = useCallback(async () => {
    await authService.logout();
    setAuth({
      authenticated: false,
      tokenSource: null,
      user: null,
      hasOAuthConfig: auth.hasOAuthConfig,
      hasPATFallback: auth.hasPATFallback,
      hasAnthropicKey: false,
      loading: false,
    });
  }, [auth.hasOAuthConfig, auth.hasPATFallback]);

  return { ...auth, login, loginWithPAT, loginWithAnthropic, skipLogin, logout, refresh: checkStatus };
}
