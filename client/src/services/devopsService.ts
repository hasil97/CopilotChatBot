import {
  DevOpsConfig,
  DevOpsPullRequest,
  DevOpsPRDetail,
  DevOpsThread,
  DevOpsComment,
  DevOpsError,
  PRListFilter,
} from '../types/devops';

const BASE = '/api/devops';

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const err: DevOpsError = await res.json().catch(() => ({
      error: 'unknown',
      message: `HTTP ${res.status}`,
    }));
    throw err;
  }
  return res.json();
}

export const devopsService = {
  async getConfig(): Promise<DevOpsConfig> {
    const res = await fetch(`${BASE}/config`, { credentials: 'include' });
    return handleResponse<DevOpsConfig>(res);
  },

  async getRepos(): Promise<Array<{ id: string; name: string }>> {
    const res = await fetch(`${BASE}/repos`, { credentials: 'include' });
    return handleResponse(res);
  },

  async listPullRequests(
    filter: PRListFilter = 'all',
    repoId?: string,
    status: string = 'active'
  ): Promise<DevOpsPullRequest[]> {
    const params = new URLSearchParams({ filter, status });
    if (repoId) params.set('repoId', repoId);
    const res = await fetch(`${BASE}/pullrequests?${params}`, { credentials: 'include' });
    return handleResponse(res);
  },

  async getPullRequestDetail(repoId: string, prId: number): Promise<DevOpsPRDetail> {
    const res = await fetch(`${BASE}/pullrequests/${repoId}/${prId}`, { credentials: 'include' });
    return handleResponse(res);
  },

  async addComment(
    repoId: string,
    prId: number,
    content: string,
    filePath?: string,
    line?: number
  ): Promise<DevOpsThread> {
    const res = await fetch(`${BASE}/pullrequests/${repoId}/${prId}/threads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ content, filePath, line }),
    });
    return handleResponse(res);
  },

  async replyToThread(
    repoId: string,
    prId: number,
    threadId: number,
    content: string
  ): Promise<DevOpsComment> {
    const res = await fetch(`${BASE}/pullrequests/${repoId}/${prId}/threads/${threadId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ content }),
    });
    return handleResponse(res);
  },

  async vote(repoId: string, prId: number, vote: number): Promise<void> {
    const res = await fetch(`${BASE}/pullrequests/${repoId}/${prId}/vote`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ vote }),
    });
    return handleResponse(res);
  },

  async getFileDiff(
    repoId: string,
    prId: number,
    filePath: string
  ): Promise<{ filePath: string; sourceContent: string; targetContent: string; sourceBranch: string; targetBranch: string }> {
    const res = await fetch(`${BASE}/pullrequests/${repoId}/${prId}/diff${filePath}`, { credentials: 'include' });
    return handleResponse(res);
  },
};
