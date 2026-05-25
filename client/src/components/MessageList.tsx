import { useEffect, useRef } from 'react';
import { ChatMessage } from '../types/chat';

interface Props {
  messages: ChatMessage[];
}

export function MessageList({ messages }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-gray-500">
        <svg className="w-12 h-12 mb-4 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
        </svg>
        <p className="text-lg font-medium text-gray-400">Start a conversation</p>
        <p className="text-sm mt-1">Type a message below to chat with the AI model.</p>
        <div className="flex flex-wrap gap-2 mt-6 max-w-md justify-center">
          {['Explain async/await', 'Write a React hook', 'Debug this error', 'Optimize my SQL'].map((s) => (
            <span key={s} className="px-3 py-1.5 text-xs bg-gray-800 border border-gray-700 rounded-full text-gray-400">
              {s}
            </span>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
      {messages.map((msg) => (
        <div
          key={msg.id}
          className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
        >
          <div
            className={`max-w-[80%] rounded-lg px-4 py-3 text-sm ${
              msg.role === 'user'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-800 text-gray-200 border border-gray-700'
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-medium uppercase tracking-wide opacity-60">
                {msg.role === 'user' ? 'You' : 'Assistant'}
              </span>
              <span className="text-[10px] opacity-40">
                {new Date(msg.timestamp).toLocaleTimeString()}
              </span>
            </div>
            <div className="whitespace-pre-wrap break-words">
              {msg.content}
              {msg.isStreaming && (
                <span className="inline-block w-2 h-4 bg-gray-400 ml-0.5 animate-pulse" />
              )}
            </div>
          </div>
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
