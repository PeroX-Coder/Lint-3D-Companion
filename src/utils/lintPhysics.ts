import {
  AnchoredPlacement,
  LintMode,
  LintMotionState,
  TrailParticle,
  Vector2,
} from '../types/lint';

export const LINT_SIZE = 118;
export const LINT_HALF = LINT_SIZE / 2;

export function clamp(value: number, min: number, max: number): number {
  if (min > max) return min;
  return Math.min(Math.max(value, min), max);
}

/**
 * Computes the resting target position for Lint depending on its current mode.
 */
export function getLintTarget(
  mode: LintMode,
  cursor: Vector2,
  viewport: { width: number; height: number },
  chatOpen: boolean,
  menuOpen: boolean,
  lockedAnchor: Vector2 | null,
  welcomeActive: boolean
): Vector2 {
  const marginX = Math.max(LINT_HALF + 16, 72);
  const marginTop = 122;
  const marginBottom = Math.max(LINT_HALF + 20, 80);

  if (welcomeActive && mode === 'follow' && !chatOpen && !menuOpen) {
    if (viewport.width >= 960) {
      return {
        x: clamp(viewport.width * 0.72, 740, viewport.width - 210),
        y: clamp(viewport.height * 0.28, 178, 250),
      };
    }
    return {
      x: clamp(viewport.width * 0.5, marginX, viewport.width - marginX),
      y: clamp(138, 122, 160),
    };
  }

  if (mode === 'sleep') {
    return {
      x: clamp(viewport.width - 88, marginX, viewport.width - marginX),
      y: clamp(viewport.height - 86, marginTop, viewport.height - 76),
    };
  }

  if (mode === 'pinned') {
    return {
      x: clamp(viewport.width * 0.5, marginX, viewport.width - marginX),
      y: clamp(122, 118, Math.max(122, viewport.height - marginBottom)),
    };
  }

  if ((chatOpen || menuOpen) && lockedAnchor) {
    const safeBottom = chatOpen ? Math.max(marginBottom, viewport.height - 460) : viewport.height - marginBottom;
    return {
      x: clamp(lockedAnchor.x, marginX, viewport.width - marginX),
      y: clamp(lockedAnchor.y, marginTop, Math.max(marginTop, safeBottom)),
    };
  }

  // Offset slightly to the side-top of the pointer so Lint follows curiously without blocking clicks
  const offsetX = cursor.x > viewport.width * 0.72 ? -64 : 64;
  const offsetY = cursor.y < 140 ? 48 : -44;

  return {
    x: clamp(cursor.x + offsetX, marginX, viewport.width - marginX),
    y: clamp(cursor.y + offsetY, marginTop, viewport.height - marginBottom),
  };
}

/**
 * Advances Lint's smooth damped glide physics by delta time (seconds).
 */
export function stepLintMotion(
  current: LintMotionState,
  target: Vector2,
  dtSeconds: number,
  viewport: { width: number; height: number }
): LintMotionState {
  const dt = clamp(dtSeconds, 0.001, 0.05);
  const stiffness = 62;
  const damping = 12.5;

  const ax = (target.x - current.x) * stiffness - current.vx * damping;
  const ay = (target.y - current.y) * stiffness - current.vy * damping;

  let vx = current.vx + ax * dt;
  let vy = current.vy + ay * dt;

  // Cap max speed so rapid mouse jumps feel graceful and silky
  const speed = Math.hypot(vx, vy);
  const maxSpeed = 860;
  if (speed > maxSpeed) {
    const scale = maxSpeed / speed;
    vx *= scale;
    vy *= scale;
  }

  const marginX = LINT_HALF + 10;
  const marginY = LINT_HALF + 10;
  const x = clamp(current.x + vx * dt, marginX, Math.max(marginX, viewport.width - marginX));
  const y = clamp(current.y + vy * dt, marginY, Math.max(marginY, viewport.height - marginY));

  const targetTilt = clamp(vx * 0.035, -16, 16);
  const tilt = current.tilt + (targetTilt - current.tilt) * Math.min(1, dt * 10);

  return { x, y, vx, vy, tilt };
}

/**
 * Advances colorful trail particles and removes expired entries.
 */
export function stepTrailParticles(
  particles: TrailParticle[],
  dtSeconds: number
): TrailParticle[] {
  const dt = clamp(dtSeconds, 0.001, 0.05);
  const next: TrailParticle[] = [];

  for (const p of particles) {
    const life = p.life + dt;
    if (life >= p.maxLife) continue;
    next.push({
      ...p,
      x: p.x + p.vx * dt,
      y: p.y + p.vy * dt,
      vx: p.vx * 0.96,
      vy: p.vy * 0.96 - 10 * dt,
      life,
    });
  }

  return next.slice(-64);
}

/**
 * Creates a small luminous trail particle behind Lint when moving.
 */
export function createTrailParticle(
  position: Vector2,
  velocity: Vector2,
  palette: string[],
  seed: number
): TrailParticle {
  const safePalette = palette.length > 0 ? palette : ['#60a5fa'];
  const color = safePalette[Math.abs(Math.floor(seed * safePalette.length)) % safePalette.length];
  const jitterX = (Math.sin(seed * 43.17) * 14);
  const jitterY = (Math.cos(seed * 27.83) * 12) + 8;

  return {
    x: position.x + jitterX - velocity.x * 0.02,
    y: position.y + jitterY - velocity.y * 0.02,
    vx: -velocity.x * 0.08 + Math.sin(seed * 91.3) * 18,
    vy: -velocity.y * 0.08 + Math.cos(seed * 63.7) * 16,
    radius: 3 + (Math.abs(Math.sin(seed * 19.7)) * 4.5),
    life: 0,
    maxLife: 0.52 + Math.abs(Math.cos(seed * 31.4)) * 0.34,
    color,
    shape: seed % 0.99 > 0.62 ? 'spark' : 'dot',
  };
}

/**
 * Computes viewport-safe coordinates for an anchored popover (menu, welcome bubble, or chat window)
 * positioned directly below Lint whenever space permits, flipping above if near the bottom edge.
 */
export function computeAnchoredPlacement(
  anchor: Vector2,
  desiredWidth: number,
  desiredHeight: number,
  viewport: { width: number; height: number },
  gap = 14
): AnchoredPlacement {
  const edgePad = 14;
  const maxWidth = Math.max(220, viewport.width - edgePad * 2);
  const width = Math.min(desiredWidth, maxWidth);

  const left = clamp(
    anchor.x - width / 2,
    edgePad,
    Math.max(edgePad, viewport.width - width - edgePad)
  );

  const belowTop = anchor.y + LINT_HALF + gap;
  const spaceBelow = viewport.height - belowTop - edgePad;
  const aboveTop = anchor.y - LINT_HALF - gap - desiredHeight;

  if (spaceBelow >= desiredHeight || aboveTop < edgePad) {
    return {
      left,
      top: clamp(belowTop, edgePad, Math.max(edgePad, viewport.height - desiredHeight - edgePad)),
      width,
      placement: 'below',
    };
  }

  return {
    left,
    top: aboveTop,
    width,
    placement: 'above',
  };
}
