import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChatMessage,
  LintColorId,
  LintMode,
  LintMotionState,
  LintTheme,
  TrailParticle,
  Vector2,
} from '../types/lint';
import {
  LINT_HALF,
  clamp,
  computeAnchoredPlacement,
  createTrailParticle,
  getLintTarget,
  stepLintMotion,
  stepTrailParticles,
} from '../utils/lintPhysics';
import { streamLintReply } from '../utils/streamChat';
import { LintCharacter } from './LintCharacter';
import { LintChatWindow } from './LintChatWindow';
import { LintMenu } from './LintMenu';
import { LintWelcomeBubble } from './LintWelcomeBubble';
import { TrailCanvas } from './TrailCanvas';

interface LintCompanionProps {
  theme: LintTheme;
  mode: LintMode;
  chatOpen: boolean;
  menuOpen: boolean;
  waveTrigger: number;
  onModeChange: (mode: LintMode) => void;
  onColorChange: (colorId: LintColorId) => void;
  onChatOpenChange: (open: boolean) => void;
  onMenuOpenChange: (open: boolean) => void;
}

export const LintCompanion: React.FC<LintCompanionProps> = ({
  theme,
  mode,
  chatOpen,
  menuOpen,
  waveTrigger,
  onModeChange,
  onColorChange,
  onChatOpenChange,
  onMenuOpenChange,
}) => {
  const skipIntro =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [welcomeOpen, setWelcomeOpen] = useState(!skipIntro);
  const [isWelcoming, setIsWelcoming] = useState(!skipIntro);
  const [isWaving, setIsWaving] = useState(!skipIntro);
  const [isBlinking, setIsBlinking] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [tiltDeg, setTiltDeg] = useState(0);
  const [eyeOffset, setEyeOffset] = useState<Vector2>({ x: 0, y: 0 });
  const getInitialSpawn = (): Vector2 => {
    const w = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const h = typeof window !== 'undefined' ? window.innerHeight : 800;
    if (w >= 960) {
      return {
        x: clamp(w * 0.72, 740, w - 210),
        y: clamp(h * 0.28, 175, 260),
      };
    }
    return { x: w * 0.5, y: 132 };
  };

  const initialSpawnRef = useRef<Vector2>(getInitialSpawn());

  const [anchorPos, setAnchorPos] = useState<Vector2>(initialSpawnRef.current);
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const lastUserPromptRef = useRef<string>('');

  // High-frequency refs so animation runs smoothly without React re-rendering every frame
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const motionRef = useRef<LintMotionState>({
    x: initialSpawnRef.current.x,
    y: initialSpawnRef.current.y,
    vx: 0,
    vy: 0,
    tilt: 0,
  });
  const cursorRef = useRef<Vector2>({
    x: initialSpawnRef.current.x,
    y: initialSpawnRef.current.y,
  });
  const lockedAnchorRef = useRef<Vector2 | null>(null);
  const particlesRef = useRef<TrailParticle[]>([]);
  const ribbonRef = useRef<Array<{ x: number; y: number; life: number }>>([]);
  const paletteRef = useRef<string[]>(theme.trailPalette);
  const positionRef = useRef<Vector2>({ x: motionRef.current.x, y: motionRef.current.y });

  const modeRef = useRef(mode);
  const chatOpenRef = useRef(chatOpen);
  const menuOpenRef = useRef(menuOpen);
  const welcomeOpenRef = useRef(welcomeOpen);
  const spawnCounterRef = useRef(0);
  const lastUiSyncRef = useRef(0);

  useEffect(() => {
    paletteRef.current = theme.trailPalette;
  }, [theme.trailPalette]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    chatOpenRef.current = chatOpen;
    if (chatOpen) {
      setWelcomeOpen(false);
      if (modeRef.current === 'sleep') {
        onModeChange('follow');
      }
      const nextAnchor: Vector2 =
        modeRef.current === 'pinned'
          ? { x: window.innerWidth * 0.5, y: 104 }
          : {
              x: clamp(motionRef.current.x, 190, Math.max(190, window.innerWidth - 190)),
              y: clamp(motionRef.current.y, 108, Math.max(120, window.innerHeight - 468)),
            };
      lockedAnchorRef.current = nextAnchor;
      setAnchorPos(nextAnchor);
    } else if (!menuOpenRef.current) {
      lockedAnchorRef.current = null;
    }
  }, [chatOpen, onModeChange]);

  useEffect(() => {
    menuOpenRef.current = menuOpen;
    if (menuOpen) {
      setWelcomeOpen(false);
      const nextAnchor = { x: motionRef.current.x, y: motionRef.current.y };
      lockedAnchorRef.current = nextAnchor;
      setAnchorPos(nextAnchor);
    } else if (!chatOpenRef.current) {
      lockedAnchorRef.current = null;
    }
  }, [menuOpen]);

  useEffect(() => {
    welcomeOpenRef.current = welcomeOpen;
  }, [welcomeOpen]);

  // Clear welcome entrance class after bounce finishes
  useEffect(() => {
    if (!isWelcoming) return;
    const timer = window.setTimeout(() => setIsWelcoming(false), 780);
    return () => window.clearTimeout(timer);
  }, [isWelcoming]);

  // Clear waving pose after wave finishes
  useEffect(() => {
    if (!isWaving) return;
    const timer = window.setTimeout(() => setIsWaving(false), 1550);
    return () => window.clearTimeout(timer);
  }, [isWaving]);

  // Replay greeting only when waveTrigger actually increments
  const lastHandledWaveRef = useRef(waveTrigger);
  useEffect(() => {
    if (waveTrigger === lastHandledWaveRef.current) {
      return;
    }
    lastHandledWaveRef.current = waveTrigger;
    if (modeRef.current === 'sleep') {
      onModeChange('follow');
    }
    onMenuOpenChange(false);
    onChatOpenChange(false);
    setWelcomeOpen(true);
    setIsWelcoming(true);
    setIsWaving(true);
  }, [waveTrigger, onMenuOpenChange, onChatOpenChange, onModeChange]);

  // Periodic natural blinking
  useEffect(() => {
    let timeoutId = 0;
    const scheduleBlink = () => {
      const delay = 2800 + Math.random() * 2600;
      timeoutId = window.setTimeout(() => {
        setIsBlinking(true);
        window.setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 150);
      }, delay);
    };
    scheduleBlink();
    return () => window.clearTimeout(timeoutId);
  }, []);

  // Track pointer position & viewport resize
  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      cursorRef.current = { x: event.clientX, y: event.clientY };
    };
    const handleResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (menuOpenRef.current) onMenuOpenChange(false);
        else if (chatOpenRef.current) onChatOpenChange(false);
        else if (welcomeOpenRef.current) setWelcomeOpen(false);
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('resize', handleResize);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onMenuOpenChange, onChatOpenChange]);

  // Main physics + trail simulation loop
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const currentViewport = { width: window.innerWidth, height: window.innerHeight };
      const target = getLintTarget(
        modeRef.current,
        cursorRef.current,
        currentViewport,
        chatOpenRef.current,
        menuOpenRef.current,
        lockedAnchorRef.current,
        welcomeOpenRef.current
      );

      const next = stepLintMotion(motionRef.current, target, dt, currentViewport);
      motionRef.current = next;
      positionRef.current = { x: next.x, y: next.y };

      if (wrapperRef.current) {
        wrapperRef.current.style.transform = `translate3d(${(next.x - LINT_HALF).toFixed(1)}px, ${(next.y - LINT_HALF).toFixed(1)}px, 0)`;
      }

      // Gentle colorful trail updates while awake and gliding
      const speed = Math.hypot(next.vx, next.vy);
      if (!prefersReducedMotion && modeRef.current !== 'sleep' && speed > 18) {
        spawnCounterRef.current += dt;
        if (spawnCounterRef.current >= 0.028) {
          spawnCounterRef.current = 0;
          particlesRef.current.push(
            createTrailParticle(
              { x: next.x, y: next.y + 8 },
              { x: next.vx, y: next.vy },
              paletteRef.current,
              now * 0.001 + speed * 0.01
            )
          );
          if (particlesRef.current.length > 64) {
            particlesRef.current.shift();
          }
          ribbonRef.current.push({ x: next.x, y: next.y + 6, life: 0 });
          if (ribbonRef.current.length > 26) {
            ribbonRef.current.shift();
          }
        }
      }

      // Age trail ribbon & particles
      particlesRef.current = stepTrailParticles(particlesRef.current, dt);
      const nextRibbon: Array<{ x: number; y: number; life: number }> = [];
      for (const point of ribbonRef.current) {
        const life = point.life + dt * 2.1;
        if (life < 1) {
          nextRibbon.push({ ...point, life });
        }
      }
      ribbonRef.current = nextRibbon;

      // Throttle low-frequency React UI state sync (tilt, eye tracking, anchored popover)
      if (now - lastUiSyncRef.current > 65) {
        lastUiSyncRef.current = now;
        const dx = cursorRef.current.x - next.x;
        const dy = cursorRef.current.y - next.y;
        const dist = Math.hypot(dx, dy) || 1;
        const lookScale = Math.min(1, dist / 220);

        setEyeOffset({
          x: (dx / dist) * 3.1 * lookScale,
          y: (dy / dist) * 2.2 * lookScale,
        });
        setTiltDeg(next.tilt);

        if (menuOpenRef.current || chatOpenRef.current || welcomeOpenRef.current) {
          setAnchorPos({ x: next.x, y: next.y });
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Cancel any in-flight stream on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const handleBurstSparkles = useCallback(() => {
    const pos = motionRef.current;
    for (let i = 0; i < 10; i++) {
      const angle = (Math.PI * 2 * i) / 10;
      particlesRef.current.push({
        x: pos.x,
        y: pos.y,
        vx: Math.cos(angle) * 95,
        vy: Math.sin(angle) * 95,
        radius: 4.5,
        life: 0,
        maxLife: 0.65,
        color: paletteRef.current[i % paletteRef.current.length],
        shape: i % 2 === 0 ? 'spark' : 'dot',
      });
    }
  }, []);

  const handleLintClick = useCallback(() => {
    handleBurstSparkles();
    if (welcomeOpen) {
      setWelcomeOpen(false);
    }
    if (chatOpen) {
      onMenuOpenChange(!menuOpen);
      return;
    }
    onMenuOpenChange(!menuOpen);
  }, [handleBurstSparkles, welcomeOpen, chatOpen, menuOpen, onMenuOpenChange]);

  const handleOpenChat = useCallback(() => {
    onMenuOpenChange(false);
    setWelcomeOpen(false);
    if (mode === 'sleep') {
      onModeChange('follow');
    }
    onChatOpenChange(true);
    setIsWaving(true);
    handleBurstSparkles();
  }, [mode, onModeChange, onMenuOpenChange, onChatOpenChange, handleBurstSparkles]);

  const handleTogglePin = useCallback(() => {
    onMenuOpenChange(false);
    onModeChange(mode === 'pinned' ? 'follow' : 'pinned');
    handleBurstSparkles();
  }, [mode, onMenuOpenChange, onModeChange, handleBurstSparkles]);

  const handleToggleSleep = useCallback(() => {
    onMenuOpenChange(false);
    if (mode === 'sleep') {
      onModeChange('follow');
      setIsWaving(true);
      handleBurstSparkles();
    } else {
      onChatOpenChange(false);
      onModeChange('sleep');
    }
  }, [mode, onMenuOpenChange, onChatOpenChange, onModeChange, handleBurstSparkles]);

  const handleWaveHello = useCallback(() => {
    onMenuOpenChange(false);
    onChatOpenChange(false);
    if (mode === 'sleep') {
      onModeChange('follow');
    }
    setWelcomeOpen(true);
    setIsWelcoming(true);
    setIsWaving(true);
    handleBurstSparkles();
  }, [mode, onMenuOpenChange, onChatOpenChange, onModeChange, handleBurstSparkles]);

  const runChatStream = useCallback(
    async (userText: string, existingHistory: ChatMessage[]) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const assistantId = `assistant-${Date.now()}`;
      lastUserPromptRef.current = userText;

      const payloadMessages = [
        ...existingHistory
          .filter((m) => !m.isError && m.content.trim().length > 0)
          .map((m) => ({ role: m.role, content: m.content })),
        { role: 'user' as const, content: userText },
      ];

      setIsStreaming(true);
      setMessages((prev) => [
        ...prev,
        { id: assistantId, role: 'assistant', content: '', isStreaming: true },
      ]);

      try {
        await streamLintReply({
          messages: payloadMessages,
          signal: controller.signal,
          onDelta: (chunk) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, content: m.content + chunk } : m
              )
            );
          },
        });

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  isStreaming: false,
                  content: m.content || 'All done! Anything else I can help with?',
                }
              : m
          )
        );
      } catch (error) {
        if (controller.signal.aborted) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, isStreaming: false } : m
            )
          );
          return;
        }
        const message =
          error instanceof Error
            ? error.message
            : 'Lint could not reply just now. Please try again.';
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: message, isStreaming: false, isError: true }
              : m
          )
        );
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        setIsStreaming(false);
      }
    },
    []
  );

  const handleSendMessage = useCallback(
    (rawText: string) => {
      const text = rawText.trim();
      if (!text || isStreaming) return;
      const historySnapshot = messages;
      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: text,
      };
      setMessages((prev) => [...prev, userMsg]);
      void runChatStream(text, historySnapshot);
    },
    [isStreaming, messages, runChatStream]
  );

  const handleRetry = useCallback(() => {
    const prompt = lastUserPromptRef.current;
    if (!prompt || isStreaming) return;

    const historyWithoutLastError = messages.filter(
      (msg, index) => !(index === messages.length - 1 && msg.isError)
    );
    const trimmed =
      historyWithoutLastError[historyWithoutLastError.length - 1]?.role === 'user'
        ? historyWithoutLastError.slice(0, -1)
        : historyWithoutLastError;

    setMessages(historyWithoutLastError);
    void runChatStream(prompt, trimmed);
  }, [isStreaming, messages, runChatStream]);

  const handleStopStream = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  const handleClearChat = useCallback(() => {
    abortControllerRef.current?.abort();
    setIsStreaming(false);
    setMessages([]);
  }, []);

  const menuPlacement = computeAnchoredPlacement(anchorPos, 232, 260, viewport, 14);
  const welcomePlacement = computeAnchoredPlacement(anchorPos, 286, 152, viewport, 16);
  const chatPlacement = computeAnchoredPlacement(anchorPos, 356, 410, viewport, 14);

  return (
    <>
      <TrailCanvas
        particlesRef={particlesRef}
        ribbonRef={ribbonRef}
        paletteRef={paletteRef}
        positionRef={positionRef}
      />

      {/* Smoothly gliding Lint character */}
      <div
        ref={wrapperRef}
        className="fixed left-0 top-0 z-40 will-change-transform"
        style={{
          transform: `translate3d(${(motionRef.current.x - LINT_HALF).toFixed(1)}px, ${(motionRef.current.y - LINT_HALF).toFixed(1)}px, 0)`,
        }}
      >
        <LintCharacter
          theme={theme}
          mode={mode}
          isWaving={isWaving}
          isWelcoming={isWelcoming}
          isBlinking={isBlinking}
          isThinking={isStreaming}
          isHovered={isHovered}
          eyeOffset={eyeOffset}
          tiltDeg={tiltDeg}
          menuOpen={menuOpen}
          chatOpen={chatOpen}
          onClick={handleLintClick}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        />
      </div>

      {/* First-meet welcome intro bubble */}
      {welcomeOpen && !menuOpen && !chatOpen && (
        <LintWelcomeBubble
          theme={theme}
          placement={welcomePlacement}
          onStartChat={handleOpenChat}
          onDismiss={() => setWelcomeOpen(false)}
        />
      )}

      {/* Command menu shown when clicking Lint */}
      {menuOpen && (
        <LintMenu
          theme={theme}
          mode={mode}
          placement={menuPlacement}
          onOpenChat={handleOpenChat}
          onTogglePin={handleTogglePin}
          onToggleSleep={handleToggleSleep}
          onSelectColor={(colorId) => {
            onColorChange(colorId);
            handleBurstSparkles();
          }}
          onWaveHello={handleWaveHello}
          onClose={() => onMenuOpenChange(false)}
        />
      )}

      {/* Compact markdown-capable streaming chat window anchored below Lint */}
      {chatOpen && !menuOpen && (
        <LintChatWindow
          theme={theme}
          placement={chatPlacement}
          messages={messages}
          isStreaming={isStreaming}
          onSend={handleSendMessage}
          onStop={handleStopStream}
          onClear={handleClearChat}
          onRetry={handleRetry}
          onClose={() => onChatOpenChange(false)}
        />
      )}
    </>
  );
};
