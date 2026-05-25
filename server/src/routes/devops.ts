import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';

export const devopsRouter = Router();

const ADO_PAT = () => process.env.ADO_PAT || '';
const ADO_ORG = () => process.env.ADO_ORG || '';
const ADO_PROJECT = () => process.env.ADO_PROJECT || '';

function adoBaseUrl() {
  return `https://dev.azure.com/${ADO_ORG()}/${ADO_PROJECT()}/_apis`;
}

function adoHeaders() {
  const pat = ADO_PAT();
  const token = Buffer.from(`:${pat}`).toString('base64');
  return {
    Authorization: `Basic ${token}`,
    'Content-Type': 'application/json',
  };
}

// GET /api/devops/config — check if ADO is configured
devopsRouter.get('/config', requireAuth, (_req: Request, res: Response) => {
  res.json({
    configured: !!(ADO_PAT() && ADO_ORG() && ADO_PROJECT()),
    organization: ADO_ORG() || null,
    project: ADO_PROJECT() || null,
  });
});

// GET /api/devops/repos — list repositories
devopsRouter.get('/repos', requireAuth, async (_req: Request, res: Response) => {
  try {
    const apiRes = await fetch(
      `https://dev.azure.com/${ADO_ORG()}/${ADO_PROJECT()}/_apis/git/repositories?api-version=7.1`,
      { headers: adoHeaders() }
    );
    if (!apiRes.ok) {
      const text = await apiRes.text();
      res.status(apiRes.status).json({ error: 'ado_api_error', message: text });
      return;
    }
    const data = await apiRes.json();
    res.json(data.value || []);
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: String(err) });
  }
});

// GET /api/devops/pullrequests — list pull requests
devopsRouter.get('/pullrequests', requireAuth, async (req: Request, res: Response) => {
  const filter = (req.query.filter as string) || 'all';
  const repoId = req.query.repoId as string | undefined;
  const status = (req.query.status as string) || 'active';

  try {
    let url: string;
    if (repoId) {
      url = `${adoBaseUrl()}/git/repositories/${repoId}/pullrequests?searchCriteria.status=${status}&api-version=7.1`;
    } else {
      url = `${adoBaseUrl()}/git/pullrequests?searchCriteria.status=${status}&api-version=7.1`;
    }

    // For "mine" or "assigned" filters, we first need the current user's identity
    if (filter === 'mine' || filter === 'assigned') {
      const meRes = await fetch('https://app.vssps.visualstudio.com/_apis/profile/profiles/me?api-version=7.1', {
        headers: adoHeaders(),
      });
      if (meRes.ok) {
        const meData = await meRes.json() as { id: string };
        if (filter === 'mine') {
          url += `&searchCriteria.creatorId=${meData.id}`;
        } else {
          url += `&searchCriteria.reviewerId=${meData.id}`;
        }
      }
    }

    const apiRes = await fetch(url, { headers: adoHeaders() });
    if (!apiRes.ok) {
      const text = await apiRes.text();
      res.status(apiRes.status).json({ error: 'ado_api_error', message: text });
      return;
    }
    const data = await apiRes.json();
    res.json(data.value || []);
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: String(err) });
  }
});

// GET /api/devops/pullrequests/:repoId/:prId — get PR detail with threads and changes
devopsRouter.get('/pullrequests/:repoId/:prId', requireAuth, async (req: Request, res: Response) => {
  const { repoId, prId } = req.params;

  try {
    const base = `${adoBaseUrl()}/git/repositories/${repoId}/pullrequests/${prId}`;
    const headers = adoHeaders();

    // Fetch PR, threads, and iterations in parallel
    const [prRes, threadsRes, iterationsRes] = await Promise.all([
      fetch(`${base}?api-version=7.1`, { headers }),
      fetch(`${base}/threads?api-version=7.1`, { headers }),
      fetch(`${base}/iterations?api-version=7.1`, { headers }),
    ]);

    if (!prRes.ok) {
      const text = await prRes.text();
      res.status(prRes.status).json({ error: 'ado_api_error', message: text });
      return;
    }

    const pr = await prRes.json();
    const threads = threadsRes.ok ? (await threadsRes.json()).value || [] : [];

    // Get changes from the latest iteration
    let changes: unknown[] = [];
    if (iterationsRes.ok) {
      const iterations = (await iterationsRes.json()).value || [];
      if (iterations.length > 0) {
        const lastIteration = iterations[iterations.length - 1];
        const changesRes = await fetch(
          `${base}/iterations/${lastIteration.id}/changes?api-version=7.1`,
          { headers }
        );
        if (changesRes.ok) {
          const changesData = await changesRes.json();
          changes = changesData.changeEntries || [];
        }
      }
    }

    res.json({ ...pr, threads, changes });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: String(err) });
  }
});

