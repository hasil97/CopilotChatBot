import { useState } from 'react';
import { useAuth } from './hooks/useAuth';
import { useChat } from './hooks/useChat';
import { useStatus } from './hooks/useStatus';
import { useDevOps } from './hooks/useDevOps';
import { Header } from './components/Header';
import { LoginScreen } from './components/LoginScreen';
import { ChatWindow } from './components/ChatWindow';
import { StatusPanel } from './components/StatusPanel';
import { ModelSelector } from './components/ModelSelector';
import { DevOpsPanel } from './components/DevOpsPanel';

export default function App() {
  const auth = useAuth();
  const chat = useChat();
  const status = useStatus();
  const devops = useDevOps();
  const [statusOpen, setStatusOpen] = useState(true);
  const [devopsOpen, setDevopsOpen] = useState(false);

  // Loading state
  if (auth.loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-950 text-gray-400">
        <div className="flex items-center gap-3">
          <svg className="w-6 h-6 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <span>Checking authentication...</span>
        </div>
      </div>
    );
  }

  // Not authenticated
  if (!auth.authenticated) {
    return (
      <LoginScreen
        onLogin={auth.login}
        onPATLogin={auth.loginWithPAT}
        onAnthropicLogin={auth.loginWithAnthropic}
        onSkip={auth.skipLogin}
        hasOAuthConfig={auth.hasOAuthConfig}
        hasPATFallback={auth.hasPATFallback}
      />
    );
  }

  // Authenticated — main app
  return (
    <div className="flex flex-col h-screen bg-gray-950">
      <Header
        user={auth.user}
        tokenSource={auth.tokenSource}
        onLogout={auth.logout}
        onToggleStatus={() => setStatusOpen(!statusOpen)}
        statusOpen={statusOpen}
      />

      {/* Toolbar */}
      <div className="flex items-center gap-3 px-4 py-2 bg-gray-900/50 border-b border-gray-800">
        <ModelSelector
          selectedModel={chat.selectedModel}
          onSelect={chat.setSelectedModel}
          tokenSource={auth.tokenSource}
        />

        <label className="flex items-center gap-1.5 text-xs text-gray-500 cursor-pointer">
          <input
            type="checkbox"
            checked={chat.useMock}
            onChange={(e) => chat.setUseMock(e.target.checked)}
            className="rounded bg-gray-700 border-gray-600 text-blue-600 focus:ring-0 focus:ring-offset-0"
          />
          Mock mode
        </label>

        <button
          onClick={() => setDevopsOpen(!devopsOpen)}
          className={`text-xs px-3 py-1 rounded border ${
            devopsOpen
              ? 'border-purple-500 bg-purple-500/20 text-purple-400'
              : 'border-gray-600 text-gray-500 hover:text-gray-300'
          }`}
        >
          {devopsOpen ? '✕ DevOps' : '⚡ DevOps'}
        </button>

        <button
          onClick={chat.clearChat}
          className="ml-auto text-xs text-gray-500 hover:text-gray-300"
        >
          + New chat
        </button>
      </div>

      {/* Main content */}
      <div className="flex flex-1 min-h-0">
        <ChatWindow
          messages={chat.messages}
          isLoading={chat.isLoading}
          selectedModel={chat.selectedModel}
          onSend={chat.sendMessage}
          lastError={chat.lastError}
        />

        {devopsOpen && (
          <DevOpsPanel
            config={devops.config}
            pullRequests={devops.pullRequests}
            selectedPR={devops.selectedPR}
            filter={devops.filter}
            loading={devops.loading}
            error={devops.error}
            onLoadPRs={devops.loadPullRequests}
            onSelectPR={devops.loadPRDetail}
            onClosePR={devops.closePRDetail}
            onChangeFilter={devops.changeFilter}
            onAddComment={devops.addComment}
            onReplyToThread={devops.replyToThread}
            onVote={devops.votePR}
          />
        )}

        {statusOpen && (
          <StatusPanel steps={status.steps} onReset={status.reset} />
        )}
      </div>
    </div>
  );
}
