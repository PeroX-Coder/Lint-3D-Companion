import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { RotateCcw, SendHorizontal, Square, Trash2, X } from 'lucide-react';
import { AnchoredPlacement, ChatMessage, LintTheme } from '../types/lint';

interface LintChatWindowProps {
  theme: LintTheme;
  placement: AnchoredPlacement;
  messages: ChatMessage[];
  isStreaming: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
  onClear: () => void;
  onRetry: () => void;
  onClose: () => void;
}

const STARTER_PROMPTS = [
  'Who are you?',
  'Give me a tiny coding tip',
  'Tell me a short fun fact',
];

export const LintChatWindow: React.FC<LintChatWindowProps> = ({
  theme,
  placement,
  messages,
  isStreaming,
  onSend,
  onStop,
  onClear,
  onRetry,
  onClose,
}) => {
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isStreaming]);

  const handleSubmit = (event?: React.FormEvent) => {
    event?.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned || isStreaming) return;
    setDraft('');
    onSend(cleaned);
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSubmit();
    }
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setDraft(event.target.value);
    event.target.style.height = 'auto';
    event.target.style.height = `${Math.min(event.target.scrollHeight, 108)}px`;
  };

  return (
    <section
      role="dialog"
      aria-label="Chat with Lint"
      data-testid="lint-chat-window"
      className="animate-lint-pop fixed z-50 flex flex-col overflow-hidden rounded-2xl border border-slate-900/10 bg-white/97 shadow-[0_22px_50px_rgba(15,23,42,0.16)] backdrop-blur-md"
      style={{
        left: placement.left,
        top: placement.top,
        width: placement.width,
        height: 410,
        maxHeight: 'calc(100vh - 140px)',
      }}
    >
      {/* Header */}
      <header className="flex items-center justify-between border-b border-slate-900/[0.07] px-3.5 py-2.5">
        <div className="flex items-center gap-2.5">
          <div
            aria-hidden="true"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-900/10"
            style={{ backgroundColor: theme.shellMid }}
          >
            <div className="flex h-3.5 w-5 items-center justify-center gap-1 rounded-[4px] bg-slate-900">
              <span
                className="h-1.5 w-1 rounded-full"
                style={{ backgroundColor: theme.eyeGlow }}
              />
              <span
                className="h-1.5 w-1 rounded-full"
                style={{ backgroundColor: theme.eyeGlow }}
              />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5">
            <h2 className="font-display text-sm font-semibold text-slate-900">Lint</h2>
            {isStreaming && (
              <span className="text-[11px] text-slate-500">Typing…</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              aria-label="Clear chat history"
              title="Clear chat"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat window"
            title="Close chat"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Scrollable conversation stream */}
      <div
        ref={scrollRef}
        className="lint-chat-scroll flex-1 overflow-y-auto px-3.5 py-3"
      >
        {messages.length === 0 ? (
          <div className="flex h-full flex-col justify-between py-1">
            <div>
              <p className="font-display text-sm font-semibold text-slate-900">
                Hey there, I&apos;m Lint.
              </p>
              <p className="mt-1 text-[13px] leading-relaxed text-slate-500">
                Ask for a quick answer, a markdown snippet, or a tiny idea.
              </p>
            </div>

            <div className="mt-4 flex flex-col gap-1.5">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onSend(prompt)}
                  className="cursor-pointer rounded-xl border border-slate-900/[0.08] bg-slate-50/70 px-3 py-2 text-left text-[13px] text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {messages.map((message) => {
              const isUser = message.role === 'user';

              if (isUser) {
                return (
                  <div key={message.id} className="flex justify-end">
                    <div
                      className="max-w-[85%] rounded-2xl rounded-br-md px-3 py-2 text-[13.5px] leading-relaxed text-white"
                      style={{ backgroundColor: theme.accent }}
                    >
                      {message.content}
                    </div>
                  </div>
                );
              }

              return (
                <div key={message.id} className="flex justify-start">
                  <div
                    className={`max-w-[92%] rounded-2xl rounded-bl-md border px-3 py-2 ${
                      message.isError
                        ? 'border-rose-200 bg-rose-50 text-rose-800'
                        : 'border-slate-900/[0.06] bg-slate-50/90 text-slate-900'
                    }`}
                  >
                    {message.content ? (
                      <div className="lint-markdown">
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={{
                            a: ({ ...props }) => (
                              <a
                                {...props}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ color: theme.accentText }}
                              />
                            ),
                          }}
                        >
                          {message.content}
                        </ReactMarkdown>
                        {message.isStreaming && (
                          <span
                            aria-hidden="true"
                            className="animate-stream-cursor"
                            style={{ backgroundColor: theme.accent }}
                          />
                        )}
                      </div>
                    ) : message.isStreaming ? (
                      <div className="flex items-center gap-1.5 py-1 text-xs text-slate-500">
                        <span
                          aria-hidden="true"
                          className="animate-stream-cursor"
                          style={{ backgroundColor: theme.accent, marginLeft: 0 }}
                        />
                        <span>Thinking…</span>
                      </div>
                    ) : null}

                    {message.isError && (
                      <button
                        type="button"
                        onClick={onRetry}
                        className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-rose-700 ring-1 ring-rose-200 transition-colors hover:bg-rose-100"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Try again</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-slate-900/[0.07] bg-white p-2.5"
      >
        <div className="flex items-end gap-2 rounded-xl border border-slate-900/10 bg-slate-50/70 px-2.5 py-1.5 focus-within:border-slate-900/25 focus-within:bg-white">
          <textarea
            ref={inputRef}
            rows={1}
            value={draft}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="Ask Lint anything…"
            aria-label="Message Lint"
            className="max-h-[108px] flex-1 resize-none border-0 bg-transparent py-1 text-[13.5px] leading-snug text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop response"
              title="Stop"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-slate-900 text-white transition-opacity hover:opacity-85"
            >
              <Square className="h-3 w-3 fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label="Send message"
              title="Send"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-35"
              style={{ backgroundColor: theme.accent }}
            >
              <SendHorizontal className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </form>
    </section>
  );
};
