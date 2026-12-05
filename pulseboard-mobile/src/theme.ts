import type { TextStyle } from 'react-native';

export const C = {
  bg: '#F8FAFC',
  paper: '#F1F5F9',
  ink: '#0F172A',
  inkSoft: '#334155',
  body: '#334155',
  muted: '#64748B',
  faint: '#94A3B8',
  line: '#E2E8F0',
  hair: '#E2E8F0',
  hairSoft: '#F1F5F9',
  fill: '#F1F5F9',
  black: '#0F172A',
  white: '#FFFFFF',
  blue: '#2563EB',
  blueSoft: '#EFF6FF',
  calm: '#10B981',
  calmDeep: '#059669',
  calmSoft: '#ECFDF5',
  nervous: '#F59E0B',
  nervousDeep: '#B45309',
  nervousSoft: '#FFFBEB',
  hype: '#EF4444',
  hypeDeep: '#B91C1C',
  hypeSoft: '#FEF2F2',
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
