import { ChatError } from '../types/chat';
import { statusService } from './statusService';

interface SendMessageOptions {
  model: string;
  messages: Array<{ role: string; content: string }>;
  onToken: (token: string) => void;
  onDone: () => void;
  onError: (error: ChatError) => void;
  useMock?: boolean;
}

export const chatService = {
  async sendMessage({ model, messages, onToken, onDone, onError, useMock }: SendMessageOptions): Promise<void> {
    statusService.addStep('chat-request', 'Creating prompt request');
    statusService.updateStep('chat-request', 'success');

    statusService.addStep('chat-validate', `Validating model: ${model}`);
    statusService.updateStep('chat-validate', 'success');

    const endpoint = useMock ? '/api/chat/mock' : '/api/chat';

    statusService.addStep('chat-send', `Sending request to ${useMock ? 'mock' : 'GitHub Models'} API`);

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ model, messages }),
      });

      // Non-streaming error response
      if (!res.ok) {
        const errorData: ChatError = await res.json();
        const errorLabel = getErrorLabel(errorData.error);
        statusService.updateStep('chat-send', 'error', `${errorLabel}: ${errorData.message}`);

        statusService.addStep('chat-error', errorLabel);
        statusService.updateStep('chat-error', 'error', errorData.detail || errorData.message);

        onError(errorData);
        return;
      }

      statusService.updateStep('chat-send', 'success', `Token source: ${res.headers.get('X-Token-Source') || 'unknown'}`);

      statusService.addStep('chat-stream', 'Streaming response');

      const reader = res.body?.getReader();
      if (!reader) {
        statusService.updateStep('chat-stream', 'error', 'No response body');
        onError({ error: 'no_body', message: 'No response body received' });
        return;
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;

          const data = trimmed.slice(6);
          if (data === '[DONE]') continue;

          try {
            const parsed = JSON.parse(data);
            if (parsed.error) {
              statusService.updateStep('chat-stream', 'error', parsed.message || parsed.error);
              onError({ error: parsed.error, message: parsed.message || 'Stream error' });
              return;
            }
            if (parsed.content) {
              onToken(parsed.content);
            }
          } catch {
            // skip unparseable
          }
        }
      }

      statusService.updateStep('chat-stream', 'success', 'Response complete');
      statusService.addStep('chat-done', 'Response completed');
      statusService.updateStep('chat-done', 'success');
      onDone();
    } catch (err) {
      const isNetwork = err instanceof TypeError;
      const errorType = isNetwork ? 'network_error' : 'request_error';
      statusService.updateStep('chat-send', 'error', String(err));
      statusService.addStep('chat-error', isNetwork ? 'Network error' : 'Request failed');
      statusService.updateStep('chat-error', 'error', String(err));
      onError({ error: errorType, message: String(err) });
    }
  },
};

function getErrorLabel(error: string): string {
  const labels: Record<string, string> = {
    invalid_token: 'Invalid or expired token',
    subscription_missing: 'Copilot subscription required',
    model_unavailable: 'Model not available',
    rate_limit: 'Rate limit exceeded',
    network_error: 'Network error',
    api_error: 'API error',
    server_error: 'Server error',
  };
  return labels[error] || `Error: ${error}`;
}
