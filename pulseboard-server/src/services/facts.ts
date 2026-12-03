import type { MatchState } from '../types';

const overs = (balls: number) => `${Math.floor(balls / 6)}.${balls % 6}`;

/**
 * The only numbers the model is allowed to quote. Built from the state the app
 * sent, so the prompt cannot drift from the board on screen.
 */
export function factSheet(match: MatchState): string {
  const completed = match.overs;
  const lastThree = completed.slice(-3).map((o) => o.runs);

  return [
    `MATCH: ${match.teams.chase} are chasing ${match.target} against ${match.teams.defend}, who made ${match.opponentScore}.`,
    `BOARD (source of truth): ${match.runs}/${match.wickets} after ${overs(match.balls)} overs — ${match.runsNeeded} needed off ${match.ballsLeft} balls, ${match.wicketsLeft} wickets in hand.`,
    `RATES: required ${match.rrr.toFixed(2)} an over, last three overs ${match.recentRR.toFixed(2)}, innings ${match.inningsRR.toFixed(2)}, projection ${match.projected}, phase ${match.phase}.`,
    `PRESSURE: ${match.pressure}/100 — ${match.band}. Verdict: ${match.verdict}.`,
    `PARTS of the meter: ask ${match.breakdown.ask.toFixed(1)}/22, resources ${match.breakdown.resources.toFixed(1)}/14, clock ${match.breakdown.clock.toFixed(1)}/14, momentum ${match.breakdown.momentum.toFixed(1)}/8, endgame ${match.breakdown.endgame.toFixed(1)}/42.`,
    completed.length
      ? `OVERS BOWLED: ${completed
          .map((o) => `ov ${o.over}: ${o.runs}${o.wickets ? ` + ${o.wickets}w` : ''}`)
          .join(', ')}.`
      : 'OVERS BOWLED: none completed yet.',
    lastThree.length ? `LAST THREE COMPLETED OVERS: ${lastThree.join(', ')} runs.` : '',
    match.lastBall ? `LAST BALL: ${match.lastBall}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export function shortState(match: MatchState): string {
  return `${match.runs}/${match.wickets} after ${overs(match.balls)}, ${match.runsNeeded} needed off ${match.ballsLeft} — pressure ${match.pressure}/100 (${match.band.toLowerCase()}).`;
}
