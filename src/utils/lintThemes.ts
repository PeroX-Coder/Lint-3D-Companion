import { LintColorId, LintTheme } from '../types/lint';

export const LINT_THEMES: LintTheme[] = [
  {
    id: 'sky',
    name: 'Cloud Blue',
    description: 'Porcelain shell with crisp sky visor accents and a cool prism trail.',
    shellLight: '#ffffff',
    shellMid: '#eef4ff',
    shellShadow: '#c7d9f8',
    shellStroke: '#9cb8eb',
    accent: '#2563eb',
    accentSoft: '#eff6ff',
    accentText: '#1d4ed8',
    eyeGlow: '#60a5fa',
    cheekColor: '#93c5fd',
    trailPalette: ['#60a5fa', '#818cf8', '#38bdf8', '#c084fc'],
    swatchHex: '#3b82f6',
    modelTint: '#ffffff',
  },
  {
    id: 'mint',
    name: 'Mint Leaf',
    description: 'Fresh sage ceramic finish with soft seafoam eyes and botanical sparkles.',
    shellLight: '#ffffff',
    shellMid: '#ecfdf5',
    shellShadow: '#b9eed7',
    shellStroke: '#83d1b3',
    accent: '#059669',
    accentSoft: '#ecfdf5',
    accentText: '#047857',
    eyeGlow: '#34d399',
    cheekColor: '#6ee7b7',
    trailPalette: ['#34d399', '#2dd4bf', '#60a5fa', '#a3e635'],
    swatchHex: '#10b981',
    modelTint: '#79f2be',
  },
  {
    id: 'coral',
    name: 'Peach Coral',
    description: 'Warm sunlit glaze with lively apricot eyes and a sunset ribbon trail.',
    shellLight: '#fffdfb',
    shellMid: '#fff1eb',
    shellShadow: '#f8ccbc',
    shellStroke: '#e6a691',
    accent: '#e11d48',
    accentSoft: '#fff1f2',
    accentText: '#be123c',
    eyeGlow: '#fb7185',
    cheekColor: '#fda4af',
    trailPalette: ['#fb7185', '#fb923c', '#facc15', '#f472b6'],
    swatchHex: '#f43f5e',
    modelTint: '#ff967d',
  },
  {
    id: 'lavender',
    name: 'Lavender Mist',
    description: 'Muted iris porcelain with calm periwinkle eyes and twilight glow.',
    shellLight: '#ffffff',
    shellMid: '#f5f3ff',
    shellShadow: '#d8cef9',
    shellStroke: '#b2a1ea',
    accent: '#7c3aed',
    accentSoft: '#f5f3ff',
    accentText: '#6d28d9',
    eyeGlow: '#a78bfa',
    cheekColor: '#c4b5fd',
    trailPalette: ['#a78bfa', '#c084fc', '#60a5fa', '#f472b6'],
    swatchHex: '#8b5cf6',
    modelTint: '#b89cff',
  },
  {
    id: 'slate',
    name: 'Graphite',
    description: 'Matte charcoal body with warm amber LEDs and a restrained gold trail.',
    shellLight: '#475569',
    shellMid: '#334155',
    shellShadow: '#1e293b',
    shellStroke: '#0f172a',
    accent: '#d97706',
    accentSoft: '#fffbeb',
    accentText: '#b45309',
    eyeGlow: '#fbbf24',
    cheekColor: '#f59e0b',
    trailPalette: ['#fbbf24', '#fb923c', '#94a3b8', '#facc15'],
    swatchHex: '#334155',
    modelTint: '#64748b',
  },
];

export const DEFAULT_LINT_COLOR: LintColorId = 'sky';

export function getLintTheme(id: string | null | undefined): LintTheme {
  return LINT_THEMES.find((theme) => theme.id === id) ?? LINT_THEMES[0];
}

export function isValidLintColorId(value: unknown): value is LintColorId {
  return typeof value === 'string' && LINT_THEMES.some((theme) => theme.id === value);
}
