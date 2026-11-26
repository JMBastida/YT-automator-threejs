import type { AccentColor } from '../types/storyboard';

export const THEME = {
  // Editorial Dark Studio Canvas
  bg: '#0F1117',
  bgStudio: '#161B26',
  bgElevated: '#1C2230',
  bgCard: '#1A202E',
  bgSubtle: '#1E2638',
  gridLine: 'rgba(148, 163, 184, 0.08)',
  ink: '#F8FAFC',
  inkMuted: '#94A3B8',
  inkSubtle: '#64748B',
  border: 'rgba(248, 250, 252, 0.22)',
  borderSoft: 'rgba(148, 163, 184, 0.16)',
  shadow: 'rgba(0, 0, 0, 0.45)',
  fonts: {
    sans: '"Inter", -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif',
    mono: '"JetBrains Mono", "SF Mono", Menlo, Monaco, Consolas, monospace',
  },
  accents: {
    blue: {
      main: '#38BDF8', // Electric Cyan
      soft: 'rgba(56, 189, 248, 0.13)',
      border: 'rgba(56, 189, 248, 0.45)',
      text: '#7DD3FC',
    },
    amber: {
      main: '#FBBF24', // Warm Gold
      soft: 'rgba(251, 191, 36, 0.13)',
      border: 'rgba(251, 191, 36, 0.45)',
      text: '#FDE68A',
    },
    emerald: {
      main: '#76B900', // Nvidia Emerald
      soft: 'rgba(118, 185, 0, 0.15)',
      border: 'rgba(118, 185, 0, 0.50)',
      text: '#A3E635',
    },
    rose: {
      main: '#F43F5E', // Warning Coral
      soft: 'rgba(244, 63, 94, 0.14)',
      border: 'rgba(244, 63, 94, 0.48)',
      text: '#FDA4AF',
    },
    slate: {
      main: '#94A3B8',
      soft: 'rgba(148, 163, 184, 0.12)',
      border: 'rgba(148, 163, 184, 0.35)',
      text: '#CBD5E1',
    },
  } satisfies Record<
    AccentColor,
    { main: string; soft: string; border: string; text: string }
  >,
} as const;
