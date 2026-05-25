import { useState } from 'react';

type LoginMethod = 'select' | 'github-oauth' | 'github-pat' | 'anthropic';

interface Props {
  onLogin: () => void;
  onPATLogin: (pat: string) => Promise<void>;
  onAnthropicLogin: (apiKey: string) => Promise<void>;
  onSkip: () => void;
  hasOAuthConfig: boolean;
  hasPATFallback: boolean;
}

export function LoginScreen({ onLogin, onPATLogin, onAnthropicLogin, onSkip, hasOAuthConfig, hasPATFallback }: Props) {
  const [method, setMethod] = useState<LoginMethod>('select');
  const [pat, setPat] = useState('');
  const [anthropicKey, setAnthropicKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handlePATSubmit = async () => {
    if (!pat.trim()) return;
    setLoading(true);
    setError('');
    try {
      await onPATLogin(pat.trim());
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  };

  const handleAnthropicSubmit = async () => {
    if (!anthropicKey.trim()) return;
    setLoading(true);
    setError('');
    try {
      await onAnthropicLogin(anthropicKey.trim());
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-950 text-gray-100">
      <div className="flex flex-col items-center gap-6 p-8 border border-gray-800 rounded-lg bg-gray-900 max-w-md w-full mx-4">
        <svg className="w-16 h-16 text-white" viewBox="0 0 16 16" fill="currentColor">
          <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
        </svg>

        <h1 className="text-2xl font-bold">Copilot Chat Bot</h1>
        <p className="text-sm text-gray-400 text-center">
          A minimal GitHub Copilot Chat POC with model selection and debug visibility.
        </p>

        {error && (
          <div className="w-full p-3 bg-red-900/30 border border-red-700 rounded-lg text-sm text-red-400">
            {error}
          </div>
        )}

        {method === 'select' && (
          <div className="w-full flex flex-col gap-3">
            {/* GitHub OAuth */}
            {hasOAuthConfig && (
              <button
                onClick={onLogin}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors"
              >
                <svg className="w-5 h-5" viewBox="0 0 16 16" fill="currentColor">
                  <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
                </svg>
                Sign in with GitHub OAuth
              </button>
            )}

            {/* GitHub PAT */}
            <button
              onClick={() => setMethod('github-pat')}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors"
            >
              <svg className="w-5 h-5" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
              </svg>
              Sign in with GitHub PAT
            </button>

            {/* Anthropic */}
            <button
              onClick={() => setMethod('anthropic')}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-orange-700 hover:bg-orange-600 text-white rounded-lg font-medium transition-colors"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714a2.25 2.25 0 00.659 1.591L19 14.5M14.25 3.104c.251.023.501.05.75.082M19 14.5l-1.591-1.591a2.25 2.25 0 00-1.591-.659H8.182a2.25 2.25 0 00-1.591.659L5 14.5m14 0v4.25a2.25 2.25 0 01-2.25 2.25H7.25A2.25 2.25 0 015 18.75V14.5" />
              </svg>
              Use Anthropic API Key
            </button>

            {/* Skip login */}
            <div className="relative my-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-700"></div>
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-gray-900 px-2 text-gray-500">or</span>
              </div>
            </div>

            <button
              onClick={onSkip}
              className="w-full text-sm text-gray-500 hover:text-gray-300 py-2 transition-colors"
            >
              Skip login (use server-configured tokens)
            </button>

            {hasPATFallback && (
              <div className="w-full p-2 bg-blue-900/20 border border-blue-800 rounded text-xs text-blue-400 text-center">
                Server has a GitHub PAT configured — skip login to use it automatically.
              </div>
            )}
          </div>
        )}

        {/* GitHub PAT form */}
        {method === 'github-pat' && (
          <div className="w-full flex flex-col gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">GitHub Personal Access Token</label>
              <input
                type="password"
                value={pat}
                onChange={(e) => setPat(e.target.value)}
                placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-blue-500"
                onKeyDown={(e) => e.key === 'Enter' && handlePATSubmit()}
              />
              <p className="mt-1 text-xs text-gray-500">
                Needs access to GitHub Models API. Create one at{' '}
                <a href="https://github.com/settings/tokens" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">
                  github.com/settings/tokens
                </a>
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => { setMethod('select'); setError(''); }}
                className="px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors"
              >
                ← Back
              </button>
              <button
                onClick={handlePATSubmit}
                disabled={!pat.trim() || loading}
                className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium text-sm transition-colors"
              >
                {loading ? 'Verifying...' : 'Connect'}
              </button>
            </div>
          </div>
        )}

        {/* Anthropic API key form */}
        {method === 'anthropic' && (
          <div className="w-full flex flex-col gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Anthropic API Key</label>
              <input
                type="password"
                value={anthropicKey}
                onChange={(e) => setAnthropicKey(e.target.value)}
                placeholder="sk-ant-xxxxxxxxxxxxxxxxxxxx"
                className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-blue-500"
                onKeyDown={(e) => e.key === 'Enter' && handleAnthropicSubmit()}
              />
              <p className="mt-1 text-xs text-gray-500">
                Get your API key from{' '}
                <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">
                  console.anthropic.com
                </a>
              </p>
            </div>
            <p className="text-xs text-gray-500">
              Using Anthropic gives you access to Claude models directly. GitHub models (GPT-4, etc.) won't be available without a GitHub token.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => { setMethod('select'); setError(''); }}
                className="px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors"
              >
                ← Back
              </button>
              <button
                onClick={handleAnthropicSubmit}
                disabled={!anthropicKey.trim() || loading}
                className="flex-1 px-4 py-2 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium text-sm transition-colors"
              >
                {loading ? 'Verifying...' : 'Connect'}
              </button>
            </div>
          </div>
        )}

        <div className="w-full mt-4 p-3 bg-gray-800 rounded-lg text-xs text-gray-500">
          <p className="font-medium text-gray-400 mb-2">Providers available:</p>
          <ul className="space-y-1">
            <li className={hasOAuthConfig ? 'text-green-500' : 'text-gray-500'}>
              {hasOAuthConfig ? '✓' : '○'} GitHub OAuth configured
            </li>
            <li className={hasPATFallback ? 'text-green-500' : 'text-gray-500'}>
              {hasPATFallback ? '✓' : '○'} GitHub PAT on server
            </li>
            <li className="text-gray-500">
              ○ Anthropic API (enter key above)
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
