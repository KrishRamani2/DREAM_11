/**
 * The fixtures the board can replay.
 *
 * Every match is a scripted T20 chase: six legal deliveries per over, `W` for a
 * wicket. The board replays the script ball by ball, and the pressure model
 * reads whatever has been bowled so far. Teams and players are fictional, so a
 * Tavily lookup for the score correctly comes back empty.
 */

import type { BallEvent } from './pressure';
import { SCHEDULED_FIXTURES, type ScheduledFixture } from './schedule';

export interface Match {
  id: string;
  chase: string;
  defend: string;
  target: number;
  opponentScore: string;
  venue: string;
  balls: BallEvent[];
  scheduled?: ScheduledFixture;
}

interface OverScript {
  bowler: string;
  balls: string;
}

interface Fixture {
  id: string;
  chase: string;
  defend: string;
  target: number;
  opponentScore: string;
  venue: string;
  batting: string[];
  script: OverScript[];
}

const DISMISSALS = [
  'caught at deep midwicket',
  'bowled through the gate',
  'lbw, trapped in front',
  'caught behind',
  'caught at long-on',
];

const DOT = ['no run', 'beaten outside off', 'dug out at the last moment', 'straight to the fielder', 'swings and misses'];
const ONE = ['worked into the gap', 'tucked off the pads', 'pushed to long-on', 'steered past point', 'nudged into the leg side'];
const FOUR = [
  'FOUR — threads the covers',
  'FOUR — picks the gap at midwicket',
  'FOUR — creams it past mid-off',
  'FOUR — sweeps fine',
  'FOUR — cut hard past point',
];
const SIX = [
  'SIX — over long-on',
  'SIX — into the second tier over midwicket',
  'SIX — slog-swept into the crowd',
  'SIX — lofted straight down the ground',
];

function buildBalls({ batting, script, target }: Fixture): BallEvent[] {
  const events: BallEvent[] = [];
  let striker = 0;
  let nonStriker = 1;
  let nextIn = 2;
  let id = 0;
  let total = 0;
  let done = false;

  for (let oi = 0; oi < script.length && !done; oi += 1) {
    const over = script[oi];
    for (let bi = 0; bi < over.balls.length && !done; bi += 1) {
      const value = over.balls[bi];
      const wicket = value === 'W';
      const runs = wicket ? 0 : Number(value);
      const batter = batting[striker] ?? batting[batting.length - 1];
      const pick = (id + runs) % 5;
      let text: string;

      if (wicket) {
        text = `WICKET — ${batter} ${DISMISSALS[id % DISMISSALS.length]}`;
        striker = nextIn;
        nextIn = Math.min(batting.length - 1, nextIn + 1);
      } else {
        if (runs === 0) text = `${batter}: ${DOT[pick]}`;
        else if (runs === 1) text = `${batter} ${ONE[pick]}`;
        else if (runs === 2) text = `${batter} comes back for two`;
        else if (runs === 3) text = `${batter} runs three — good running`;
        else if (runs === 4) text = `${FOUR[pick]}`;
        else text = `${SIX[pick]}`;
        if (runs % 2 === 1) {
          const t = striker;
          striker = nonStriker;
          nonStriker = t;
        }
        total += runs;
      }

      events.push({
        id,
        over: oi + 1,
        ball: bi + 1,
        label: `${oi + 1}.${bi + 1}`,
        runs,
        wicket,
        batter,
        bowler: over.bowler,
        text,
      });

      id += 1;
      if (total >= target) done = true;
    }
  }

  return events;
}

/**
 * Coastal Kings chase 173 and get there off the 114th ball: the tense one.
 */
const KINGS: Fixture = {
  id: 'kings-hawks',
  chase: 'Coastal Kings',
  defend: 'Highland Hawks',
  target: 173,
  opponentScore: '172/7 (20)',
  venue: 'Harbour Ground',
  batting: ['Rhea Kapoor', 'Anaya Singh', 'Mira Joshi', 'Tara Nair', 'Zoya Khan', 'Nisha Rao', 'Priya Desai'],
  script: [
    { bowler: 'Elly Marsh', balls: '014010' },
    { bowler: 'Grace Tan', balls: '140121' },
    { bowler: 'Ruby Wilde', balls: '010400' },
    { bowler: 'Elly Marsh', balls: '401140' },
    { bowler: 'Sana Iqbal', balls: '120041' },
    { bowler: 'Grace Tan', balls: '604103' },
    { bowler: 'Freya Blake', balls: '10W102' },
    { bowler: 'Ruby Wilde', balls: '0W1020' },
    { bowler: 'Sana Iqbal', balls: '100410' },
    { bowler: 'Freya Blake', balls: '401W00' },
    { bowler: 'Grace Tan', balls: '140121' },
    { bowler: 'Ruby Wilde', balls: '010401' },
    { bowler: 'Sana Iqbal', balls: '406010' },
    { bowler: 'Elly Marsh', balls: '10W411' },
    { bowler: 'Freya Blake', balls: '610401' },
    { bowler: 'Grace Tan', balls: '160421' },
    { bowler: 'Elly Marsh', balls: '0W4013' },
    { bowler: 'Ruby Wilde', balls: '610411' },
    { bowler: 'Sana Iqbal', balls: '401040' },
    { bowler: 'Freya Blake', balls: '6044' },
  ],
};

