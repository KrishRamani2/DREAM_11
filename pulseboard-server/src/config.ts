import 'dotenv/config';

const str = (key: string, fallback = '') => (process.env[key] ?? fallback).trim();

// Some process runners export PORT=0 to mean "pick one for me". This service is
// always reached on a known port, so 0 and an empty value both mean "default".
const rawPort = str('PORT');
const port = rawPort && rawPort !== '0' ? Number(rawPort) : 8788;
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error(`PORT must be an integer between 1 and 65535, got "${process.env.PORT}"`);
}

const origins = str('ALLOWED_ORIGINS')
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean);

export const config = {
  port,
  host: str('HOST', '127.0.0.1'),
  groqKey: str('GROQ_API_KEY'),
  groqModel: str('GROQ_MODEL', 'llama-3.3-70b-versatile'),
  tavilyKey: str('TAVILY_API_KEY'),
  allowedOrigins: origins,
  maxHistory: 12,
  maxMessageChars: 600,
  requestTimeoutMs: 35_000,
} as const;

/** Groq is configured: the model + tools orchestrator can run. */
export const aiReady = () => config.groqKey.length > 0;

/** Tavily is configured: the live-score web tool can run. */
export const liveReady = () => config.tavilyKey.length > 0;
