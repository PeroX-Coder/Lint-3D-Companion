import React from 'react';
import { LintMode, LintTheme } from '../types/lint';

interface LintCharacterProps {
  theme: LintTheme;
  mode: LintMode;
  isWaving: boolean;
  isWelcoming: boolean;
  isBlinking: boolean;
  isThinking: boolean;
  isHovered: boolean;
  eyeOffset: { x: number; y: number };
  tiltDeg: number;
  menuOpen: boolean;
  chatOpen: boolean;
  onClick: () => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

export const LintCharacter: React.FC<LintCharacterProps> = ({
  theme,
  mode,
  isWaving,
  isWelcoming,
  isBlinking,
  isThinking,
  isHovered,
  eyeOffset,
  tiltDeg,
  menuOpen,
  chatOpen,
  onClick,
  onMouseEnter,
  onMouseLeave,
}) => {
  const isSleeping = mode === 'sleep';
  const showHappyEyes = !isSleeping && (isWaving || isWelcoming || (isHovered && !isThinking));
  const gradientId = `lint-shell-${theme.id}`;
  const visorId = `lint-visor-${theme.id}`;
  const glowId = `lint-glow-${theme.id}`;

  const statusLabel = isSleeping
    ? 'sleeping'
    : mode === 'pinned'
      ? 'pinned at top'
      : 'following cursor';

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      aria-label={`Lint companion robot, ${statusLabel}. Click to open commands menu`}
      aria-expanded={menuOpen || chatOpen}
      data-testid="lint-character"
      data-mode={mode}
      data-color={theme.id}
      className="group relative flex h-[78px] w-[78px] cursor-pointer select-none items-center justify-center rounded-full border-0 bg-transparent p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
      style={{
        ['--tw-ring-color' as string]: theme.accent,
        transform: `rotate(${isSleeping ? 0 : tiltDeg.toFixed(2)}deg)`,
        transition: 'transform 120ms ease-out',
      }}
    >
      {/* Floating sleep Zzz glyphs */}
      {isSleeping && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-2 right-0 font-display text-xs font-semibold"
          style={{ color: theme.accentText }}
        >
          <span className="animate-lint-zzz-1 absolute right-2 top-2 text-[11px]">z</span>
          <span className="animate-lint-zzz-2 absolute right-0 top-0 text-[13px]">z</span>
          <span className="animate-lint-zzz-3 absolute right-3 -top-1 text-[10px]">Z</span>
        </div>
      )}

