export interface DevOpsConfig {
  organization: string;
  project: string;
  configured: boolean;
}

export interface DevOpsPullRequest {
  pullRequestId: number;
  title: string;
  description: string;
  status: 'active' | 'completed' | 'abandoned' | 'all';
  createdBy: DevOpsIdentity;
  creationDate: string;
  closedDate?: string;
  sourceRefName: string;
  targetRefName: string;
  mergeStatus: string;
  isDraft: boolean;
  reviewers: DevOpsReviewer[];
  url: string;
  repository: {
    id: string;
    name: string;
    url: string;
  };
}

export interface DevOpsIdentity {
  displayName: string;
  uniqueName: string;
  imageUrl: string;
  id: string;
}

export interface DevOpsReviewer {
  displayName: string;
  uniqueName: string;
  imageUrl: string;
  id: string;
  vote: number; // -10=rejected, -5=waiting, 0=none, 5=approved_with_suggestions, 10=approved
  isRequired: boolean;
}

export interface DevOpsThread {
  id: number;
  status: 'active' | 'fixed' | 'closed' | 'byDesign' | 'pending' | 'wontFix' | 'unknown';
  comments: DevOpsComment[];
  threadContext?: {
    filePath: string;
    rightFileStart?: { line: number; offset: number };
    rightFileEnd?: { line: number; offset: number };
  };
  publishedDate: string;
  lastUpdatedDate: string;
  isDeleted: boolean;
}

export interface DevOpsComment {
  id: number;
  content: string;
  author: DevOpsIdentity;
  publishedDate: string;
  lastUpdatedDate: string;
  commentType: 'text' | 'system';
}

export interface DevOpsFileChange {
  item: {
    path: string;
  };
  changeType: 'add' | 'edit' | 'delete' | 'rename';
}

export interface DevOpsPRDetail extends DevOpsPullRequest {
  threads: DevOpsThread[];
  changes: DevOpsFileChange[];
}

export type PRListFilter = 'mine' | 'assigned' | 'all';

export interface DevOpsError {
  error: string;
  message: string;
  statusCode?: number;
}
