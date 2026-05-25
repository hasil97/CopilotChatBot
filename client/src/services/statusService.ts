import { StatusStep, StepStatus } from '../types/status';

type Listener = (steps: StatusStep[]) => void;

let steps: StatusStep[] = [];
const listeners: Set<Listener> = new Set();

function notify() {
  const snapshot = [...steps];
  listeners.forEach((fn) => fn(snapshot));
}

export const statusService = {
  addStep(id: string, label: string): void {
    steps.push({ id, label, status: 'pending', timestamp: Date.now() });
    notify();
  },

  updateStep(id: string, status: StepStatus, detail?: string): void {
    const step = steps.find((s) => s.id === id);
    if (step) {
      step.status = status;
      step.detail = detail;
      step.timestamp = Date.now();
      notify();
    }
  },

  reset(): void {
    steps = [];
    notify();
  },

  getSteps(): StatusStep[] {
    return [...steps];
  },

  subscribe(fn: Listener): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};
