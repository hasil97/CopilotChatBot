/**
 * PR Context Service
 * Detects PR references in chat messages and fetches relevant context from Azure DevOps.
 */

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

interface PRContext {
  pullRequestId: number;
  title: string;
  description: string;
  createdBy: string;
  sourceBranch: string;
  targetBranch: string;
  status: string;
  reviewers: string[];
  threads: Array<{ author: string; content: string; filePath?: string; line?: number }>;
  files: Array<{ path: string; changeType: string; diff?: string }>;
}

/**
 * Extracts a PR number from a user message.
 * Matches patterns like "PR 16485", "PR #16485", "pull request 16485", "review PR 16485"
 */
export function extractPRNumber(message: string): number | null {
  const patterns = [
    /\bPR\s*#?(\d+)\b/i,
    /\bpull\s*request\s*#?(\d+)\b/i,
    /\breview\s+#?(\d+)\b/i,
  ];

  for (const pattern of patterns) {
    const match = message.match(pattern);
    if (match) {
      return parseInt(match[1], 10);
    }
  }
  return null;
}

/**
 * Finds a PR across all repositories in the project by its ID.
 */
async function findPR(prId: number): Promise<{ repoId: string; repoName: string } | null> {
  const headers = adoHeaders();

  // Search across all repos for this PR
  const reposRes = await fetch(
    `https://dev.azure.com/${ADO_ORG()}/${ADO_PROJECT()}/_apis/git/repositories?api-version=7.1`,
    { headers }
  );
  if (!reposRes.ok) return null;

  const reposData = await reposRes.json();
  const repos = reposData.value || [];

  for (const repo of repos) {
    const prRes = await fetch(
      `${adoBaseUrl()}/git/repositories/${repo.id}/pullrequests/${prId}?api-version=7.1`,
      { headers }
    );
    if (prRes.ok) {
      return { repoId: repo.id, repoName: repo.name };
    }
  }
  return null;
}

/**
 * Fetches full PR context including details, threads, and file diffs.
 */
