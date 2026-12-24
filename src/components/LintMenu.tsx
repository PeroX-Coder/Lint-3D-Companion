import React, { useState } from 'react';
import {
  Check,
  MessageSquare,
  Moon,
  MousePointer2,
  Palette,
  Pin,
  Smile,
  Sun,
  X,
} from 'lucide-react';
import { AnchoredPlacement, LintColorId, LintMode, LintTheme } from '../types/lint';
import { LINT_THEMES } from '../utils/lintThemes';

interface LintMenuProps {
  theme: LintTheme;
  mode: LintMode;
  placement: AnchoredPlacement;
  onOpenChat: () => void;
  onTogglePin: () => void;
  onToggleSleep: () => void;
  onSelectColor: (colorId: LintColorId) => void;
  onWaveHello: () => void;
  onClose: () => void;
}

export const LintMenu: React.FC<LintMenuProps> = ({
  theme,
  mode,
  placement,
  onOpenChat,
  onTogglePin,
  onToggleSleep,
  onSelectColor,
  onWaveHello,
  onClose,
}) => {
  const [showColors, setShowColors] = useState(false);

  const isPinned = mode === 'pinned';
  const isSleeping = mode === 'sleep';
  const modeText = isSleeping ? 'Sleeping' : isPinned ? 'Pinned at top' : 'Following';

  return (
    <div
      role="dialog"
      aria-label="Lint commands"
      data-testid="lint-menu"
      className="animate-lint-pop fixed z-50 rounded-2xl border border-slate-900/10 bg-white/95 p-2 shadow-[0_18px_40px_rgba(15,23,42,0.14)] backdrop-blur-md"
      style={{
        left: placement.left,
        top: placement.top,
        width: placement.width,
      }}
    >
      {/* Header row */}
      <div className="flex items-center justify-between px-2.5 pb-1.5 pt-1">
        <div className="flex items-center gap-2">
          <span className="font-display text-sm font-semibold text-slate-900">Lint</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="text-xs text-slate-500">{modeText}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Lint menu"
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="my-1 h-px bg-slate-900/[0.06]" />

      {/* Action list */}
      <div className="flex flex-col gap-0.5">
        <button
          type="button"
          onClick={onOpenChat}
          className="flex min-h-[40px] w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm font-medium text-slate-900 transition-colors hover:bg-slate-100"
        >
          <span className="flex items-center gap-2.5">
            <MessageSquare className="h-4 w-4" style={{ color: theme.accent }} />
            <span>Chat</span>
          </span>
          <span className="text-xs font-normal text-slate-400">Ask anything</span>
        </button>

        <button
          type="button"
          onClick={onTogglePin}
          className="flex min-h-[40px] w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm font-medium text-slate-900 transition-colors hover:bg-slate-100"
        >
          <span className="flex items-center gap-2.5">
            {isPinned ? (
              <MousePointer2 className="h-4 w-4 text-slate-500" />
            ) : (
              <Pin className="h-4 w-4 text-slate-500" />
            )}
            <span>{isPinned ? 'Follow cursor' : 'Stay at top'}</span>
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleSleep}
          className="flex min-h-[40px] w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm font-medium text-slate-900 transition-colors hover:bg-slate-100"
        >
          <span className="flex items-center gap-2.5">
            {isSleeping ? (
              <Sun className="h-4 w-4 text-amber-500" />
            ) : (
              <Moon className="h-4 w-4 text-slate-500" />
            )}
            <span>{isSleeping ? 'Wake up' : 'Sleep mode'}</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => setShowColors((prev) => !prev)}
          aria-expanded={showColors}
          className="flex min-h-[40px] w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm font-medium text-slate-900 transition-colors hover:bg-slate-100"
        >
          <span className="flex items-center gap-2.5">
            <Palette className="h-4 w-4 text-slate-500" />
            <span>Change color</span>
          </span>
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 rounded-full border border-slate-900/10"
            style={{ backgroundColor: theme.swatchHex }}
          />
        </button>

        {showColors && (
          <div
            role="radiogroup"
            aria-label="Lint color options"
            className="mx-1 mb-1 flex items-center justify-between gap-1.5 rounded-xl bg-slate-50 p-2"
          >
            {LINT_THEMES.map((option) => {
              const selected = option.id === theme.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={option.name}
                  title={option.name}
                  onClick={() => onSelectColor(option.id)}
                  className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-transform hover:scale-105 ${
                    selected
                      ? 'scale-105 border-transparent ring-2 ring-slate-900/35 ring-offset-2 ring-offset-slate-50'
                      : 'border-slate-900/10'
                  }`}
                  style={{ backgroundColor: option.swatchHex }}
                >
                  {selected && <Check className="h-4 w-4 text-white" />}
                </button>
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={onWaveHello}
          className="flex min-h-[40px] w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm font-medium text-slate-900 transition-colors hover:bg-slate-100"
        >
          <span className="flex items-center gap-2.5">
            <Smile className="h-4 w-4 text-slate-500" />
            <span>Say hello</span>
          </span>
        </button>
      </div>
    </div>
  );
};
