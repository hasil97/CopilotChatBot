import { useState } from 'react';
import {
  DevOpsConfig,
  DevOpsPullRequest,
  DevOpsPRDetail,
  DevOpsError,
  DevOpsThread,
  PRListFilter,
} from '../types/devops';

interface Props {
  config: DevOpsConfig | null;
  pullRequests: DevOpsPullRequest[];
  selectedPR: DevOpsPRDetail | null;
  filter: PRListFilter;
  loading: boolean;
  error: DevOpsError | null;
  onLoadPRs: (filter?: PRListFilter) => void;
  onSelectPR: (repoId: string, prId: number) => void;
  onClosePR: () => void;
  onChangeFilter: (filter: PRListFilter) => void;
  onAddComment: (content: string, filePath?: string, line?: number) => void;
  onReplyToThread: (threadId: number, content: string) => void;
  onVote: (vote: number) => void;
}

export function DevOpsPanel({
  config,
  pullRequests,
  selectedPR,
  filter,
  loading,
  error,
  onLoadPRs,
  onSelectPR,
  onClosePR,
  onChangeFilter,
  onAddComment,
  onReplyToThread,
  onVote,
}: Props) {
  if (!config?.configured) {
    return (
      <div className="w-80 border-l border-gray-800 bg-gray-900/50 p-4 overflow-y-auto">
        <h2 className="text-sm font-semibold text-gray-300 mb-3">Azure DevOps</h2>
        <div className="text-xs text-gray-500 space-y-2">
          <p>Azure DevOps is not configured.</p>
          <p>Add these to your <code className="text-gray-400">.env</code> file:</p>
          <pre className="bg-gray-800 p-2 rounded text-gray-400 whitespace-pre-wrap">
{`ADO_PAT=your-personal-access-token
ADO_ORG=your-organization
ADO_PROJECT=your-project`}
          </pre>
        </div>
      </div>
    );
  }

  if (selectedPR) {
    return (
      <PRDetailView
        pr={selectedPR}
        loading={loading}
        onClose={onClosePR}
        onAddComment={onAddComment}
        onReplyToThread={onReplyToThread}
        onVote={onVote}
      />
    );
  }

  return (
    <PRListView
      pullRequests={pullRequests}
      filter={filter}
      loading={loading}
      error={error}
      config={config}
      onLoadPRs={onLoadPRs}
      onSelectPR={onSelectPR}
      onChangeFilter={onChangeFilter}
    />
  );
}

// ─── PR List ────────────────────────────────────────────────────────────────

