/**
 * Tavily search — the assistant's only window onto the outside world.
 *
 * Used for current cricket news and published scores. Every match-state number
 * the assistant states comes from the board sent by the app.
 */

import { config, liveReady } from '../config';
import type { ChatSource } from '../types';

export interface WebHit extends ChatSource {
  content: string;
}

export interface WebSearch {
  answer: string;
  hits: WebHit[];
}

const TIMEOUT_MS = 14_000;
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n).trimEnd()}…` : s);

export interface SearchOptions {
  topic?: 'general' | 'news';
  timeRange?: 'day' | 'week' | 'month' | 'year';
}

export function searchReady() {
  return liveReady();
}

export async function searchWeb(
  query: string,
  signal?: AbortSignal,
  options: SearchOptions = {},
): Promise<WebSearch> {
  if (!liveReady()) throw new Error('missing-tavily-key');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const forward = () => controller.abort();
  signal?.addEventListener('abort', forward);

  try {
    const res = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: config.tavilyKey,
        query: clip(query, 380),
        search_depth: 'basic',
        topic: options.topic ?? 'general',
        ...(options.timeRange ? { time_range: options.timeRange } : {}),
        include_answer: true,
        max_results: 4,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`tavily ${res.status}${detail ? `: ${clip(detail, 160)}` : ''}`);
    }

    const data = (await res.json()) as { answer?: unknown; results?: unknown };
    const rows = Array.isArray(data.results) ? data.results : [];

    const hits: WebHit[] = rows
      .map((item) => {
        const row = (item ?? {}) as Record<string, unknown>;
        return {
          title: typeof row.title === 'string' ? row.title : 'Untitled',
          url: typeof row.url === 'string' ? row.url : '',
          content: typeof row.content === 'string' ? row.content : '',
        };
      })
      .filter((hit) => hit.url.startsWith('http'))
      .slice(0, 4)
      .map((hit) => ({
        ...hit,
        title: clip(hit.title, 110),
        content: clip(hit.content, 400),
      }));

    return {
      answer: typeof data.answer === 'string' ? clip(data.answer, 700) : '',
      hits,
    };
  } catch (err) {
    if (controller.signal.aborted && !signal?.aborted) throw new Error('tavily-timeout');
    throw err;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', forward);
  }
}