// POST /api/devops/pullrequests/:repoId/:prId/threads — add a comment thread
devopsRouter.post('/pullrequests/:repoId/:prId/threads', requireAuth, async (req: Request, res: Response) => {
  const { repoId, prId } = req.params;
  const { content, filePath, line, status } = req.body as {
    content: string;
    filePath?: string;
    line?: number;
    status?: number;
  };

  if (!content) {
    res.status(400).json({ error: 'missing_content', message: 'Comment content is required' });
    return;
  }

  const threadBody: Record<string, unknown> = {
    comments: [{ parentCommentId: 0, content, commentType: 1 }],
    status: status || 1, // 1=active
  };

  if (filePath && line) {
    threadBody.threadContext = {
      filePath,
      rightFileStart: { line, offset: 1 },
      rightFileEnd: { line, offset: 1 },
    };
  }

  try {
    const apiRes = await fetch(
      `${adoBaseUrl()}/git/repositories/${repoId}/pullrequests/${prId}/threads?api-version=7.1`,
      {
        method: 'POST',
        headers: adoHeaders(),
        body: JSON.stringify(threadBody),
      }
    );

    if (!apiRes.ok) {
      const text = await apiRes.text();
      res.status(apiRes.status).json({ error: 'ado_api_error', message: text });
      return;
    }

    const data = await apiRes.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: String(err) });
  }
});

// POST /api/devops/pullrequests/:repoId/:prId/threads/:threadId/comments — reply to a thread
devopsRouter.post('/pullrequests/:repoId/:prId/threads/:threadId/comments', requireAuth, async (req: Request, res: Response) => {
  const { repoId, prId, threadId } = req.params;
  const { content } = req.body as { content: string };

  if (!content) {
    res.status(400).json({ error: 'missing_content', message: 'Comment content is required' });
    return;
  }

  try {
    const apiRes = await fetch(
      `${adoBaseUrl()}/git/repositories/${repoId}/pullrequests/${prId}/threads/${threadId}/comments?api-version=7.1`,
      {
        method: 'POST',
        headers: adoHeaders(),
        body: JSON.stringify({ content, commentType: 1 }),
      }
    );

    if (!apiRes.ok) {
      const text = await apiRes.text();
      res.status(apiRes.status).json({ error: 'ado_api_error', message: text });
      return;
    }

    const data = await apiRes.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: String(err) });
  }
});

// PATCH /api/devops/pullrequests/:repoId/:prId/vote — vote on a PR (approve/reject/etc.)
devopsRouter.patch('/pullrequests/:repoId/:prId/vote', requireAuth, async (req: Request, res: Response) => {
  const { repoId, prId } = req.params;
  const { vote } = req.body as { vote: number }; // 10=approve, 5=approve_with_suggestions, -5=wait, -10=reject

  if (vote === undefined) {
    res.status(400).json({ error: 'missing_vote', message: 'Vote value is required' });
    return;
  }

  try {
    // First get current user identity
    const meRes = await fetch('https://app.vssps.visualstudio.com/_apis/profile/profiles/me?api-version=7.1', {
      headers: adoHeaders(),
    });

    if (!meRes.ok) {
      res.status(meRes.status).json({ error: 'identity_error', message: 'Could not get current user identity' });
      return;
    }

    const meData = await meRes.json() as { id: string };

    const apiRes = await fetch(
      `${adoBaseUrl()}/git/repositories/${repoId}/pullrequests/${prId}/reviewers/${meData.id}?api-version=7.1`,
      {
        method: 'PUT',
        headers: adoHeaders(),
        body: JSON.stringify({ vote }),
      }
    );

    if (!apiRes.ok) {
      const text = await apiRes.text();
      res.status(apiRes.status).json({ error: 'ado_api_error', message: text });
      return;
    }

    const data = await apiRes.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: String(err) });
  }
});

// GET /api/devops/pullrequests/:repoId/:prId/diff/:filePath — get file diff
devopsRouter.get('/pullrequests/:repoId/:prId/diff/*', requireAuth, async (req: Request, res: Response) => {
  const { repoId, prId } = req.params;
  const filePath = '/' + req.params[0]; // reconstruct full path

  try {
    const base = `${adoBaseUrl()}/git/repositories/${repoId}/pullrequests/${prId}`;
    const headers = adoHeaders();

    // Get the PR to find source and target refs
    const prRes = await fetch(`${base}?api-version=7.1`, { headers });
    if (!prRes.ok) {
      const text = await prRes.text();
      res.status(prRes.status).json({ error: 'ado_api_error', message: text });
      return;
    }
    const pr = await prRes.json();

    // Fetch the file content from both source and target branches
    const repoBase = `${adoBaseUrl()}/git/repositories/${repoId}`;
    const [sourceRes, targetRes] = await Promise.all([
      fetch(`${repoBase}/items?path=${encodeURIComponent(filePath)}&versionDescriptor.version=${encodeURIComponent(pr.sourceRefName.replace('refs/heads/', ''))}&api-version=7.1`, { headers }),
      fetch(`${repoBase}/items?path=${encodeURIComponent(filePath)}&versionDescriptor.version=${encodeURIComponent(pr.targetRefName.replace('refs/heads/', ''))}&api-version=7.1`, { headers }),
    ]);

    const sourceContent = sourceRes.ok ? await sourceRes.text() : '';
    const targetContent = targetRes.ok ? await targetRes.text() : '';

    res.json({
      filePath,
      sourceContent,
      targetContent,
      sourceBranch: pr.sourceRefName,
      targetBranch: pr.targetRefName,
    });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: String(err) });
  }
});
