import { useState } from 'react';
import { StatusStep } from '../types/status';

interface Props {
  steps: StatusStep[];
  onReset: () => void;
}

export function StatusPanel({ steps, onReset }: Props) {
  const [expandedStep, setExpandedStep] = useState<string | null>(null);

  return (
    <div className="w-80 bg-gray-900 border-l border-gray-700 flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-700">
        <h2 className="text-sm font-semibold text-gray-300">Debug Status</h2>
        <button
          onClick={onReset}
          className="text-xs text-gray-500 hover:text-gray-300"
        >
          Clear
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-1">
        {steps.length === 0 ? (
          <p className="text-xs text-gray-600 text-center mt-8">
            Send a message to see step-by-step status updates here.
          </p>
        ) : (
          steps.map((step) => (
            <div
              key={step.id + '-' + step.timestamp}
              className="rounded bg-gray-800/50 px-3 py-2 cursor-pointer hover:bg-gray-800"
              onClick={() => setExpandedStep(expandedStep === step.id ? null : step.id)}
            >
              <div className="flex items-center gap-2">
                <StepIcon status={step.status} />
                <span className="text-xs text-gray-300 flex-1">{step.label}</span>
                <span className="text-[10px] text-gray-600">
                  {new Date(step.timestamp).toLocaleTimeString()}
                </span>
              </div>

              {expandedStep === step.id && step.detail && (
                <div className="mt-2 pl-6">
                  <pre className="text-[11px] text-gray-400 whitespace-pre-wrap break-all bg-gray-900 rounded p-2">
                    {step.detail}
                  </pre>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <div className="px-4 py-2 border-t border-gray-700">
        <div className="flex items-center gap-4 text-[10px] text-gray-600">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-yellow-500" /> Pending
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-green-500" /> Success
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-red-500" /> Error
          </span>
        </div>
      </div>
    </div>
  );
}

function StepIcon({ status }: { status: string }) {
  switch (status) {
    case 'pending':
      return (
        <svg className="w-4 h-4 text-yellow-500 animate-spin" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      );
    case 'success':
      return (
        <svg className="w-4 h-4 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      );
    case 'error':
      return (
        <svg className="w-4 h-4 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      );
    default:
      return <span className="w-4 h-4 rounded-full bg-gray-600 inline-block" />;
  }
}
