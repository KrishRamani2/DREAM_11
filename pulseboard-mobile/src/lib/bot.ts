/**
 * PulseBot — the local reader.
 *
 * This is the floor under the assistant, not the assistant itself: when Groq,
 * Tavily or the network are unavailable (or a guardrail rejects a model answer)
 * the bot still answers, composed entirely from the same Read and Snapshot the
 * board is drawing. It therefore can never contradict the meter.
 */

import { BAND } from './bands';
import type { Match } from './demoMatch';
import type { Insight } from './insights';
import type { Read, Snapshot, Tone } from './pressure';

export interface BotContext {
  read: Read;
  snapshot: Snapshot;
  insight: Insight;
  tone: Tone;
  match: Match;
}

type PartKey = keyof Read['breakdown'];

const PART_NAME: Record<PartKey, string> = {
  ask: 'the ask',
  resources: 'wickets in hand',
  clock: 'the clock',
  momentum: 'form',
  endgame: 'the endgame',
};

const PART_MAX: Record<PartKey, number> = {
  ask: 22,
  resources: 14,
  clock: 14,
  momentum: 8,
  endgame: 42,
};

const PART_ORDER: PartKey[] = ['ask', 'resources', 'clock', 'momentum', 'endgame'];

const TONE_NAME: Record<Tone, string> = {
  calm: 'The Analyst',
  nervous: 'The Fan',
  hype: 'The Commentator',
};

const overs = (balls: number) => `${Math.floor(balls / 6)}.${balls % 6}`;

export const SUGGESTIONS = [
  'Latest score?',
  'Show the pressure graph',
  'Match stats',
  'Why is pressure this high?',
  'What do they need?',
  'Who is on top?',
];

const biggestPart = (read: Read) =>
  PART_ORDER.reduce((a, b) =>
    read.breakdown[b] / PART_MAX[b] > read.breakdown[a] / PART_MAX[a] ? b : a,
  );

const askLine = (read: Read) =>
  `${read.runsNeeded} needed off ${read.ballsLeft} balls, so ${read.rrr.toFixed(1)} an over.`;

const formLine = (read: Read) =>
  read.recentRR > 0
    ? `They are going at ${read.recentRR.toFixed(1)} an over across the last three.`
    : 'Not enough overs bowled yet to call the form.';

export function botIntro(ctx: BotContext): string {
  const { read, snapshot } = ctx;
  return [
    `I read ${ctx.match.chase} chasing ${snapshot.target} against ${ctx.match.defend}.`,
    `Right now: ${read.pressure}/100, ${BAND[read.band].label.toLowerCase()}.`,
    'Ask me for the score, the pressure, the ask, the wickets, the projection or the stats — I can draw the chart or search the web for the latest score.',
  ].join('\n');
}

export function botReply(input: string, ctx: BotContext): string {
  const { read, snapshot } = ctx;
  const q = input.toLowerCase();
  const has = (...words: string[]) => words.some((w) => q.includes(w));

  if (has('hello', 'hi ', 'hey', 'help', 'what can you')) {
    return [
      'I only know this chase — but I know it properly.',
      'Try: "why is pressure this high", "what do they need", "are they on track", "match stats", "show the pressure graph".',
    ].join('\n');
  }

  if (has('why', 'breakdown', 'explain', 'reason')) {
    const lines = PART_ORDER.map((k) => {
      const pts = read.breakdown[k];
      return `· ${PART_NAME[k]} — ${pts.toFixed(1)} of ${PART_MAX[k]}`;
    });
    return [
      `${read.pressure} splits into five parts, weighted to 100:`,
      ...lines,
      `The heaviest right now is ${PART_NAME[biggestPart(read)]}.`,
    ].join('\n');
  }

  if (has('need', 'require', 'rate', 'ask', 'how many')) {
    return [
      askLine(read),
      formLine(read),
      read.rrr > read.recentRR
        ? `That is ${(read.rrr - read.recentRR).toFixed(1)} an over more than they are managing.`
        : 'They are ahead of the ask, so the room is there.',
    ].join('\n');
  }

  if (has('wicket', 'batting', 'in hand', 'tail')) {
    return [
      `${read.wicketsLeft} wickets in the shed at ${overs(snapshot.balls)} overs.`,
      `Wickets are carrying ${read.breakdown.resources.toFixed(1)} of the ${read.pressure} points.`,
      read.wicketsLeft <= 4
        ? 'That is the tail — one more and the ask gets ugly fast.'
        : 'Still enough batting to keep the chase honest.',
    ].join('\n');
  }

  if (has('track', 'project', 'finish', 'end up', 'predict')) {
    const diff = snapshot.target - read.projected;
    return [
      `At the last-three rate they finish on ${read.projected}. The target is ${snapshot.target}.`,
      diff > 0
        ? `That is ${diff} short — the rate has to climb.`
        : `That is ${Math.abs(diff)} past it, with room to spare.`,
    ].join('\n');
  }

  if (has('best', 'win', 'on top', 'control', 'verdict', 'chance', 'who')) {
    return [
      `${read.verdict} — pressure ${read.pressure}/100 (${BAND[read.band].label.toLowerCase()}).`,
      askLine(read),
      read.wicketsLeft >= 6 && read.rrr <= 9.5
        ? "Batting side's game to lose from here."
        : 'The bowling side is dictating the terms.',
    ].join('\n');
  }

  if (has('form', 'last', 'recent', 'momentum', 'over')) {
    const last = snapshot.overs[snapshot.overs.length - 1];
    const lines = [formLine(read)];
    if (last) {
      lines.push(
        `Last completed over (${last.over}): ${last.runs} run${last.runs === 1 ? '' : 's'}${
          last.wickets ? `, ${last.wickets} wicket${last.wickets === 1 ? '' : 's'}` : ''
        }.`,
      );
    }
    lines.push(
      `Form is worth ${read.breakdown.momentum.toFixed(1)} of 8 on the meter — it moves the needle least.`,
    );
    return lines.join('\n');
  }

  if (has('target', 'opponent', 'defend', 'board')) {
    return [
      `${ctx.match.defend} put up ${ctx.match.opponentScore}.`,
      `${ctx.match.chase} need ${snapshot.target}, and they are ${snapshot.runs}/${snapshot.wickets} at ${overs(snapshot.balls)}.`,
    ].join('\n');
  }

  if (has('tone', 'hype', 'calm', 'nervous', 'mood')) {
    return [
      `You have me in ${TONE_NAME[ctx.tone]} mode, so the read under the meter is ${ctx.tone}.`,
      'The tone changes the voice, never the number. Switch tabs at the top to change it.',
    ].join('\n');
  }

  if (has('pressure', 'score', 'meter', 'number', 'how bad', 'stat', 'graph', 'chart')) {
    return [
      `${read.pressure}/100 — ${BAND[read.band].label.toLowerCase()}. ${read.verdict}.`,
      askLine(read),
      `The heaviest part is ${PART_NAME[biggestPart(read)]}, and the score is ${snapshot.runs}/${snapshot.wickets} at ${overs(snapshot.balls)}.`,
    ].join('\n');
  }

  return [
    `${snapshot.runs}/${snapshot.wickets} at ${overs(snapshot.balls)}, chasing ${snapshot.target} — pressure ${read.pressure}/100.`,
    askLine(read),
    'I can go deeper on: pressure, the ask, wickets, the projection, form, the stats, or why the number is what it is.',
  ].join('\n');
}
