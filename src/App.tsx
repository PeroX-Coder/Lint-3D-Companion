import { useEffect, useState } from 'react';
import {
  Check,
  MessageSquare,
  Moon,
  MousePointer2,
  Pin,
  Smile,
  Sun,
} from 'lucide-react';
import { LintCompanion } from './components/LintCompanion';
import { LintColorId, LintMode } from './types/lint';
import {
  DEFAULT_LINT_COLOR,
  LINT_THEMES,
  getLintTheme,
  isValidLintColorId,
} from './utils/lintThemes';

const STORAGE_COLOR_KEY = 'lint_companion_color';

export default function App() {
  const [colorId, setColorId] = useState<LintColorId>(() => {
    if (typeof window === 'undefined') return DEFAULT_LINT_COLOR;
    try {
      const saved = window.localStorage.getItem(STORAGE_COLOR_KEY);
      return isValidLintColorId(saved) ? saved : DEFAULT_LINT_COLOR;
    } catch {
      return DEFAULT_LINT_COLOR;
    }
  });

  const [mode, setMode] = useState<LintMode>('follow');
  const [chatOpen, setChatOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [waveTrigger, setWaveTrigger] = useState(0);

  const theme = getLintTheme(colorId);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_COLOR_KEY, colorId);
    } catch {
      // ignore storage quota errors
    }
  }, [colorId]);

  const handleOpenChat = () => {
    setMenuOpen(false);
    if (mode === 'sleep') setMode('follow');
    setChatOpen(true);
  };

  const handleSetMode = (next: LintMode) => {
    setMenuOpen(false);
    if (next === 'sleep') setChatOpen(false);
    setMode(next);
  };

  const handleReplayGreeting = () => {
    setWaveTrigger((n) => n + 1);
  };

  return (
    <div className="min-h-screen bg-[#f7f8fa] text-slate-900">
      {/* Clean 3-zone top navigation bar */}
      <header className="sticky top-0 z-20 border-b border-slate-900/[0.06] bg-[#f7f8fa]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-8 px-6">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Lint
          </a>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex"
          >
            <a
              href="#behaviors"
              className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              Behaviors
            </a>
            <a
              href="#commands"
              className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              Commands
            </a>
            <a
              href="#palette"
              className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              Palette
            </a>
          </nav>

          <button
            type="button"
            onClick={handleOpenChat}
            className="cursor-pointer rounded-lg px-4 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
            style={{ backgroundColor: theme.accent }}
          >
            Open chat
          </button>
        </div>
      </header>

      <main id="top">
        {/* Open canvas hero giving Lint generous breathing room to glide */}
        <section className="studio-dot-grid relative border-b border-slate-900/[0.06]">
          <div className="mx-auto flex min-h-[72vh] max-w-5xl flex-col justify-end px-6 pb-16 pt-[332px] md:justify-center md:py-24">
            <div className="max-w-xl">
              <p className="text-sm font-medium text-slate-500">
                Interactive page companion
              </p>
              <h1
                className="mt-3 font-display font-bold tracking-[-0.03em] text-slate-900"
                style={{
                  fontSize: 'clamp(2.25rem, 4.4vw, 3.65rem)',
                  lineHeight: 1.08,
                  textWrap: 'balance',
                }}
              >
                Meet Lint, a small robot that lives inside this page.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600">
                Move your cursor across the screen to watch Lint glide with a gentle colorful trail. Click Lint anytime to chat, pin it to the top, put it to sleep, or switch its finish.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleOpenChat}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
                  style={{ backgroundColor: theme.accent }}
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>Chat with Lint</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSetMode(mode === 'pinned' ? 'follow' : 'pinned')}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-900/12 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  {mode === 'pinned' ? (
                    <>
                      <MousePointer2 className="h-4 w-4 text-slate-500" />
                      <span>Follow cursor</span>
                    </>
                  ) : (
                    <>
                      <Pin className="h-4 w-4 text-slate-500" />
                      <span>Pin to top</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Behaviors control section */}
        <section id="behaviors" className="mx-auto max-w-5xl px-6 py-20 md:py-24">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl">
              Behaviors you can trigger anytime
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
              Try each mode directly from the controls below or by clicking Lint wherever it floats.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-slate-900/[0.08] bg-slate-900/[0.08] sm:grid-cols-2 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => handleSetMode('follow')}
              className={`flex cursor-pointer flex-col items-start p-6 text-left transition-colors ${
                mode === 'follow' ? 'bg-white' : 'bg-[#fbfcfd] hover:bg-white'
              }`}
            >
              <MousePointer2
                className="h-5 w-5"
                style={{ color: mode === 'follow' ? theme.accent : '#64748b' }}
              />
              <h3 className="mt-4 font-display text-base font-semibold text-slate-900">
                Follow cursor
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Glides smoothly behind your pointer with spring motion and soft fading sparkles.
              </p>
              <span
                className="mt-4 text-xs font-medium"
                style={{ color: mode === 'follow' ? theme.accentText : '#94a3b8' }}
              >
                {mode === 'follow' ? 'Active now' : 'Switch to follow'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSetMode('pinned')}
              className={`flex cursor-pointer flex-col items-start p-6 text-left transition-colors ${
                mode === 'pinned' ? 'bg-white' : 'bg-[#fbfcfd] hover:bg-white'
              }`}
            >
              <Pin
                className="h-5 w-5"
                style={{ color: mode === 'pinned' ? theme.accent : '#64748b' }}
              />
              <h3 className="mt-4 font-display text-base font-semibold text-slate-900">
                Stay at top
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Perches quietly near the upper edge so you can read and scroll without distraction.
              </p>
              <span
                className="mt-4 text-xs font-medium"
                style={{ color: mode === 'pinned' ? theme.accentText : '#94a3b8' }}
              >
                {mode === 'pinned' ? 'Active now' : 'Pin at top'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSetMode(mode === 'sleep' ? 'follow' : 'sleep')}
              className={`flex cursor-pointer flex-col items-start p-6 text-left transition-colors ${
                mode === 'sleep' ? 'bg-white' : 'bg-[#fbfcfd] hover:bg-white'
              }`}
            >
              {mode === 'sleep' ? (
                <Sun className="h-5 w-5 text-amber-500" />
              ) : (
                <Moon className="h-5 w-5 text-slate-500" />
              )}
              <h3 className="mt-4 font-display text-base font-semibold text-slate-900">
                {mode === 'sleep' ? 'Wake up' : 'Sleep mode'}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Drifts down to the bottom corner, closes its visor eyes, and pauses the trail.
              </p>
              <span
                className="mt-4 text-xs font-medium"
                style={{ color: mode === 'sleep' ? '#b45309' : '#94a3b8' }}
              >
                {mode === 'sleep' ? 'Sleeping · tap to wake' : 'Rest in corner'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleReplayGreeting}
              className="flex cursor-pointer flex-col items-start bg-[#fbfcfd] p-6 text-left transition-colors hover:bg-white"
            >
              <Smile className="h-5 w-5 text-slate-500" />
              <h3 className="mt-4 font-display text-base font-semibold text-slate-900">
                Replay greeting
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Watch Lint bounce in, wiggle its antenna, wave hello, and introduce itself again.
              </p>
              <span className="mt-4 text-xs font-medium text-slate-400">
                Play animation
              </span>
            </button>
          </div>
        </section>

        {/* Simple editorial overview of clicking Lint */}
        <section
          id="commands"
          className="border-t border-slate-900/[0.06] bg-white"
        >
          <div className="mx-auto grid max-w-5xl grid-cols-1 gap-12 px-6 py-20 md:grid-cols-12 md:py-24">
            <div className="md:col-span-5">
              <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl">
                Built to stay small, quick, and polite.
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-slate-600">
                Clicking Lint opens a compact menu with everything you need—never a sprawling sidebar or heavy overlay.
              </p>
            </div>

            <div className="divide-y divide-slate-900/[0.07] md:col-span-7">
              <div className="pb-6">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  01. Streaming chat anchored below Lint
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  Ask questions, brainstorm copy, or request a short code snippet. Replies stream in cleanly with formatted markdown, links, lists, and code blocks.
                </p>
              </div>
              <div className="py-6">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  02. Natural motion with a quiet trail
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  Soft spring physics give Lint a subtle tilt while gliding across the screen. Its colorful ribbon and sparkle dots fade gently when you pause.
                </p>
              </div>
              <div className="pt-6">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  03. Thoughtful positioning on every screen
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  When the chat window opens, Lint stays steady above it so the panel never drifts away while you type, and automatically flips upward near the bottom edge.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Color finish selector */}
        <section id="palette" className="mx-auto max-w-5xl px-6 py-20 md:py-24">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl">
              Choose a finish
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
              Every palette updates Lint&apos;s ceramic shell, glowing visor eyes, trail colors, and chat accents instantly.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {LINT_THEMES.map((option) => {
              const selected = option.id === colorId;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setColorId(option.id)}
                  aria-pressed={selected}
                  className={`flex cursor-pointer flex-col items-start rounded-2xl border p-4 text-left transition-all ${
                    selected
                      ? 'border-slate-900/30 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.08)]'
                      : 'border-slate-900/[0.08] bg-white/70 hover:bg-white'
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-900/10"
                      style={{ backgroundColor: option.swatchHex }}
                    >
                      {selected && <Check className="h-4 w-4 text-white" />}
                    </span>
                    <div className="flex items-center gap-1" aria-hidden="true">
                      {option.trailPalette.slice(0, 3).map((dot, idx) => (
                        <span
                          key={idx}
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: dot }}
                        />
                      ))}
                    </div>
                  </div>
                  <h3 className="mt-4 font-display text-sm font-semibold text-slate-900">
                    {option.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {option.description}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      {/* Quiet minimal footer */}
      <footer className="border-t border-slate-900/[0.06] bg-white">
        <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-4 px-6 py-8 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3 text-sm text-slate-500">
            <span className="font-display font-semibold text-slate-900">Lint</span>
            <span aria-hidden="true">·</span>
            <span>Interactive companion experience</span>
          </div>
          <a
            href="#top"
            className="text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
          >
            Back to top
          </a>
        </div>
      </footer>

      {/* Live interactive companion layer */}
      <LintCompanion
        theme={theme}
        mode={mode}
        chatOpen={chatOpen}
        menuOpen={menuOpen}
        waveTrigger={waveTrigger}
        onModeChange={setMode}
        onColorChange={setColorId}
        onChatOpenChange={setChatOpen}
        onMenuOpenChange={setMenuOpen}
      />
    </div>
  );
}
