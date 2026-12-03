import type { Band, Read, Tone } from './pressure';

export interface Insight {
  headline: string;
  body: string;
  /** one line of phase-specific advice, kept short for a phone */
  tip: string;
}

const HEADLINE: Record<Band, Record<Tone, string>> = {
  cool: {
    calm: 'Comfortable — for now.',
    nervous: 'So far, so good. That is usually the trap.',
    hype: 'CRUISING. DO NOT BLINK.',
  },
  steady: {
    calm: 'The rate is starting to matter.',
    nervous: 'Nothing broken yet, but the air has changed.',
    hype: 'TICK, TICK. THE RATE IS AWAKE.',
  },
  tight: {
    calm: 'One good over swings this.',
    nervous: 'They need a boundary. Sooner than they think.',
    hype: 'THIS IS THE BIT WHERE SOMEONE BECOMES A HERO.',
  },
  hot: {
    calm: 'The asking rate is winning.',
    nervous: 'Still alive. Barely.',
    hype: "IT'S SLIPPING. SOMEONE DO SOMETHING.",
  },
  critical: {
    calm: 'This is close to gone.',
    nervous: 'One ball. That is all it takes now.',
    hype: 'LAST CHANCE SALOON.',
  },
};

const PHASE_TIP: Record<Read['phase'], string> = {
  powerplay: 'Powerplay: the field is up, so the rate is still cheap.',
  middle: 'Middle overs: the field is out — singles will not save this.',
  death: 'Death overs: every dot now costs a boundary.',
};

export function insightFor(read: Read, tone: Tone, chase: string): Insight {
  if (read.runsNeeded <= 0) {
    return {
      headline: `${chase} got there.`,
      body: 'The chase is done. Nothing left to model.',
      tip: 'Pressure is a live thing — it dies the moment the target is passed.',
    };
  }
  if (read.ballsLeft <= 0 || read.wicketsLeft === 0) {
    return {
      headline: 'That is the chase.',
      body: `${read.runsNeeded} short with nothing left to bat with.`,
      tip: 'The meter will sit at zero now. The next match starts fresh.',
    };
  }

  const headline = HEADLINE[read.band][tone];

  const gap = read.rrr - read.recentRR;
  const numbers = `${read.runsNeeded} needed off ${read.ballsLeft} balls — ${read.rrr.toFixed(1)} an over`;

  let rateLine: string;
  if (!read.recentRR) {
    rateLine = 'No completed overs yet, so the meter is reading the base rate.';
  } else if (gap > 1.5) {
    rateLine =
      tone === 'hype'
        ? `They are scoring ${read.recentRR.toFixed(1)}. They need ${read.rrr.toFixed(1)}. That gap is the whole match.`
        : `They have been going at ${read.recentRR.toFixed(1)}; the ask is ${read.rrr.toFixed(1)}. That gap is the problem.`;
  } else if (gap > 0.3) {
    rateLine = `The last three overs went for ${read.recentRR.toFixed(1)} — just under what is needed. No margin, but no panic either.`;
  } else {
    rateLine =
      tone === 'calm'
        ? `They are matching the rate (${read.recentRR.toFixed(1)} against ${read.rrr.toFixed(1)}). The pressure is in the wickets, not the maths.`
        : `They are keeping up with the rate. It is the clock that is doing the damage.`;
  }

  return {
    headline,
    body: `${numbers}. ${rateLine}`,
    tip: PHASE_TIP[read.phase],
  };
}
