export type StepStatus = 'pending' | 'success' | 'error' | 'skipped';

export interface StatusStep {
  id: string;
  label: string;
  status: StepStatus;
  detail?: string;
  timestamp: number;
}
