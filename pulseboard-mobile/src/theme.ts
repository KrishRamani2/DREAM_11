import type { TextStyle } from 'react-native';

/**
 * Monochrome editorial palette: white paper, black ink, one weight of grey for
 * secondary copy. Colour is deliberately absent — the design carries meaning
 * through weight and outline, not hue.
 */
export const C = {
  bg: '#ffffff',
  paper: '#fafafa',
  ink: '#0a0a0a',
  inkSoft: '#2e2e2e',
  body: '#454545',
  muted: '#6d6d6d',
  faint: '#9b9b9b',
  line: '#0d0d0d',
  hair: '#e9e9e9',
  hairSoft: '#f2f2f2',
  fill: '#f3f3f3',
  black: '#0a0a0a',
  white: '#ffffff',
} as const;

export const R = {
  card: 24,
  tile: 20,
  pill: 999,
  chip: 999,
} as const;

export const B = {
  card: 1.4,
  hair: 1,
} as const;

export const numeric: TextStyle = { fontVariant: ['tabular-nums'] };

/** uppercase micro-label used above every value */
export const label: TextStyle = {
  fontSize: 9.5,
  fontWeight: '800',
  letterSpacing: 1.3,
  color: C.ink,
};
