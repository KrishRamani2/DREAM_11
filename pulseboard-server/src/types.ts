import { z } from 'zod';

/** Card kinds the app knows how to draw from its own live snapshot. */
export const CARD_KINDS = ['pressure', 'overs', 'stats', 'breakdown'] as const;
export type CardKind = (typeof CARD_KINDS)[number];

const breakdown = z.object({
  ask: z.number().min(0).max(22),
  resources: z.number().min(0).max(14),
  clock: z.number().min(0).max(14),
  momentum: z.number().min(0).max(8),
  endgame: z.number().min(0).max(42),
});

const fixtureSchema = z.object({
  title: z.string().min(1).max(120),
  series: z.string().min(1).max(120),
  format: z.string().min(1).max(40),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  venue: z.string().min(1).max(80),
  source: z.string().url(),
});

/**
 * What the client sends about the chase. The app owns the ball-by-ball
 * simulation; the server owns the assistant. Everything here is display data,
 * validated so a malformed or hostile payload cannot reach the prompt.
 */
export const matchSchema = z.object({
  teams: z.object({
    chase: z.string().min(1).max(60),
    defend: z.string().min(1).max(60),
  }),
  favoriteTeam: z.string().trim().min(1).max(80).optional(),
  schedule: fixtureSchema.optional(),
  favoriteSchedule: fixtureSchema.optional(),
  target: z.number().int().min(1).max(500),
  runs: z.number().int().min(0).max(500),
  wickets: z.number().int().min(0).max(10),
  balls: z.number().int().min(0).max(600),
  opponentScore: z.string().max(40),
  pressure: z.number().min(0).max(100),
  band: z.string().max(24),
  verdict: z.string().max(80),
  phase: z.enum(['powerplay', 'middle', 'death']),
  runsNeeded: z.number().min(0).max(500),
  ballsLeft: z.number().int().min(0).max(600),
  rrr: z.number().min(0).max(99),
  recentRR: z.number().min(0).max(99),
  inningsRR: z.number().min(0).max(99),
  projected: z.number().int().min(0).max(600),
  wicketsLeft: z.number().int().min(0).max(10),
  breakdown,
  overs: z
    .array(
      z.object({
        over: z.number().int().min(1).max(60),
        runs: z.number().int().min(0).max(60),
        wickets: z.number().int().min(0).max(10),
      }),
    )
    .max(60),
  lastBall: z.string().max(200).optional(),
  tone: z.enum(['calm', 'nervous', 'hype']).default('calm'),
});

export const chatRequestSchema = z.object({
  message: z.string().min(1).max(600),
  history: z
    .array(
      z.object({
        from: z.enum(['bot', 'you']),
        text: z.string().max(1200),
      }),
    )
    .max(12)
    .default([]),
  match: matchSchema,
});

export type MatchState = z.infer<typeof matchSchema>;
export type ChatRequest = z.infer<typeof chatRequestSchema>;

export interface ChatSource {
  title: string;
  url: string;
}

export interface ChatResponse {
  reply: string;
  cards: CardKind[];
  sources: ChatSource[];
  /** "guardrail" when a rail answered instead of the model */
  engine: 'groq' | 'guardrail';
  note?: string;
}
