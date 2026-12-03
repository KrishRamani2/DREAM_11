/**
 * Groq client (OpenAI-compatible chat completions) with tool calling.
 *
 * No SDK: the request shape is small and stable, and keeping the dependency
 * surface here small is the point of having a server at all.
 */

import { config, aiReady } from '../config';

export type Role = 'system' | 'user' | 'assistant' | 'tool';

export interface ToolCall {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
}

export interface Message {
  role: Role;
  content: string;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
  name?: string;
}

export interface Tool {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

export interface GroqReply {
  content: string;
  toolCalls: ToolCall[];
}

const TIMEOUT_MS = 25_000;

export function chatReady() {
  return aiReady();
}

export async function groqChat(
  messages: Message[],
  tools: Tool[],
  signal?: AbortSignal,
): Promise<GroqReply> {
  if (!aiReady()) throw new Error('missing-groq-key');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const forward = () => controller.abort();
  signal?.addEventListener('abort', forward);

  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.groqKey}`,
      },
      body: JSON.stringify({
        model: config.groqModel,
        messages,
        tools,
        tool_choice: 'auto',
        temperature: 0.35,
        max_tokens: 700,
        parallel_tool_calls: false,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const raw = await res.text().catch(() => '');
      let detail = raw;
      try {
        const parsed = JSON.parse(raw) as { error?: { message?: string } };
        detail = parsed.error?.message ?? raw;
      } catch {
        /* keep the raw body */
      }
      throw new Error(`groq ${res.status}: ${detail.slice(0, 200)}`);
    }

    const data = (await res.json()) as {
      choices?: { message?: { content?: unknown; tool_calls?: unknown } }[];
    };
    const message = data.choices?.[0]?.message;

    const toolCalls = Array.isArray(message?.tool_calls)
      ? (message.tool_calls as ToolCall[]).filter(
          (call) => call?.type === 'function' && typeof call?.function?.name === 'string',
        )
      : [];

    return {
      content: typeof message?.content === 'string' ? message.content : '',
      toolCalls,
    };
  } catch (err) {
    if (controller.signal.aborted && !signal?.aborted) throw new Error('groq-timeout');
    throw err;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', forward);
  }
}
