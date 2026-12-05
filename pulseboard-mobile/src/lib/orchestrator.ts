/**
 * PulseBot client.
 *
 * The assistant itself lives in `../pulseboard-server` (guardrails, Groq tool
 * loop, Tavily search). This file:
 *
 *   1. posts the question plus the live match state to POST /api/chat
 *   2. turns the card *kinds* it gets back into cards drawn from the snapshot
 *      this app is displaying, so chat and board can never disagree
 *   3. falls back to the on-device reader (`bot.ts`) when the server is down,
 *      has no key, or its answer tripped an output rail
 */

import { BAND } from './bands';
import { botIntro, botReply, type BotContext } from './bot';
import { nextScheduledMatchForTeam } from './demoMatch';
import type {
  AssistantStatus,
  BotTurn,
  CardKind,
  ChatCard,
  ChatSource,
  ChatTurn,
} from './chatTypes';
import { API_URL } from './config';
import type { BallEvent, HistoryPoint } from './pressure';

const CHAT_TIMEOUT_MS = 35_000;
const HEALTH_TIMEOUT_MS = 4_000;

const overs = (balls: number) => `${Math.floor(balls / 6)}.${balls % 6}`;

/* ------------------------------------------------------------------ */
/* match state: what the server needs to know about this chase         */
/* ------------------------------------------------------------------ */

function lastBallLine(log: BallEvent[]): string | undefined {
  const last = log[log.length - 1];
  return last ? `${last.label} — ${last.text}` : undefined;
}

export function toMatchState(ctx: BotContext) {
  const { read, snapshot, match } = ctx;
  const favoriteSchedule = nextScheduledMatchForTeam(ctx.favoriteTeam)?.scheduled;
  return {
    teams: { chase: match.chase, defend: match.defend },
    favoriteTeam: ctx.favoriteTeam,
    schedule: match.scheduled
      ? {
          title: match.scheduled.title,
          series: match.scheduled.series,
          format: match.scheduled.format,
          startDate: match.scheduled.startDate,
          endDate: match.scheduled.endDate,
          venue: match.scheduled.venue,
          source: match.scheduled.source,
        }
      : undefined,
    favoriteSchedule: favoriteSchedule
      ? {
          title: favoriteSchedule.title,
          series: favoriteSchedule.series,
          format: favoriteSchedule.format,
          startDate: favoriteSchedule.startDate,
          endDate: favoriteSchedule.endDate,
          venue: favoriteSchedule.venue,
          source: favoriteSchedule.source,
        }
      : undefined,
    target: snapshot.target,
    runs: snapshot.runs,
    wickets: snapshot.wickets,
    balls: snapshot.balls,
    opponentScore: match.opponentScore,
    pressure: read.pressure,
    band: BAND[read.band].label,
    verdict: read.verdict,
    phase: read.phase,
    runsNeeded: read.runsNeeded,
    ballsLeft: read.ballsLeft,
    rrr: read.rrr,
    recentRR: read.recentRR,
    inningsRR: read.inningsRR,
    projected: read.projected,
    wicketsLeft: read.wicketsLeft,
    breakdown: read.breakdown,
    overs: snapshot.overs.map(({ over, runs, wickets }) => ({ over, runs, wickets })),
    lastBall: lastBallLine(snapshot.log),
    tone: ctx.tone,
  };
}

/* ------------------------------------------------------------------ */
/* cards, drawn from the snapshot                                      */
/* ------------------------------------------------------------------ */

const PEAK = (history: HistoryPoint[]) =>
  history.reduce((m, h) => Math.max(m, h.pressure), 0);

function cardFor(kind: CardKind, ctx: BotContext): ChatCard | null {
  switch (kind) {
    case 'pressure':
      return {
        kind: 'pressure',
        history: ctx.snapshot.history,
        pressure: ctx.read.pressure,
        peak: PEAK(ctx.snapshot.history),
      };
    case 'overs':
      return ctx.snapshot.overs.length
        ? { kind: 'overs', overs: ctx.snapshot.overs.slice(-10) }
        : null;
    case 'stats':
      return {
        kind: 'stats',
        rows: [
          {
            label: 'Score',
            value: `${ctx.snapshot.runs}/${ctx.snapshot.wickets}`,
            note: `${overs(ctx.snapshot.balls)} ov`,
          },
          { label: 'Need', value: `${ctx.read.runsNeeded}`, note: `off ${ctx.read.ballsLeft}` },
          { label: 'Req. rate', value: ctx.read.rrr.toFixed(2), note: 'per over' },
          { label: 'Last 3', value: ctx.read.recentRR.toFixed(2), note: 'per over' },
          { label: 'Wickets', value: `${ctx.read.wicketsLeft}`, note: 'in hand' },
          {
            label: 'Projection',
            value: `${ctx.read.projected}`,
            note:
              ctx.read.projected >= ctx.snapshot.target
                ? 'past target'
                : `${ctx.snapshot.target - ctx.read.projected} short`,
          },
        ],
      };
    case 'breakdown': {
      const b = ctx.read.breakdown;
      return {
        kind: 'breakdown',
        parts: [
          { label: 'The ask', points: b.ask, max: 22 },
          { label: 'Wickets in hand', points: b.resources, max: 14 },
          { label: 'The clock', points: b.clock, max: 14 },
          { label: 'Form', points: b.momentum, max: 8 },
          { label: 'The endgame', points: b.endgame, max: 42 },
        ],
      };
    }
    default:
      return null;
  }
}

