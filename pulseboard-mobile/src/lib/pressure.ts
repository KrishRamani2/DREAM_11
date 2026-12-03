/**
 * PulseBoard pressure model.
 *
 * One idea: pressure is not "how hard is the chase", it is "how little room is
 * left to get it wrong". Five transparent parts, weighted to 100, each visible
 * in the UI so a fan can see why the needle moved.
 *
 *   ask       22  required rate above a par 7.0 an over
 *   resources 14  wickets lost
 *   clock     14  how far through the innings we are
 *   momentum   8  required rate minus what they are actually scoring
 *   endgame   42  the final overs of a chase that is still reachable
 */

export type Tone = 'calm' | 'nervous' | 'hype';
export type Phase = 'powerplay' | 'middle' | 'death';
export type Band = 'cool' | 'steady' | 'tight' | 'hot' | 'critical';

export interface BallEvent {
  id: number;
  over: number;
  ball: number;
  label: string;
  runs: number;
  wicket: boolean;
  batter: string;
  bowler: string;
  text: string;
}

export interface OverSummary {
  over: number;
  runs: number;
  wickets: number;
  /** required rate at the start of that over */
  rrr: number;
}

export interface HistoryPoint {
  balls: number;
  pressure: number;
}

export interface Snapshot {
  target: number;
  runs: number;
  wickets: number;
  balls: number;
  overRuns: number[];
  overs: OverSummary[];
  log: BallEvent[];
  history: HistoryPoint[];
}

export interface Breakdown {
  ask: number;
  resources: number;
  clock: number;
  momentum: number;
  endgame: number;
}

export interface Read {
  pressure: number;
  band: Band;
  phase: Phase;
  verdict: string;
  runsNeeded: number;
  ballsLeft: number;
  rrr: number;
  recentRR: number;
  inningsRR: number;
  projected: number;
  wicketsLeft: number;
  breakdown: Breakdown;
  over: number;
  ballInOver: number;
}

export const TOTAL_BALLS = 120;
export const PAR_RATE = 7.0;

export const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const round1 = (n: number) => Math.round(n * 10) / 10;

export function phaseFor(balls: number): Phase {
  if (balls < 36) return 'powerplay';
  if (balls < 90) return 'middle';
  return 'death';
}

export function bandFor(p: number): Band {
  if (p >= 85) return 'critical';
  if (p >= 65) return 'hot';
  if (p >= 45) return 'tight';
  if (p >= 25) return 'steady';
  return 'cool';
}

interface Input {
  target: number;
  runs: number;
  wickets: number;
  balls: number;
  overRuns: number[];
}

export function readPressure(input: Input): Read {
  const { target, runs, wickets, balls } = input;
  const ballsLeft = Math.max(0, TOTAL_BALLS - balls);
  const runsNeeded = Math.max(0, target - runs);
  const wicketsLeft = Math.max(0, 10 - wickets);
  const inningsRR = balls > 0 ? runs / (balls / 6) : 0;

  const rrr = ballsLeft > 0 ? runsNeeded / (ballsLeft / 6) : runsNeeded > 0 ? 99 : 0;

  const last3 = input.overRuns.slice(-3);
  const recentRR = last3.length
    ? last3.reduce((a, b) => a + b, 0) / last3.length
    : balls >= 6
      ? inningsRR
      : 0;

  // 22 — the ask, measured against a par 7.0 an over
  const ask = clamp01((rrr - PAR_RATE) / 5) * 22;

  // 14 — wickets in the shed; at 7 down the tail is batting
  const resources = clamp01(wickets / 7) * 14;

  // 14 — how irreversible the situation has become
  const clock = Math.pow(clamp01(1 - ballsLeft / TOTAL_BALLS), 1.1) * 14;

  // 8 — falling behind the rate right now
  const momentum = input.overRuns.length ? clamp01((rrr - recentRR) / 4) * 8 : 0;

  // 42 — the last five overs of a chase that is still reachable. This is the
  // part fans actually feel: 4 off 3 is not an easy ask, it is a coin flip.
  const endgameWindow = clamp01((42 - ballsLeft) / 36);
  const reachable = clamp01((22 - rrr) / 8);
  const endgame = endgameWindow * 42 * reachable;

  let pressure = Math.round(ask + resources + clock + momentum + endgame);
  if (runsNeeded === 0) pressure = 0;
  else if (ballsLeft === 0) pressure = 100;
  pressure = Math.max(0, Math.min(100, pressure));

  const recentForProjection = recentRR || inningsRR || 8.2;
  const projected = Math.round(runs + recentForProjection * (ballsLeft / 6));

  const verdict =
    runsNeeded === 0
      ? 'Chase complete'
      : ballsLeft === 0 || wicketsLeft === 0
        ? 'Chase lost'
        : rrr > 22 && ballsLeft < 30
          ? 'Out of reach'
          : pressure >= 80
            ? 'Hanging on'
            : pressure >= 55
              ? 'Under the pump'
              : rrr <= 9.5 && wicketsLeft >= 6
                ? 'In control'
                : 'Still in it';

  return {
    pressure,
    band: bandFor(pressure),
    phase: phaseFor(balls),
    verdict,
    runsNeeded,
    ballsLeft,
    rrr: round1(rrr),
    recentRR: round1(recentRR),
    inningsRR: round1(inningsRR),
    projected,
    wicketsLeft,
    breakdown: {
      ask: round1(ask),
      resources: round1(resources),
      clock: round1(clock),
      momentum: round1(momentum),
      endgame: round1(endgame),
    },
    over: Math.floor(balls / 6),
    ballInOver: balls % 6,
  };
}