export async function fetchPRContext(prId: number): Promise<PRContext | null> {
  if (!ADO_PAT() || !ADO_ORG() || !ADO_PROJECT()) {
    return null;
  }

  const headers = adoHeaders();

  // Find which repo this PR belongs to
  const location = await findPR(prId);
  if (!location) {
    console.log(`[PRContext] PR ${prId} not found in any repository`);
    return null;
  }

  const { repoId } = location;
  const base = `${adoBaseUrl()}/git/repositories/${repoId}/pullrequests/${prId}`;

  // Fetch PR details, threads, and iterations in parallel
  const [prRes, threadsRes, iterationsRes] = await Promise.all([
    fetch(`${base}?api-version=7.1`, { headers }),
    fetch(`${base}/threads?api-version=7.1`, { headers }),
    fetch(`${base}/iterations?api-version=7.1`, { headers }),
  ]);

  if (!prRes.ok) return null;

  const pr = await prRes.json();
  const threadsData = threadsRes.ok ? (await threadsRes.json()).value || [] : [];
  const iterationsData = iterationsRes.ok ? (await iterationsRes.json()).value || [] : [];

  // Get changed files from latest iteration
  let changeEntries: Array<{ item: { path: string }; changeType: string }> = [];
  if (iterationsData.length > 0) {
    const lastIteration = iterationsData[iterationsData.length - 1];
    const changesRes = await fetch(
      `${base}/iterations/${lastIteration.id}/changes?api-version=7.1`,
      { headers }
    );
    if (changesRes.ok) {
      const changesData = await changesRes.json();
      changeEntries = changesData.changeEntries || [];
    }
  }

  // Use commit IDs for fetching file content (branch names may not resolve if deleted)
  const sourceCommitId = pr.lastMergeSourceCommit?.commitId;
  const targetCommitId = pr.lastMergeTargetCommit?.commitId;
  const sourceBranch = pr.sourceRefName.replace('refs/heads/', '');
  const targetBranch = pr.targetRefName.replace('refs/heads/', '');

  // Fetch file diffs for changed files (limit to first 10 files to avoid huge payloads)
  const repoBase = `${adoBaseUrl()}/git/repositories/${repoId}`;
  // Use only Authorization header for file content requests (no Content-Type needed for GET)
  const fileHeaders = { Authorization: headers.Authorization };

  const fileDiffs = await Promise.all(
    changeEntries.slice(0, 10).map(async (entry) => {
      const filePath = entry.item?.path;
      if (!filePath) return { path: 'unknown', changeType: entry.changeType || 'edit' };

      // Skip binary/large files
      if (/\.(png|jpg|jpeg|gif|ico|woff|woff2|ttf|eot|pdf|zip|dll|exe)$/i.test(filePath)) {
        return { path: filePath, changeType: entry.changeType || 'edit', diff: '[binary file]' };
      }

      try {
        // Build URLs using commit IDs (reliable even if branches are deleted)
        const sourceUrl = sourceCommitId
          ? `${repoBase}/items?path=${encodeURIComponent(filePath)}&versionDescriptor.version=${encodeURIComponent(sourceCommitId)}&versionDescriptor.versionType=commit&api-version=7.1`
          : `${repoBase}/items?path=${encodeURIComponent(filePath)}&versionDescriptor.version=${encodeURIComponent(sourceBranch)}&api-version=7.1`;
        const targetUrl = targetCommitId
          ? `${repoBase}/items?path=${encodeURIComponent(filePath)}&versionDescriptor.version=${encodeURIComponent(targetCommitId)}&versionDescriptor.versionType=commit&api-version=7.1`
          : `${repoBase}/items?path=${encodeURIComponent(filePath)}&versionDescriptor.version=${encodeURIComponent(targetBranch)}&api-version=7.1`;

        const [sourceRes, targetRes] = await Promise.all([
          fetch(sourceUrl, { headers: fileHeaders }),
          fetch(targetUrl, { headers: fileHeaders }),
        ]);

        const sourceContent = sourceRes.ok ? await sourceRes.text() : '';
        const targetContent = targetRes.ok ? await targetRes.text() : '';

        if (!sourceRes.ok && !targetRes.ok) {
          console.log(`[PRContext] Could not fetch content for ${filePath} (source: ${sourceRes.status}, target: ${targetRes.status})`);
        }

        // Create a simple diff representation (truncate long files)
        const maxLen = 3000;
        const source = sourceContent.length > maxLen ? sourceContent.slice(0, maxLen) + '\n... [truncated]' : sourceContent;
        const target = targetContent.length > maxLen ? targetContent.slice(0, maxLen) + '\n... [truncated]' : targetContent;

        let diff: string;
        if (entry.changeType === 'add') {
          diff = `[NEW FILE]\n${source}`;
        } else if (entry.changeType === 'delete') {
          diff = `[DELETED FILE]\nPrevious content:\n${target}`;
        } else {
          diff = `[SOURCE BRANCH (${sourceBranch})]:\n${source}\n\n[TARGET BRANCH (${targetBranch})]:\n${target}`;
        }

        return { path: filePath, changeType: entry.changeType || 'edit', diff };
      } catch {
        return { path: filePath, changeType: entry.changeType || 'edit' };
      }
    })
  );

  // Format threads (skip system threads)
  const formattedThreads = threadsData
    .filter((t: any) => t.comments?.length > 0 && !t.isDeleted)
    .flatMap((t: any) =>
      t.comments
        .filter((c: any) => c.commentType !== 'system' && c.content)
        .map((c: any) => ({
          author: c.author?.displayName || 'Unknown',
          content: c.content,
          filePath: t.threadContext?.filePath || undefined,
          line: t.threadContext?.rightFileStart?.line || undefined,
        }))
    )
    .slice(0, 30); // limit to 30 comments

  return {
    pullRequestId: pr.pullRequestId,
    title: pr.title,
    description: pr.description || '(no description)',
    createdBy: pr.createdBy?.displayName || 'Unknown',
    sourceBranch,
    targetBranch,
    status: pr.status,
    reviewers: (pr.reviewers || []).map((r: any) => `${r.displayName} (vote: ${r.vote})`),
    threads: formattedThreads,
    files: fileDiffs,
  };
}

/**
 * Formats PR context into a system message for the AI model.
 */
export function formatPRContextForModel(context: PRContext, userIntent: string): string {
  let prompt = `You are reviewing Azure DevOps Pull Request #${context.pullRequestId}.\n\n`;
  prompt += `## PR Details\n`;
  prompt += `- **Title**: ${context.title}\n`;
  prompt += `- **Author**: ${context.createdBy}\n`;
  prompt += `- **Source**: ${context.sourceBranch} → ${context.targetBranch}\n`;
  prompt += `- **Status**: ${context.status}\n`;
  prompt += `- **Reviewers**: ${context.reviewers.join(', ') || 'None'}\n\n`;

  if (context.description && context.description !== '(no description)') {
    prompt += `## Description\n${context.description}\n\n`;
  }

  if (context.threads.length > 0) {
    prompt += `## Existing Review Comments (${context.threads.length})\n`;
    for (const thread of context.threads.slice(0, 15)) {
      const location = thread.filePath ? ` (${thread.filePath}${thread.line ? `:${thread.line}` : ''})` : '';
      prompt += `- **${thread.author}**${location}: ${thread.content.slice(0, 200)}\n`;
    }
    prompt += '\n';
  }

  if (context.files.length > 0) {
    prompt += `## Changed Files (${context.files.length})\n`;
    for (const file of context.files) {
      prompt += `\n### ${file.path} (${file.changeType})\n`;
      if (file.diff) {
        prompt += `\`\`\`\n${file.diff}\n\`\`\`\n`;
      }
    }
  }

  prompt += `\n## User Request\n${userIntent}\n`;
  prompt += `\nProvide a thorough code review. Comment on code quality, potential bugs, security issues, performance concerns, and suggest improvements where appropriate.`;

  return prompt;
}