function cardsFrom(kinds: CardKind[], ctx: BotContext): ChatCard[] {
  const cards: ChatCard[] = [];
  for (const kind of kinds) {
    const card = cardFor(kind, ctx);
    if (card && !cards.some((c) => c.kind === card.kind)) cards.push(card);
  }
  return cards;
}

/* ------------------------------------------------------------------ */
/* offline reader                                                      */
/* ------------------------------------------------------------------ */

type Intent = 'chart' | 'stats' | 'why' | 'pressure' | 'form' | 'other';

function intentOf(text: string): Intent {
  const q = text.toLowerCase();
  if (/(graph|chart|plot|trend|draw|visual)/.test(q)) return 'chart';
  if (/(stat|stats|numbers|summary|table|figure)/.test(q)) return 'stats';
  if (/(why|explain|reason|breakdown|part)/.test(q)) return 'why';
  if (/(pressure|meter|gauge|how bad)/.test(q)) return 'pressure';
  if (/(form|momentum|last\s+(three|3)|recent|over-by-over)/.test(q)) return 'form';
  return 'other';
}

export function localTurn(text: string, ctx: BotContext, note?: string, error?: string): BotTurn {
  const intent = intentOf(text);
  const turn: BotTurn = { text: botReply(text, ctx), cards: [], sources: [], engine: 'local', note, error };

  switch (intent) {
    case 'chart':
      turn.cards = cardsFrom(['pressure', 'overs'], ctx);
      break;
    case 'stats':
      turn.cards = cardsFrom(['stats'], ctx);
      break;
    case 'why':
      turn.cards = cardsFrom(['breakdown'], ctx);
      break;
    case 'pressure':
      turn.cards = cardsFrom(['pressure'], ctx);
      break;
    case 'form':
      turn.cards = cardsFrom(['overs'], ctx);
      break;
    default:
      break;
  }

  return turn;
}

export function introTurn(ctx: BotContext): BotTurn {
  return { text: botIntro(ctx), cards: [], sources: [], engine: 'local' };
}

/* ------------------------------------------------------------------ */
/* backend                                                             */
/* ------------------------------------------------------------------ */

function timedFetch(url: string, init: RequestInit, ms: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return fetch(url, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
}

export async function assistantStatus(): Promise<AssistantStatus> {
  try {
    const res = await timedFetch(`${API_URL}/api/health`, { method: 'GET' }, HEALTH_TIMEOUT_MS);
    if (!res.ok) return { kind: 'down' };
    const data = (await res.json()) as { ai?: unknown; live?: unknown; model?: unknown };
    return {
      kind: 'ok',
      ai: data.ai === true,
      live: data.live === true,
      model: typeof data.model === 'string' ? data.model : '',
    };
  } catch {
    return { kind: 'down' };
  }
}

interface ChatApiResponse {
  reply?: unknown;
  cards?: unknown;
  sources?: unknown;
  note?: unknown;
}

interface ApiError {
  error?: string;
  message?: string;
}

export interface AskOptions {
  text: string;
  history: ChatTurn[];
  ctx: BotContext;
}

export async function askPulseBot({ text, history, ctx }: AskOptions): Promise<BotTurn> {
  let res: Response;

  try {
    res = await timedFetch(
      `${API_URL}/api/chat`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: history.slice(-8),
          match: toMatchState(ctx),
        }),
      },
      CHAT_TIMEOUT_MS,
    );
  } catch {
    return localTurn(text, ctx, undefined, 'backend unreachable — set EXPO_PUBLIC_API_URL or start pulseboard-server');
  }

  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const body = (await res.json()) as ApiError;
      if (body?.message) message = body.message;
    } catch {
      /* keep the status line */
    }
    return localTurn(text, ctx, undefined, message);
  }

  let data: ChatApiResponse;
  try {
    data = (await res.json()) as ChatApiResponse;
  } catch {
    return localTurn(text, ctx, undefined, 'backend returned an unreadable answer');
  }

  const kinds = Array.isArray(data.cards)
    ? (data.cards.filter(
        (kind): kind is CardKind =>
          kind === 'pressure' || kind === 'overs' || kind === 'stats' || kind === 'breakdown',
      ) as CardKind[])
    : [];

  const sources: ChatSource[] = Array.isArray(data.sources)
    ? (data.sources as unknown[])
        .map((item) => item as { title?: unknown; url?: unknown })
        .filter((item) => typeof item?.url === 'string' && item.url.startsWith('http'))
        .map((item) => ({
          title: typeof item.title === 'string' ? item.title : 'Source',
          url: item.url as string,
        }))
        .slice(0, 4)
    : [];

  return {
    text: typeof data.reply === 'string' ? data.reply : '',
    cards: cardsFrom(kinds, ctx),
    sources,
    engine: 'groq',
    note: typeof data.note === 'string' ? data.note : undefined,
  };
}
