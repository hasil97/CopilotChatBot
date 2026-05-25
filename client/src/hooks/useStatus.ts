import { useState, useEffect } from 'react';
import { StatusStep } from '../types/status';
import { statusService } from '../services/statusService';

export function useStatus() {
  const [steps, setSteps] = useState<StatusStep[]>([]);

  useEffect(() => {
    return statusService.subscribe(setSteps);
  }, []);

  return {
    steps,
    reset: statusService.reset,
  };
}
