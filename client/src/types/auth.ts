export interface GitHubUser {
  login: string;
  name: string | null;
  avatar_url: string;
}

export type AuthProvider = 'github' | 'anthropic' | 'both';

export interface AuthState {
  authenticated: boolean;
  tokenSource: 'oauth' | 'pat' | 'anthropic' | 'skip' | null;
  user: GitHubUser | null;
  hasOAuthConfig: boolean;
  hasPATFallback: boolean;
  hasAnthropicKey: boolean;
  loading: boolean;
}