      <div
        className={`relative h-[78px] w-[78px] ${
          isWelcoming
            ? 'animate-lint-welcome'
            : isSleeping
              ? 'animate-lint-sleep opacity-90'
              : 'animate-lint-float'
        }`}
      >
        {/* Subtle hover glow behind Lint */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2 rounded-full opacity-0 transition-opacity duration-200 group-hover:opacity-60"
          style={{
            background: `radial-gradient(circle, ${theme.eyeGlow}55 0%, transparent 72%)`,
          }}
        />

        <svg
          viewBox="0 0 96 96"
          className={`h-full w-full drop-shadow-[0_10px_18px_rgba(15,23,42,0.14)] transition-transform duration-150 ${
            isHovered && !isSleeping ? 'scale-[1.06]' : 'scale-100'
          } group-active:scale-95`}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={theme.shellLight} />
              <stop offset="56%" stopColor={theme.shellMid} />
              <stop offset="100%" stopColor={theme.shellShadow} />
            </linearGradient>
            <linearGradient id={visorId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#0b1120" />
            </linearGradient>
            <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={theme.eyeGlow} stopOpacity="0.85" />
              <stop offset="100%" stopColor={theme.eyeGlow} stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Grounded shadow ellipse */}
          <ellipse
            cx="48"
            cy="87"
            rx={isSleeping ? 22 : 18}
            ry={isSleeping ? 4.5 : 3.5}
            fill="rgba(15, 23, 42, 0.12)"
          />

          {/* Tiny floating antenna */}
          <g className={isWaving || isWelcoming || isThinking ? 'animate-lint-antenna' : ''}>
            <line
              x1="48"
              y1="26"
              x2="48"
              y2="13"
              stroke={theme.shellStroke}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <circle cx="48" cy="11" r="7" fill={`url(#${glowId})`} />
            <circle
              cx="48"
              cy="11"
              r="4.2"
              fill={isSleeping ? '#94a3b8' : theme.accent}
              stroke={theme.shellLight}
              strokeWidth="1.4"
            />
          </g>

          {/* Left floating stub hand */}
          <g className={isWaving || isWelcoming ? 'animate-lint-wave-left' : ''}>
            <ellipse
              cx="14"
              cy={isSleeping ? 63 : 56}
              rx="6.2"
              ry="8.5"
              transform={isSleeping ? 'rotate(18 14 63)' : 'rotate(12 14 56)'}
              fill={`url(#${gradientId})`}
              stroke={theme.shellStroke}
              strokeWidth="1.8"
            />
          </g>

          {/* Right floating stub hand */}
          <g className={isWaving || isWelcoming ? 'animate-lint-wave-right' : ''}>
            <ellipse
              cx="82"
              cy={isSleeping ? 63 : 56}
              rx="6.2"
              ry="8.5"
              transform={isSleeping ? 'rotate(-18 82 63)' : 'rotate(-12 82 56)'}
              fill={`url(#${gradientId})`}
              stroke={theme.shellStroke}
              strokeWidth="1.8"
            />
          </g>

          {/* Main rounded ceramic body/head shell */}
          <rect
            x="19"
            y="24"
            width="58"
            height="51"
            rx="24"
            ry="24"
            fill={`url(#${gradientId})`}
            stroke={theme.shellStroke}
            strokeWidth="2.1"
          />

          {/* Top specular shine crescent */}
          <path
            d="M32 32 C39 27.5, 57 27.5, 64 32"
            fill="none"
            stroke="rgba(255,255,255,0.75)"
            strokeWidth="2.6"
            strokeLinecap="round"
            opacity={theme.id === 'slate' ? 0.25 : 0.9}
          />

          {/* Recessed dark glass visor screen */}
          <rect
            x="27"
            y="35"
            width="42"
            height="28"
            rx="12.5"
            ry="12.5"
            fill={`url(#${visorId})`}
            stroke="rgba(148,163,184,0.22)"
            strokeWidth="1"
          />

          {/* Subtle visor reflection line */}
          <path
            d="M33 40 C37 37.8, 43 37.6, 47 38.2"
            fill="none"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />

          {/* Animated eyes inside visor */}
          <g
            style={{
              transform: isSleeping
                ? 'translate(0px, 2px)'
                : `translate(${eyeOffset.x.toFixed(1)}px, ${eyeOffset.y.toFixed(1)}px)`,
              transition: 'transform 110ms ease-out',
            }}
          >
            {isSleeping ? (
              <>
                <path
                  d="M34.5 50 Q39 54 43.5 50"
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <path
                  d="M52.5 50 Q57 54 61.5 50"
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              </>
            ) : showHappyEyes ? (
              <>
                <path
                  d="M34.5 50.5 Q39 44.5 43.5 50.5"
                  fill="none"
                  stroke={theme.eyeGlow}
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                <path
                  d="M52.5 50.5 Q57 44.5 61.5 50.5"
                  fill="none"
                  stroke={theme.eyeGlow}
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
              </>
            ) : isBlinking ? (
              <>
                <line
                  x1="35"
                  y1="49"
                  x2="43"
                  y2="49"
                  stroke={theme.eyeGlow}
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <line
                  x1="53"
                  y1="49"
                  x2="61"
                  y2="49"
                  stroke={theme.eyeGlow}
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </>
            ) : isThinking ? (
              <>
                <circle cx="39" cy="49" r="3.4" fill={theme.eyeGlow} opacity="0.95" />
                <circle cx="48" cy="49" r="2.2" fill={theme.eyeGlow} opacity="0.55" />
                <circle cx="57" cy="49" r="3.4" fill={theme.eyeGlow} opacity="0.95" />
              </>
            ) : (
              <>
                {/* Soft eye glow halos */}
                <circle cx="39" cy="48.5" r="7.2" fill={`url(#${glowId})`} opacity="0.45" />
                <circle cx="57" cy="48.5" r="7.2" fill={`url(#${glowId})`} opacity="0.45" />
                {/* Rounded expressive LED eyes */}
                <rect x="35.2" y="43.5" width="7.6" height="10.2" rx="3.8" fill={theme.eyeGlow} />
                <rect x="53.2" y="43.5" width="7.6" height="10.2" rx="3.8" fill={theme.eyeGlow} />
                {/* Crisp white inner catchlights */}
                <circle cx="37.4" cy="46.2" r="1.4" fill="rgba(255,255,255,0.9)" />
                <circle cx="55.4" cy="46.2" r="1.4" fill="rgba(255,255,255,0.9)" />
              </>
            )}

            {/* Soft digital cheeks */}
            {!isSleeping && (
              <>
                <ellipse
                  cx="32.5"
                  cy="55.2"
                  rx="2.6"
                  ry="1.4"
                  fill={theme.cheekColor}
                  opacity={showHappyEyes ? 0.65 : 0.34}
                />
                <ellipse
                  cx="63.5"
                  cy="55.2"
                  rx="2.6"
                  ry="1.4"
                  fill={theme.cheekColor}
                  opacity={showHappyEyes ? 0.65 : 0.34}
                />
              </>
            )}
          </g>

          {/* Subtle chin badge dot matching accent color */}
          <circle
            cx="48"
            cy="68.8"
            r="2.1"
            fill={isSleeping ? '#94a3b8' : theme.accent}
            opacity="0.85"
          />
        </svg>
      </div>
    </button>
  );
};
