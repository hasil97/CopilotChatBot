import { useState, useCallback, useEffect } from 'react';
import {
  DevOpsConfig,
  DevOpsPullRequest,
  DevOpsPRDetail,
  DevOpsError,
  PRListFilter,
} from '../types/devops';
import { devopsService } from '../services/devopsService';

export function useDevOps() {
  const [config, setConfig] = useState<DevOpsConfig | null>(null);
  const [pullRequests, setPullRequests] = useState<DevOpsPullRequest[]>([]);
  const [selectedPR, setSelectedPR] = useState<DevOpsPRDetail | null>(null);
  const [filter, setFilter] = useState<PRListFilter>('assigned');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<DevOpsError | null>(null);

  // Check if ADO is configured
  const checkConfig = useCallback(async () => {
    try {
      const cfg = await devopsService.getConfig();
      setConfig(cfg);
      return cfg.configured;
    } catch {
      setConfig(null);
      return false;
    }
  }, []);

  // Load PRs
  const loadPullRequests = useCallback(async (f?: PRListFilter) => {
    setLoading(true);
    setError(null);
    try {
      const prs = await devopsService.listPullRequests(f || filter);
      setPullRequests(prs);
    } catch (err) {
      setError(err as DevOpsError);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  // Load PR detail
  const loadPRDetail = useCallback(async (repoId: string, prId: number) => {
    setLoading(true);
    setError(null);
    try {
      const detail = await devopsService.getPullRequestDetail(repoId, prId);
      setSelectedPR(detail);
    } catch (err) {
      setError(err as DevOpsError);
    } finally {
      setLoading(false);
    }
  }, []);

  // Add comment
  const addComment = useCallback(async (content: string, filePath?: string, line?: number) => {
    if (!selectedPR) return;
    setError(null);
    try {
      await devopsService.addComment(
        selectedPR.repository.id,
        selectedPR.pullRequestId,
        content,
        filePath,
        line
      );
      // Reload PR detail to get updated threads
      await loadPRDetail(selectedPR.repository.id, selectedPR.pullRequestId);
    } catch (err) {
      setError(err as DevOpsError);
    }
  }, [selectedPR, loadPRDetail]);

  // Reply to thread
  const replyToThread = useCallback(async (threadId: number, content: string) => {
    if (!selectedPR) return;
    setError(null);
    try {
      await devopsService.replyToThread(
        selectedPR.repository.id,
        selectedPR.pullRequestId,
        threadId,
        content
      );
      await loadPRDetail(selectedPR.repository.id, selectedPR.pullRequestId);
    } catch (err) {
      setError(err as DevOpsError);
    }
  }, [selectedPR, loadPRDetail]);

  // Vote on PR
  const votePR = useCallback(async (vote: number) => {
    if (!selectedPR) return;
    setError(null);
    try {
      await devopsService.vote(selectedPR.repository.id, selectedPR.pullRequestId, vote);
      await loadPRDetail(selectedPR.repository.id, selectedPR.pullRequestId);
    } catch (err) {
      setError(err as DevOpsError);
    }
  }, [selectedPR, loadPRDetail]);

  // Close PR detail
  const closePRDetail = useCallback(() => {
    setSelectedPR(null);
  }, []);

  // Change filter and reload
  const changeFilter = useCallback((f: PRListFilter) => {
    setFilter(f);
    loadPullRequests(f);
  }, [loadPullRequests]);

  // Initial config check
  useEffect(() => {
    checkConfig();
  }, [checkConfig]);

  return {
    config,
    pullRequests,
    selectedPR,
    filter,
    loading,
    error,
    checkConfig,
    loadPullRequests,
    loadPRDetail,
    addComment,
    replyToThread,
    votePR,
    closePRDetail,
    changeFilter,
  };
}
