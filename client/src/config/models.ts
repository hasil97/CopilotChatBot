export interface AiModel {
  id: string;
  displayName: string;
  provider: string;
  description: string;
  /** Which backend API this model routes to */
  backend: 'github' | 'anthropic';
}

export const MODELS: AiModel[] = [
  // OpenAI (via GitHub Models)
  {
    id: 'gpt-4.1',
    displayName: 'GPT-4.1',
    provider: 'OpenAI',
    description: 'Latest GPT-4.1 model',
    backend: 'github',
  },
  {
    id: 'gpt-4.1-mini',
    displayName: 'GPT-4.1 mini',
    provider: 'OpenAI',
    description: 'Lightweight GPT-4.1 model',
    backend: 'github',
  },
  {
    id: 'gpt-4.1-nano',
    displayName: 'GPT-4.1 nano',
    provider: 'OpenAI',
    description: 'Smallest GPT-4.1 model',
    backend: 'github',
  },
  {
    id: 'gpt-4o',
    displayName: 'GPT-4o',
    provider: 'OpenAI',
    description: 'GPT-4o multimodal model',
    backend: 'github',
  },
  {
    id: 'gpt-4o-mini',
    displayName: 'GPT-4o mini',
    provider: 'OpenAI',
    description: 'Lightweight GPT-4o model',
    backend: 'github',
  },
  {
    id: 'o3-mini',
    displayName: 'o3-mini',
    provider: 'OpenAI',
    description: 'OpenAI o3-mini reasoning model',
    backend: 'github',
  },
  {
    id: 'o4-mini',
    displayName: 'o4-mini',
    provider: 'OpenAI',
    description: 'OpenAI o4-mini reasoning model',
    backend: 'github',
  },

  // Anthropic (via GitHub Models)
  {
    id: 'claude-3.5-sonnet',
    displayName: 'Claude 3.5 Sonnet (GitHub)',
    provider: 'Anthropic (GitHub)',
    description: 'Anthropic Claude 3.5 Sonnet via GitHub Models',
    backend: 'github',
  },
  {
    id: 'claude-3.7-sonnet',
    displayName: 'Claude 3.7 Sonnet (GitHub)',
    provider: 'Anthropic (GitHub)',
    description: 'Anthropic Claude 3.7 Sonnet via GitHub Models',
    backend: 'github',
  },

  // Anthropic (direct API)
  {
    id: 'claude-sonnet-4-20250514',
    displayName: 'Claude Sonnet 4',
    provider: 'Anthropic',
    description: 'Latest Claude Sonnet 4 model',
    backend: 'anthropic',
  },
  {
    id: 'claude-opus-4-20250514',
    displayName: 'Claude Opus 4',
    provider: 'Anthropic',
    description: 'Claude Opus 4 — most capable',
    backend: 'anthropic',
  },
  {
    id: 'claude-3-7-sonnet-20250219',
    displayName: 'Claude 3.7 Sonnet',
    provider: 'Anthropic',
    description: 'Claude 3.7 Sonnet via Anthropic API',
    backend: 'anthropic',
  },
  {
    id: 'claude-3-5-sonnet-20241022',
    displayName: 'Claude 3.5 Sonnet',
    provider: 'Anthropic',
    description: 'Claude 3.5 Sonnet v2 via Anthropic API',
    backend: 'anthropic',
  },
  {
    id: 'claude-3-5-haiku-20241022',
    displayName: 'Claude 3.5 Haiku',
    provider: 'Anthropic',
    description: 'Claude 3.5 Haiku — fast and lightweight',
    backend: 'anthropic',
  },

  // Google (via GitHub Models)
  {
    id: 'gemini-2.5-pro',
    displayName: 'Gemini 2.5 Pro',
    provider: 'Google',
    description: 'Google Gemini 2.5 Pro model',
    backend: 'github',
  },
  {
    id: 'gemini-2.5-flash',
    displayName: 'Gemini 2.5 Flash',
    provider: 'Google',
    description: 'Google Gemini 2.5 Flash fast model',
    backend: 'github',
  },

  // xAI
  {
    id: 'grok-3',
    displayName: 'Grok 3',
    provider: 'xAI',
    description: 'xAI Grok 3 model',
    backend: 'github',
  },
  {
    id: 'grok-3-mini',
    displayName: 'Grok 3 Mini',
    provider: 'xAI',
    description: 'xAI Grok 3 Mini lightweight model',
    backend: 'github',
  },

  // Meta
  {
    id: 'meta-llama-3.1-405b-instruct',
    displayName: 'Llama 3.1 405B',
    provider: 'Meta',
    description: 'Meta Llama 3.1 405B Instruct',
    backend: 'github',
  },
  {
    id: 'meta-llama-3.1-70b-instruct',
    displayName: 'Llama 3.1 70B',
    provider: 'Meta',
    description: 'Meta Llama 3.1 70B Instruct',
    backend: 'github',
  },

  // Mistral
  {
    id: 'mistral-large-2411',
    displayName: 'Mistral Large',
    provider: 'Mistral',
    description: 'Mistral Large latest model',
    backend: 'github',
  },
  {
    id: 'mistral-small',
    displayName: 'Mistral Small',
    provider: 'Mistral',
    description: 'Mistral Small lightweight model',
    backend: 'github',
  },

  // DeepSeek
  {
    id: 'deepseek-r1',
    displayName: 'DeepSeek R1',
    provider: 'DeepSeek',
    description: 'DeepSeek R1 reasoning model',
    backend: 'github',
  },

  // Microsoft
  {
    id: 'phi-4',
    displayName: 'Phi-4',
    provider: 'Microsoft',
    description: 'Microsoft Phi-4 small language model',
    backend: 'github',
  },
];
