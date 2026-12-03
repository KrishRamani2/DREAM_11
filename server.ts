/**
 * LOOK UP — tiny local server.
 *   bun server.ts
 * Serves the static app and, if OPENAI_API_KEY is set, an AI analyst endpoint.
 * Without a key the app falls back to the built-in model analyst.
 */
const ROOT = new URL('.', import.meta.url).pathname;

const SYSTEM = `You are the analyst inside LOOK UP, an attention filter for cricket fans.
You are given the live state of a T20 chase (Mavericks chasing 188 vs Blaze) and a fan's question.
Answer in 2-3 short sentences, concrete and numeric. Never invent facts beyond the state given.
If the fan asks whether they can stop watching, give a direct yes/no plus the reason.
Cricket language is welcome but explain nothing twice. No bullet points. No betting advice.`;

const KEY = process.env.OPENAI_API_KEY || '';
const BASE = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
const MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

const PORT = Number(process.env.PORT) > 0 ? Number(process.env.PORT) : 8787;

const server = Bun.serve({
  hostname: '127.0.0.1',
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);

    if (url.pathname === '/api/health') return json({ ai: Boolean(KEY) });

    if (url.pathname === '/api/read' && req.method === 'POST') {
      if (!KEY) return json({ error: 'no key configured' }, 503);
      let body;
      try { body = await req.json(); } catch { return json({ error: 'bad json' }, 400); }
      const s = body.state || {};
      const facts = [
        `Score: ${s.score} after ${s.overs} overs, chasing ${s.target}.`,
        `Needed: ${s.need} runs off ${s.ballsLeft} balls, ${s.wicketsLeft} wickets in hand.`,
        `Model win probability for the chasing side: ${s.winProb}%.`,
        `Tension (watchability of the next 3 overs): ${s.tension}/100.`,
        `Last ball: ${s.lastBall}. Batter on strike: ${s.striker}.`,
      ].join('\n');
      try {
        const r = await fetch(BASE + '/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + KEY },
          body: JSON.stringify({
            model: MODEL,
            temperature: 0.5,
            max_tokens: 160,
            messages: [
              { role: 'system', content: SYSTEM },
              { role: 'user', content: `Match state:\n${facts}\n\nFan asks: ${body.question || 'Explain what matters right now.'}` },
            ],
          }),
        });
        if (!r.ok) return json({ error: 'upstream ' + r.status }, 502);
        const d = await r.json();
        const text = d?.choices?.[0]?.message?.content?.trim();
        if (!text) return json({ error: 'empty completion' }, 502);
        return json({ text, source: 'ai' });
      } catch (e) {
        return json({ error: 'request failed' }, 502);
      }
    }

    // static
    let path = url.pathname === '/' ? '/index.html' : url.pathname;
    if (path.includes('..')) return new Response('nope', { status: 400 });
    const file = Bun.file(ROOT + path.slice(1));
    if (!(await file.exists())) return new Response('not found', { status: 404 });
    const type = path.endsWith('.js') ? 'text/javascript'
      : path.endsWith('.css') ? 'text/css'
      : path.endsWith('.html') ? 'text/html'
      : 'application/octet-stream';
    return new Response(file, { headers: { 'Content-Type': type + '; charset=utf-8' } });
  },
});

console.log('LOOK UP → http://127.0.0.1:' + server.port + (KEY ? '  (ai analyst on)' : '  (local analyst)'));
