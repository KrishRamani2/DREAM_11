import type { Band } from './pressure';
import { C } from '../theme';

export const BAND: Record<Band, { color: string; wash: string; label: string; note: string }> = {
  cool: {
    color: C.calm,
    wash: C.calmSoft,
    label: 'Cool',
    note: 'the chase is under control',
  },
  steady: {
    color: C.calmDeep,
    wash: C.calmSoft,
    label: 'Steady',
    note: 'work to do, no crisis yet',
  },
  tight: {
    color: C.nervous,
    wash: C.nervousSoft,
    label: 'Tight',
    note: 'one over swings this',
  },
  hot: {
    color: C.nervousDeep,
    wash: C.nervousSoft,
    label: 'Hot',
    note: 'the rate is winning',
  },
  critical: {
    color: C.hype,
    wash: C.hypeSoft,
    label: 'Critical',
    note: 'hanging on by a ball',
  },
};
