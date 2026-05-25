import { AuthState } from '../types/auth';
import { statusService } from './statusService';

const API_BASE = '/api/auth';

export const authService = {
  async getStatus(): Promise<AuthState> {
    statusService.addStep('auth-check', 'Checking authentication status');
    try {
      const res = await fetch(`${API_BASE}/status`, { credentials: 'include' });
      const data = await res.json();
      statusService.updateStep('auth-check', 'success',
        data.authenticated
          ? `Authenticated via ${data.tokenSource} as ${data.user?.login || 'user'}`
          : 'Not authenticated'
      );
      return { ...data, loading: false };
    } catch (err) {
      statusService.updateStep('auth-check', 'error', String(err));
      return {
        authenticated: false,
        tokenSource: null,
        user: null,
        hasOAuthConfig: false,
        hasPATFallback: false,
        hasAnthropicKey: false,
        loading: false,
      };
    }
  },

  async login(): Promise<void> {
    statusService.addStep('auth-login', 'Initiating GitHub OAuth login');
    try {
      const res = await fetch(`${API_BASE}/login`, { credentials: 'include' });
      const data = await res.json();
      if (data.url) {
        statusService.updateStep('auth-login', 'success', 'Redirecting to GitHub...');
        window.location.href = data.url;
      } else {
        statusService.updateStep('auth-login', 'error', data.message || 'No redirect URL received');
      }
    } catch (err) {
      statusService.updateStep('auth-login', 'error', String(err));
    }
  },

  async loginWithPAT(token: string): Promise<void> {
    statusService.addStep('auth-pat', 'Authenticating with GitHub PAT');
    const res = await fetch(`${API_BASE}/pat-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ token }),
    });
    const data = await res.json();
    if (!res.ok) {
      statusService.updateStep('auth-pat', 'error', data.message);
      throw new Error(data.message || 'PAT login failed');
    }
    statusService.updateStep('auth-pat', 'success', `Logged in as ${data.user?.login}`);
  },

  async loginWithAnthropic(apiKey: string): Promise<void> {
    statusService.addStep('auth-anthropic', 'Authenticating with Anthropic API key');
    const res = await fetch(`${API_BASE}/anthropic-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ apiKey }),
    });
    const data = await res.json();
    if (!res.ok) {
      statusService.updateStep('auth-anthropic', 'error', data.message);
      throw new Error(data.message || 'Anthropic login failed');
    }
    statusService.updateStep('auth-anthropic', 'success', 'Connected to Anthropic');
  },

  async skipLogin(): Promise<void> {
    statusService.addStep('auth-skip', 'Skipping login — using server tokens');
    const res = await fetch(`${API_BASE}/skip`, {
      method: 'POST',
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) {
      statusService.updateStep('auth-skip', 'error', data.message);
      throw new Error(data.message || 'Skip login failed');
    }
    statusService.updateStep('auth-skip', 'success', 'Using server-configured tokens');
  },

  async logout(): Promise<void> {
    statusService.addStep('auth-logout', 'Logging out');
    try {
      await fetch(`${API_BASE}/logout`, { method: 'POST', credentials: 'include' });
      statusService.updateStep('auth-logout', 'success', 'Logged out');
    } catch (err) {
      statusService.updateStep('auth-logout', 'error', String(err));
    }
  },
};
