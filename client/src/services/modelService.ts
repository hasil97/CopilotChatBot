import { MODELS, AiModel } from '../config/models';

export const modelService = {
  getModels(): AiModel[] {
    return MODELS;
  },

  getModelById(id: string): AiModel | undefined {
    return MODELS.find((m) => m.id === id);
  },

  getModelsByProvider(): Record<string, AiModel[]> {
    const grouped: Record<string, AiModel[]> = {};
    for (const model of MODELS) {
      if (!grouped[model.provider]) {
        grouped[model.provider] = [];
      }
      grouped[model.provider].push(model);
    }
    return grouped;
  },

  getProviders(): string[] {
    return [...new Set(MODELS.map((m) => m.provider))];
  },

  getBackend(modelId: string): 'github' | 'anthropic' {
    const model = MODELS.find((m) => m.id === modelId);
    return model?.backend || 'github';
  },

  async fetchAnthropicModels(): Promise<AiModel[]> {
    try {
      const res = await fetch('/api/models/anthropic', { credentials: 'include' });
      if (!res.ok) return [];
      const data = await res.json();
      return data.models || [];
    } catch {
      return [];
    }
  },
};
