import React from 'react';
import { AnchoredPlacement, LintTheme } from '../types/lint';

interface LintWelcomeBubbleProps {
  theme: LintTheme;
  placement: AnchoredPlacement;
  onStartChat: () => void;
  onDismiss: () => void;
}

export const LintWelcomeBubble: React.FC<LintWelcomeBubbleProps> = ({
  theme,
  placement,
  onStartChat,
  onDismiss,
}) => {
  return (
    <div
      role="region"
      aria-label="Lint introduction"
      data-testid="lint-welcome-bubble"
      className="animate-lint-pop fixed z-40 rounded-2xl border border-slate-900/10 bg-white/95 p-4 shadow-[0_18px_40px_rgba(15,23,42,0.12)] backdrop-blur-md"
      style={{
        left: placement.left,
        top: placement.top,
        width: placement.width,
      }}
    >
      <p className="font-display text-sm font-semibold text-slate-900">
        Hi, I&apos;m Lint!
      </p>
      <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
        I&apos;ll glide along with your cursor. Click me anytime to chat, stay at the top, take a nap, or change my color.
      </p>
      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={onStartChat}
          className="cursor-pointer rounded-lg px-3.5 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
          style={{ backgroundColor: theme.accent }}
        >
          Open chat
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="cursor-pointer rounded-lg px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap shrink-0"
        >
          Got it
        </button>
      </div>
    </div>
  );
};