export const emptySnapshot = (target: number): Snapshot => ({
  target,
  runs: 0,
  wickets: 0,
  balls: 0,
  overRuns: [],
  overs: [],
  log: [],
  history: [{ balls: 0, pressure: readPressure({ target, runs: 0, wickets: 0, balls: 0, overRuns: [] }).pressure }],
});

export function buildSnapshot(target: number, log: BallEvent[]): Snapshot {
  if (!log.length) return emptySnapshot(target);

  // pass 1: per-over aggregates and the state each over started from
  const agg = new Map<
    number,
    {
      runs: number;
      wickets: number;
      balls: number;
      startRuns: number;
      startWickets: number;
      startBalls: number;
    }
  >();
  let r = 0;
  let w = 0;
  for (const b of log) {
    if (!agg.has(b.over)) {
      agg.set(b.over, {
        runs: 0,
        wickets: 0,
        balls: 0,
        startRuns: r,
        startWickets: w,
        startBalls: (b.over - 1) * 6,
      });
    }
    const a = agg.get(b.over)!;
    a.balls += 1;
    if (b.wicket) {
      a.wickets += 1;
      w += 1;
    } else {
      a.runs += b.runs;
      r += b.runs;
    }
  }

  // only completed overs, so the run-rate chart never plots a partial over
  const overs: OverSummary[] = [...agg.entries()]
    .filter(([, a]) => a.balls === 6)
    .sort((x, y) => x[0] - y[0])
    .map(([over, a]) => {
      const left = TOTAL_BALLS - a.startBalls;
      const need = Math.max(0, target - a.startRuns);
      return {
        over,
        runs: a.runs,
        wickets: a.wickets,
        rrr: left > 0 ? Math.round((need / (left / 6)) * 100) / 100 : 0,
      };
    });

  const overRuns = overs.map((o) => o.runs);

  // pass 2: pressure after every single ball
  const history: HistoryPoint[] = [
    { balls: 0, pressure: readPressure({ target, runs: 0, wickets: 0, balls: 0, overRuns: [] }).pressure },
  ];
  let rr = 0;
  let ww = 0;
  for (let k = 0; k < log.length; k += 1) {
    const b = log[k];
    if (b.wicket) ww += 1;
    else rr += b.runs;
    // `overs` only ever holds completed overs, so `<=` is safe for a ball
    // mid-over and correctly includes the over that just finished.
    const completed = overs.filter((o) => o.over <= b.over).map((o) => o.runs).slice(-3);
    history.push({
      balls: k + 1,
      pressure: readPressure({ target, runs: rr, wickets: ww, balls: k + 1, overRuns: completed }).pressure,
    });
  }

  return {
    target,
    runs: r,
    wickets: w,
    balls: log.length,
    overRuns,
    overs,
    log,
    history,
  };
}

export interface ManualState {
  target: number;
  runs: number;
  wickets: number;
  overs: string;
  recentRR: number;
}

export function ballsFromOvers(overs: string): number {
  const n = Number(overs);
  if (!Number.isFinite(n) || n <= 0) return 0;
  const whole = Math.floor(n);
  const frac = Math.round((n - whole) * 10);
  return Math.min(TOTAL_BALLS, whole * 6 + Math.min(5, Math.max(0, frac)));
}

export function snapshotFromManual(m: ManualState): Snapshot {
  const balls = ballsFromOvers(m.overs);
  const completed = Math.floor(balls / 6);
  const overRuns = completed > 0 ? Array(Math.min(3, completed)).fill(Math.max(0, m.recentRR)) : [];
  const base = {
    target: m.target,
    runs: Math.max(0, m.runs),
    wickets: Math.min(10, Math.max(0, m.wickets)),
    balls,
    overRuns,
  };
  const pressure = readPressure(base).pressure;
  return {
    target: m.target,
    runs: base.runs,
    wickets: base.wickets,
    balls,
    overRuns,
    overs: [],
    log: [],
    history: [{ balls: 0, pressure }, { balls, pressure }],
  };
}
