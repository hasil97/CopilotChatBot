export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  isStreaming?: boolean;
}

export interface ChatRequest {
  model: string;
  messages: Array<{ role: string; content: string }>;
}

export interface ChatError {
  error: string;
  message: string;
  code?: string;
  detail?: string;
  tokenSource?: string;
  model?: string;
}
