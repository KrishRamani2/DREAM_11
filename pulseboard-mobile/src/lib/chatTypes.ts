import type { HistoryPoint, OverSummary } from './pressure';

/** A link the bot pulled from the web (Tavily), shown under the answer. */
export interface ChatSource {
  title: string;
  url: string;
}

export interface StatRow {
  label: string;
  value: string;
  note?: string;
}

/** Card kinds the backend may ask the app to render. */
export type CardKind = 'pressure' | 'overs' | 'stats' | 'breakdown';

/**
 * Visual blocks the bot can attach to a message. The model never draws
 * anything: it calls a tool, the server names a card kind, and the app renders
 * that card from its own live snapshot — so a chart can never disagree with the
 * board behind it.
 */
export type ChatCard =
  | { kind: 'pressure'; history: HistoryPoint[]; pressure: number; peak: number }
  | { kind: 'overs'; overs: OverSummary[] }
  | { kind: 'stats'; rows: StatRow[] }
  | { kind: 'breakdown'; parts: { label: string; points: number; max: number }[] };

export interface BotTurn {
  text: string;
  cards: ChatCard[];
  sources: ChatSource[];
  engine: 'groq' | 'local';
  /** set when a guardrail answered instead of the model */
  note?: string;
  /** set when the backend could not answer and the local reader took over */
  error?: string;
}

/** Health of the backend, as shown in the chat header. */
export type AssistantStatus =
  | { kind: 'loading' }
  | { kind: 'ok'; ai: boolean; live: boolean; model: string }
  | { kind: 'down' };

/** One prior exchange, as replayed into the model context. */
export interface ChatTurn {
  from: 'bot' | 'you';
  text: string;
}
