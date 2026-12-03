import type { Band } from './pressure';

export const BAND: Record<Band, { color: string; wash: string; label: string; note: string }> = {
  cool: {
    color: '#34d399',
    wash: 'rgba(52,211,153,0.14)',
    label: 'Cool',
    note: 'the chase is under control',
  },
  steady: {
    color: '#a3e635',
    wash: 'rgba(163,230,53,0.14)',
    label: 'Steady',
    note: 'work to do, no crisis yet',
  },
  tight: {
    color: '#fbbf24',
    wash: 'rgba(251,191,36,0.15)',
    label: 'Tight',
    note: 'one over swings this',
  },
  hot: {
    color: '#fb923c',
    wash: 'rgba(251,146,60,0.16)',
    label: 'Hot',
    note: 'the rate is winning',
  },
  critical: {
    color: '#f43f5e',
    wash: 'rgba(244,63,94,0.17)',
    label: 'Critical',
    note: 'hanging on by a ball',
  },
};