function PRListView({
  pullRequests,
  filter,
  loading,
  error,
  config,
  onLoadPRs,
  onSelectPR,
  onChangeFilter,
}: {
  pullRequests: DevOpsPullRequest[];
  filter: PRListFilter;
  loading: boolean;
  error: DevOpsError | null;
  config: DevOpsConfig;
  onLoadPRs: (filter?: PRListFilter) => void;
  onSelectPR: (repoId: string, prId: number) => void;
  onChangeFilter: (filter: PRListFilter) => void;
}) {
  return (
    <div className="w-80 border-l border-gray-800 bg-gray-900/50 flex flex-col overflow-hidden">
      <div className="p-3 border-b border-gray-800">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-semibold text-gray-300">Pull Requests</h2>
          <span className="text-[10px] text-gray-600">{config.organization}/{config.project}</span>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-1">
          {(['assigned', 'mine', 'all'] as PRListFilter[]).map((f) => (
            <button
              key={f}
              onClick={() => onChangeFilter(f)}
              className={`px-2 py-1 text-xs rounded ${
                filter === f
                  ? 'bg-blue-600/30 text-blue-400 border border-blue-500/50'
                  : 'text-gray-500 hover:text-gray-300 border border-transparent'
              }`}
            >
              {f === 'assigned' ? 'Assigned' : f === 'mine' ? 'Created' : 'All'}
            </button>
          ))}
        </div>
      </div>

      {/* Load button / status */}
      {pullRequests.length === 0 && !loading && (
        <div className="p-3">
          <button
            onClick={() => onLoadPRs()}
            className="w-full px-3 py-2 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded"
          >
            Load Pull Requests
          </button>
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center p-4">
          <svg className="w-5 h-5 animate-spin text-gray-500" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        </div>
      )}

      {error && (
        <div className="mx-3 mt-2 p-2 bg-red-900/30 border border-red-700 rounded text-xs text-red-400">
          {error.message}
        </div>
      )}

      {/* PR list */}
      <div className="flex-1 overflow-y-auto">
        {pullRequests.map((pr) => (
          <button
            key={pr.pullRequestId}
            onClick={() => onSelectPR(pr.repository.id, pr.pullRequestId)}
            className="w-full text-left p-3 border-b border-gray-800/50 hover:bg-gray-800/50 transition-colors"
          >
            <div className="flex items-start gap-2">
              <span className="text-blue-400 text-xs font-mono mt-0.5">#{pr.pullRequestId}</span>
              <div className="flex-1 min-w-0">
                <div className="text-sm text-gray-300 truncate">{pr.title}</div>
                <div className="flex items-center gap-2 mt-1 text-[10px] text-gray-600">
                  <span>{pr.createdBy?.displayName}</span>
                  <span>·</span>
                  <span>{pr.repository?.name}</span>
                </div>
                <div className="flex items-center gap-1 mt-1">
                  {pr.isDraft && (
                    <span className="px-1.5 py-0.5 text-[10px] bg-gray-700 text-gray-400 rounded">Draft</span>
                  )}
                  {pr.reviewers?.slice(0, 3).map((r) => (
                    <VoteBadge key={r.id} vote={r.vote} name={r.displayName} />
                  ))}
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>

      {pullRequests.length > 0 && (
        <div className="p-2 border-t border-gray-800">
          <button
            onClick={() => onLoadPRs()}
            className="w-full px-2 py-1 text-[10px] text-gray-500 hover:text-gray-300"
          >
            ↻ Refresh
          </button>
        </div>
      )}
    </div>
  );
}

// ─── PR Detail ──────────────────────────────────────────────────────────────

function PRDetailView({
  pr,
  loading,
  onClose,
  onAddComment,
  onReplyToThread,
  onVote,
}: {
  pr: DevOpsPRDetail;
  loading: boolean;
  onClose: () => void;
  onAddComment: (content: string, filePath?: string, line?: number) => void;
  onReplyToThread: (threadId: number, content: string) => void;
  onVote: (vote: number) => void;
}) {
  const [commentText, setCommentText] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'files' | 'comments'>('overview');

  const humanThreads = (pr.threads || []).filter(
    (t) => !t.isDeleted && t.comments?.some((c) => c.commentType === 'text')
  );

  return (
    <div className="w-96 border-l border-gray-800 bg-gray-900/50 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="p-3 border-b border-gray-800">
        <div className="flex items-center justify-between">
          <button onClick={onClose} className="text-xs text-gray-500 hover:text-gray-300">
            ← Back
          </button>
          <span className="text-[10px] text-gray-600">PR #{pr.pullRequestId}</span>
        </div>
        <h3 className="text-sm font-medium text-gray-200 mt-2 leading-snug">{pr.title}</h3>
        <div className="flex items-center gap-2 mt-1 text-[10px] text-gray-500">
          <span>{pr.createdBy?.displayName}</span>
          <span>·</span>
          <span>{pr.repository?.name}</span>
          <span>·</span>
          <span>{pr.sourceRefName?.replace('refs/heads/', '')} → {pr.targetRefName?.replace('refs/heads/', '')}</span>
        </div>

        {/* Vote buttons */}
        <div className="flex items-center gap-1 mt-2">
          <button
            onClick={() => onVote(10)}
            className="px-2 py-1 text-[10px] rounded border border-green-700 text-green-400 hover:bg-green-900/30"
          >
            ✓ Approve
          </button>
          <button
            onClick={() => onVote(5)}
            className="px-2 py-1 text-[10px] rounded border border-yellow-700 text-yellow-400 hover:bg-yellow-900/30"
          >
            Approve w/ suggestions
          </button>
          <button
            onClick={() => onVote(-5)}
            className="px-2 py-1 text-[10px] rounded border border-orange-700 text-orange-400 hover:bg-orange-900/30"
          >
            Wait
          </button>
          <button
            onClick={() => onVote(-10)}
            className="px-2 py-1 text-[10px] rounded border border-red-700 text-red-400 hover:bg-red-900/30"
          >
            ✕ Reject
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-800">
        {(['overview', 'files', 'comments'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 px-3 py-2 text-xs ${
              activeTab === tab
                ? 'text-blue-400 border-b-2 border-blue-400'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            {tab === 'overview' ? 'Overview' : tab === 'files' ? `Files (${pr.changes?.length || 0})` : `Comments (${humanThreads.length})`}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto">
        {loading && (
          <div className="flex items-center justify-center p-4">
            <svg className="w-5 h-5 animate-spin text-gray-500" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
        )}

        {activeTab === 'overview' && (
          <div className="p-3 space-y-3">
            {/* Description */}
            {pr.description && (
              <div>
                <h4 className="text-[10px] font-semibold text-gray-500 uppercase mb-1">Description</h4>
                <div className="text-xs text-gray-400 whitespace-pre-wrap">{pr.description}</div>
              </div>
            )}

            {/* Reviewers */}
            <div>
              <h4 className="text-[10px] font-semibold text-gray-500 uppercase mb-1">Reviewers</h4>
              <div className="space-y-1">
                {pr.reviewers?.map((r) => (
                  <div key={r.id} className="flex items-center gap-2 text-xs">
                    <VoteBadge vote={r.vote} name={r.displayName} />
                    <span className="text-gray-400">{r.displayName}</span>
                    {r.isRequired && <span className="text-[10px] text-orange-500">required</span>}
                  </div>
                ))}
                {(!pr.reviewers || pr.reviewers.length === 0) && (
                  <span className="text-xs text-gray-600">No reviewers</span>
                )}
              </div>
            </div>

            {/* Status */}
            <div>
              <h4 className="text-[10px] font-semibold text-gray-500 uppercase mb-1">Status</h4>
              <div className="flex items-center gap-2 text-xs">
                <StatusBadge status={pr.status} />
                <span className="text-gray-500">Merge: {pr.mergeStatus}</span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'files' && (
          <div className="p-1">
            {pr.changes?.map((change, i) => (
              <div
                key={i}
                className="flex items-center gap-2 px-3 py-1.5 text-xs hover:bg-gray-800/50 rounded"
              >
                <ChangeTypeBadge type={change.changeType} />
                <span className="text-gray-400 truncate">{change.item?.path}</span>
              </div>
            ))}
            {(!pr.changes || pr.changes.length === 0) && (
              <div className="p-3 text-xs text-gray-600">No file changes found</div>
            )}
          </div>
        )}

        {activeTab === 'comments' && (
          <div className="p-2 space-y-2">
            {humanThreads.map((thread) => (
              <ThreadView
                key={thread.id}
                thread={thread}
                onReply={(content) => onReplyToThread(thread.id, content)}
              />
            ))}
            {humanThreads.length === 0 && (
              <div className="p-3 text-xs text-gray-600">No comments yet</div>
            )}
          </div>
        )}
      </div>

      {/* Add comment */}
      <div className="p-2 border-t border-gray-800">
        <div className="flex gap-1">
          <input
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && commentText.trim()) {
                onAddComment(commentText.trim());
                setCommentText('');
              }
            }}
            placeholder="Add a general comment..."
            className="flex-1 px-2 py-1.5 text-xs bg-gray-800 border border-gray-700 rounded text-gray-300 placeholder-gray-600 focus:outline-none focus:border-blue-500"
          />
          <button
            onClick={() => {
              if (commentText.trim()) {
                onAddComment(commentText.trim());
                setCommentText('');
              }
            }}
            className="px-3 py-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Thread View ────────────────────────────────────────────────────────────

function ThreadView({ thread, onReply }: { thread: DevOpsThread; onReply: (content: string) => void }) {
  const [replyText, setReplyText] = useState('');
  const [showReply, setShowReply] = useState(false);
  const textComments = thread.comments?.filter((c) => c.commentType === 'text') || [];

  return (
    <div className="border border-gray-800 rounded overflow-hidden">
      {thread.threadContext?.filePath && (
        <div className="px-2 py-1 bg-gray-800/50 text-[10px] text-gray-500 font-mono truncate">
          {thread.threadContext.filePath}
          {thread.threadContext.rightFileStart && `:${thread.threadContext.rightFileStart.line}`}
        </div>
      )}
      <div className="divide-y divide-gray-800/50">
        {textComments.map((c) => (
          <div key={c.id} className="px-2 py-1.5">
            <div className="flex items-center gap-1 text-[10px] text-gray-600 mb-0.5">
              <span className="font-medium text-gray-500">{c.author?.displayName}</span>
              <span>·</span>
              <span>{new Date(c.publishedDate).toLocaleDateString()}</span>
            </div>
            <div className="text-xs text-gray-400">{c.content}</div>
          </div>
        ))}
      </div>
      <div className="px-2 py-1 border-t border-gray-800/50">
        {showReply ? (
          <div className="flex gap-1">
            <input
              type="text"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && replyText.trim()) {
                  onReply(replyText.trim());
                  setReplyText('');
                  setShowReply(false);
                }
              }}
              placeholder="Reply..."
              className="flex-1 px-1.5 py-1 text-[10px] bg-gray-800 border border-gray-700 rounded text-gray-300 placeholder-gray-600 focus:outline-none focus:border-blue-500"
              autoFocus
            />
            <button
              onClick={() => {
                if (replyText.trim()) {
                  onReply(replyText.trim());
                  setReplyText('');
                  setShowReply(false);
                }
              }}
              className="px-2 py-1 text-[10px] bg-blue-600 hover:bg-blue-700 text-white rounded"
            >
              Reply
            </button>
          </div>
        ) : (
          <button
            onClick={() => setShowReply(true)}
            className="text-[10px] text-gray-600 hover:text-gray-400"
          >
            Reply
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Small UI components ────────────────────────────────────────────────────

function VoteBadge({ vote, name }: { vote: number; name: string }) {
  const config =
    vote === 10
      ? { bg: 'bg-green-900/50', text: 'text-green-400', icon: '✓' }
      : vote === 5
      ? { bg: 'bg-yellow-900/50', text: 'text-yellow-400', icon: '~' }
      : vote === -5
      ? { bg: 'bg-orange-900/50', text: 'text-orange-400', icon: '⏳' }
      : vote === -10
      ? { bg: 'bg-red-900/50', text: 'text-red-400', icon: '✕' }
      : { bg: 'bg-gray-800', text: 'text-gray-500', icon: '○' };

  return (
    <span
      className={`inline-flex items-center justify-center w-4 h-4 rounded-full text-[9px] ${config.bg} ${config.text}`}
      title={`${name}: ${vote}`}
    >
      {config.icon}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const config =
    status === 'active'
      ? { bg: 'bg-blue-900/50', text: 'text-blue-400', label: 'Active' }
      : status === 'completed'
      ? { bg: 'bg-green-900/50', text: 'text-green-400', label: 'Completed' }
      : status === 'abandoned'
      ? { bg: 'bg-gray-800', text: 'text-gray-500', label: 'Abandoned' }
      : { bg: 'bg-gray-800', text: 'text-gray-500', label: status };

  return (
    <span className={`px-1.5 py-0.5 text-[10px] rounded ${config.bg} ${config.text}`}>
      {config.label}
    </span>
  );
}

function ChangeTypeBadge({ type }: { type: string }) {
  const config =
    type === 'add'
      ? { bg: 'bg-green-900/50', text: 'text-green-400', label: 'A' }
      : type === 'edit'
      ? { bg: 'bg-yellow-900/50', text: 'text-yellow-400', label: 'M' }
      : type === 'delete'
      ? { bg: 'bg-red-900/50', text: 'text-red-400', label: 'D' }
      : type === 'rename'
      ? { bg: 'bg-purple-900/50', text: 'text-purple-400', label: 'R' }
      : { bg: 'bg-gray-800', text: 'text-gray-500', label: '?' };

  return (
    <span className={`inline-flex items-center justify-center w-4 h-4 rounded text-[9px] font-bold ${config.bg} ${config.text}`}>
      {config.label}
    </span>
  );
}
