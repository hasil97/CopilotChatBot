interface Props {
  user: { login: string; name: string | null; avatar_url: string } | null;
  tokenSource: string | null;
  onLogout: () => void;
  onToggleStatus: () => void;
  statusOpen: boolean;
}

export function Header({ user, tokenSource, onLogout, onToggleStatus, statusOpen }: Props) {
  return (
    <header className="flex items-center justify-between px-4 py-2 bg-gray-900 border-b border-gray-700">
      <div className="flex items-center gap-3">
        <svg className="w-8 h-8 text-white" viewBox="0 0 16 16" fill="currentColor">
          <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
        </svg>
        <h1 className="text-lg font-semibold text-white">Copilot Chat Bot</h1>
        <span className="text-xs px-2 py-0.5 rounded bg-blue-600 text-white">POC</span>
      </div>

      <div className="flex items-center gap-3">
        {tokenSource && (
          <span className="text-xs text-gray-400">
            via {tokenSource === 'oauth' ? 'OAuth' : 'PAT'}
          </span>
        )}

        {user && (
          <div className="flex items-center gap-2">
            <img
              src={user.avatar_url}
              alt={user.login}
              className="w-6 h-6 rounded-full"
            />
            <span className="text-sm text-gray-300">{user.name || user.login}</span>
          </div>
        )}

        <button
          onClick={onToggleStatus}
          className={`px-3 py-1 text-xs rounded border ${
            statusOpen
              ? 'border-blue-500 bg-blue-500/20 text-blue-400'
              : 'border-gray-600 text-gray-400 hover:text-gray-300'
          }`}
        >
          {statusOpen ? '✕ Debug' : '⚙ Debug'}
        </button>

        {(user || tokenSource) && (
          <button
            onClick={onLogout}
            className="px-3 py-1 text-xs text-gray-400 border border-gray-600 rounded hover:text-red-400 hover:border-red-500"
          >
            Logout
          </button>
        )}
      </div>
    </header>
  );
}
