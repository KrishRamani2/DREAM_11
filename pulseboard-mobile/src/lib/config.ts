/**
 * Where the PulseBot backend lives.
 *
 * The app holds no provider keys: Groq and Tavily are called by
 * `../pulseboard-server`, which applies the guardrails and the tool loop. All
 * this build needs is the address of that server.
 *
 * `EXPO_PUBLIC_API_URL` is inlined at bundle time. On a physical phone,
 * 127.0.0.1 is the phone itself, so point it at your machine's LAN address:
 *   EXPO_PUBLIC_API_URL=http://192.168.1.20:8788
 */

const read = (value: string | undefined) => (value ?? '').trim();

export const API_URL = (read(process.env.EXPO_PUBLIC_API_URL) || 'http://127.0.0.1:8788').replace(
  /\/+$/,
  '',
);
