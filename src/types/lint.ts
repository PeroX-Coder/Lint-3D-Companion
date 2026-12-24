export type LintMode = 'follow' | 'pinned' | 'sleep';

export type LintColorId = 'sky' | 'mint' | 'coral' | 'lavender' | 'slate';

export interface LintTheme {
  id: LintColorId;
  name: string;
  description: string;
  shellLight: string;
  shellMid: string;
  shellShadow: string;
  shellStroke: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  eyeGlow: string;
  cheekColor: string;
  trailPalette: string[];
  swatchHex: string;
  modelTint: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isStreaming?: boolean;
  isError?: boolean;
}

export interface Vector2 {
  x: number;
  y: number;
}

export interface LintMotionState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tilt: number;
}

export interface TrailParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'dot' | 'spark';
}

export interface AnchoredPlacement {
  left: number;
  top: number;
  width: number;
  placement: 'below' | 'above';
}
