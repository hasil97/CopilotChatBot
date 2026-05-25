import { ChatMessage, ChatError } from '../types/chat';
import { MessageList } from './MessageList';
import { MessageInput } from './MessageInput';

interface Props {
  messages: ChatMessage[];
  isLoading: boolean;
  selectedModel: string;
  onSend: (message: string) => void;
  lastError: ChatError | null;
}

export function ChatWindow({ messages, isLoading, selectedModel, onSend, lastError }: Props) {
  return (
    <div className="flex flex-col flex-1 min-w-0">
      {/* Error banner */}
      {lastError && (
        <div className="mx-4 mt-2 p-3 bg-red-900/30 border border-red-700 rounded-lg text-sm">
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-red-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            <span className="text-red-400 font-medium">{lastError.message}</span>
          </div>
          {lastError.detail && (
            <pre className="mt-2 text-xs text-red-300/70 whitespace-pre-wrap break-all">
              {lastError.detail}
            </pre>
          )}
        </div>
      )}

      <MessageList messages={messages} />
      <MessageInput onSend={onSend} isLoading={isLoading} selectedModel={selectedModel} />
    </div>
  );
}
