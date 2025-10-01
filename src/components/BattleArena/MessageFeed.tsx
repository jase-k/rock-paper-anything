import { Message } from '../../types/game';
import { useEffect, useRef } from 'react';

interface MessageFeedProps {
  messages: Message[];
}

export default function MessageFeed({ messages }: MessageFeedProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-gray-400">
        <p>No messages yet. The battle will begin soon...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 overflow-y-auto max-h-[600px] pr-4">
      {messages.map((message) => (
        <div
          key={message.id}
          className={`p-4 rounded-lg ${
            message.speaker === 'Judge'
              ? 'bg-purple-900 border-2 border-purple-500'
              : message.wasInterrupted
              ? 'bg-orange-900 border-2 border-orange-500'
              : 'bg-gray-700'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="font-semibold text-white text-lg">
              {message.speaker}
            </span>
            <div className="flex items-center gap-3 text-sm">
              <span className="text-gray-400">
                {message.wordCount} words
              </span>
              {message.wasInterrupted && (
                <span className="text-orange-400 font-semibold">
                  INTERRUPTED
                </span>
              )}
              <span className="text-gray-400">
                {message.timestamp.toLocaleTimeString()}
              </span>
            </div>
          </div>
          <p className="text-gray-200 leading-relaxed whitespace-pre-wrap">
            {message.text}
          </p>
        </div>
      ))}
      <div ref={messagesEndRef} />
    </div>
  );
}

