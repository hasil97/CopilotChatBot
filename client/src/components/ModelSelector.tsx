import { useState, useEffect } from 'react';
import { AiModel } from '../config/models';
import { modelService } from '../services/modelService';

interface Props {
  selectedModel: string;
  onSelect: (modelId: string) => void;
  tokenSource?: 'oauth' | 'pat' | 'anthropic' | 'skip' | null;
}

export function ModelSelector({ selectedModel, onSelect, tokenSource }: Props) {
  const [anthropicModels, setAnthropicModels] = useState<AiModel[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (tokenSource === 'anthropic') {
      setLoading(true);
      modelService.fetchAnthropicModels().then((models) => {
        setAnthropicModels(models);
        setLoading(false);
        // Auto-select first Anthropic model if current selection isn't anthropic
        if (models.length > 0) {
          const currentBackend = modelService.getBackend(selectedModel);
          if (currentBackend !== 'anthropic') {
            onSelect(models[0].id);
          }
        }
      });
    } else {
      setAnthropicModels([]);
    }
  }, [tokenSource]);

  // When logged in with Anthropic, only show fetched Anthropic models
  // Otherwise show all static models (excluding direct Anthropic ones if no key)
  let grouped: Record<string, AiModel[]>;

  if (tokenSource === 'anthropic') {
    if (anthropicModels.length > 0) {
      grouped = { 'Anthropic': anthropicModels };
    } else {
      // Fallback to hardcoded while loading
      const allGrouped = modelService.getModelsByProvider();
      grouped = { 'Anthropic': allGrouped['Anthropic'] || [] };
    }
  } else {
    grouped = modelService.getModelsByProvider();
  }

  const currentModel = anthropicModels.find((m) => m.id === selectedModel)
    || modelService.getModelById(selectedModel);

  return (
    <div className="relative">
      <select
        value={selectedModel}
        onChange={(e) => onSelect(e.target.value)}
        className="appearance-none bg-gray-800 border border-gray-600 text-gray-200 text-sm rounded px-3 py-1.5 pr-8 cursor-pointer hover:border-gray-500 focus:outline-none focus:border-blue-500"
        title={currentModel?.description}
        disabled={loading}
      >
        {loading && <option>Loading models...</option>}
        {Object.entries(grouped).map(([provider, models]: [string, AiModel[]]) => (
          <optgroup key={provider} label={provider}>
            {models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.displayName}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>
    </div>
  );
}