/**
 * Harbour Sharks chase 158 and coast home with four balls to spare.
 */
const SHARKS: Fixture = {
  id: 'sharks-bears',
  chase: 'Harbour Sharks',
  defend: 'Ironwood Bears',
  target: 158,
  opponentScore: '157/8 (20)',
  venue: 'Marina Oval',
  batting: ['Ishaan Verma', 'Dev Malhotra', 'Kabir Shah', 'Arjun Patel', 'Rohan Iyer', 'Neel Bhatia', 'Vikram Sethi'],
  script: [
    { bowler: 'Ade Burns', balls: '101400' },
    { bowler: 'Theo Lang', balls: '014010' },
    { bowler: 'Sam Okoye', balls: '104010' },
    { bowler: 'Nate Wells', balls: '140102' },
    { bowler: 'Ade Burns', balls: '010410' },
    { bowler: 'Theo Lang', balls: '410106' },
    { bowler: 'Sam Okoye', balls: '10W100' },
    { bowler: 'Nate Wells', balls: '140010' },
    { bowler: 'Ade Burns', balls: '014W01' },
    { bowler: 'Theo Lang', balls: '604100' },
    { bowler: 'Sam Okoye', balls: '101204' },
    { bowler: 'Nate Wells', balls: '041010' },
    { bowler: 'Ade Burns', balls: '140106' },
    { bowler: 'Theo Lang', balls: '10W402' },
    { bowler: 'Sam Okoye', balls: '614001' },
    { bowler: 'Nate Wells', balls: '040161' },
    { bowler: 'Ade Burns', balls: '140140' },
    { bowler: 'Theo Lang', balls: '106104' },
    { bowler: 'Sam Okoye', balls: '410102' },
    { bowler: 'Nate Wells', balls: '02' },
  ],
};

/**
 * Ridgeview Ravens chase 191 and fall short: the meter ends at 100.
 */
const RAVENS: Fixture = {
  id: 'ravens-chargers',
  chase: 'Ridgeview Ravens',
  defend: 'Copperfield Chargers',
  target: 191,
  opponentScore: '190/5 (20)',
  venue: 'Kingsmere Ground',
  batting: ['Ellis Ward', 'Jonah Pike', 'Caleb Frost', 'Rory Hale', 'Simon Voss', 'Toby Reed', 'Marcus Dunne'],
  script: [
    { bowler: 'Rhys Coleman', balls: '140010' },
    { bowler: 'Ivan Petrov', balls: '101410' },
    { bowler: 'Jae Min', balls: '041001' },
    { bowler: 'Owen Blake', balls: '104100' },
    { bowler: 'Rhys Coleman', balls: '140104' },
    { bowler: 'Ivan Petrov', balls: '610102' },
    { bowler: 'Jae Min', balls: '140010' },
    { bowler: 'Owen Blake', balls: '01W401' },
    { bowler: 'Rhys Coleman', balls: '104010' },
    { bowler: 'Ivan Petrov', balls: '061400' },
    { bowler: 'Jae Min', balls: '140121' },
    { bowler: 'Owen Blake', balls: '10W104' },
    { bowler: 'Rhys Coleman', balls: '160401' },
    { bowler: 'Ivan Petrov', balls: '010W04' },
    { bowler: 'Jae Min', balls: '610140' },
    { bowler: 'Owen Blake', balls: '10W104' },
    { bowler: 'Rhys Coleman', balls: '146010' },
    { bowler: 'Ivan Petrov', balls: '10W10W' },
    { bowler: 'Jae Min', balls: '610140' },
    { bowler: 'Owen Blake', balls: '41W600' },
  ],
};

const DEMO_MATCHES: Match[] = [KINGS, SHARKS, RAVENS].map((fixture) => ({
  id: fixture.id,
  chase: fixture.chase,
  defend: fixture.defend,
  target: fixture.target,
  opponentScore: fixture.opponentScore,
  venue: fixture.venue,
  balls: buildBalls(fixture),
}));

export const MATCHES: Match[] = [
  ...DEMO_MATCHES,
  ...SCHEDULED_FIXTURES.map((fixture) => ({
    ...DEMO_MATCHES[0],
    id: fixture.id,
    chase: fixture.teams[0],
    defend: fixture.teams[1],
    venue: fixture.venue,
    scheduled: fixture,
  })),
];

export const DEFAULT_MATCH_ID = 'kings-hawks';

export function matchById(id: string | null | undefined): Match {
  return MATCHES.find((m) => m.id === id) ?? MATCHES[0];
}

export function nextScheduledMatchForTeam(team: string, today = new Date()): Match | undefined {
  const teamName = team.trim().toLowerCase().replace(/^team\s+/, '');
  const todayKey = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-');

  return MATCHES.filter(
    (match) =>
      match.scheduled &&
      match.scheduled.startDate >= todayKey &&
      match.scheduled.teams.some((name) => name.toLowerCase() === teamName),
  ).sort((a, b) =>
    (a.scheduled?.startDate ?? '').localeCompare(b.scheduled?.startDate ?? ''),
  )[0];
}

export const matchTitle = (m: Match) => `${m.chase} v ${m.defend}`;
