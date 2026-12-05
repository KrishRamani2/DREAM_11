# PulseBot backend

The assistant behind PulseBoard's chat. It exists so the mobile app never holds a provider key:
Groq and Tavily are called here, the guardrails run here, and the app only ever sees a finished
answer plus a list of card kinds to draw.

```
app  --POST /api/chat-->  rails  -->  Groq tool loop  -->  rails  -->  answer
                            |                |
                            |                +-- Tavily (recent news, scores, schedules)
                            +-- blocks off-topic / injection turns before any token is spent
```

## Run it

```bash
npm install
cp .env.example .env        # GROQ_API_KEY, TAVILY_API_KEY (both optional)
# .env is gitignored; keep the real keys there, never in .env.example
npm run dev                 # tsx watch, http://127.0.0.1:8788
# or
npm run build && npm start
```

`GET /api/health` reports which keys are present (never their values) and is what the app's chat
header shows.

```bash
curl -s localhost:8788/api/health
# {"ok":true,"ai":true,"live":true,"model":"openai/gpt-oss-120b","uptime":4}
```

## API

### `POST /api/chat`

```json
{
  "message": "show the pressure graph",
  "history": [{ "from": "you", "text": "who is on top?" }],
  "match": {
    "teams": { "chase": "Coastal Kings", "defend": "Highland Hawks" },
    "favoriteTeam": "India",
    "schedule": {
      "title": "India v Sri Lanka", "series": "Sri Lanka tour of India",
      "format": "1st ODI", "startDate": "2026-12-13",
      "venue": "Delhi", "source": "https://www.bcci.tv/"
    },
    "favoriteSchedule": {
      "title": "India v Sri Lanka", "series": "Sri Lanka tour of India",
      "format": "1st ODI", "startDate": "2026-12-13",
      "venue": "Delhi", "source": "https://www.bcci.tv/"
    },
    "target": 173, "runs": 129, "wickets": 4, "balls": 96,
    "opponentScore": "172/7 (20)",
    "pressure": 58, "band": "Tight", "verdict": "Under the pump", "phase": "death",
    "runsNeeded": 44, "ballsLeft": 24, "rrr": 11, "recentRR": 8.3, "inningsRR": 8.06,
    "projected": 162, "wicketsLeft": 6,
    "breakdown": { "ask": 17.6, "resources": 8, "clock": 11, "momentum": 0, "endgame": 21 },
    "overs": [{ "over": 16, "runs": 9, "wickets": 0 }],
    "lastBall": "16.6 — FOUR, cut hard past point",
    "tone": "calm"
  }
}
```

```json
{
  "reply": "Pressure sits at 58 because the ask has climbed to 11 an over …",
  "cards": ["pressure"],
  "sources": [],
  "engine": "groq"
}
```

`cards` lists what to draw — `pressure`, `overs`, `stats`, `breakdown`. The app renders each one
from its own live snapshot, so a chart in the chat can never disagree with the meter.

Errors are JSON `{ error, message }` and the app falls back to its on-device reader:

| status | error                | meaning                                    |
| ------ | -------------------- | ------------------------------------------ |
| 400    | `invalid-request`    | body failed schema validation               |
| 429    | `rate-limited`       | 30 requests a minute per IP                |
| 502    | `groq-error`         | the model call failed                      |
| 502    | `tavily-error`       | current cricket search failed              |
| 502    | `guardrail-output`   | the answer tripped the output rail         |
| 503    | `ai-not-configured`  | no `GROQ_API_KEY` on this server           |
| 503    | `live-search-not-configured` | a Tavily key is required for current news |
| 504    | `groq-timeout`       | the model call timed out                   |

A guardrail *block* is a 200 with `engine: "guardrail"` — it is a legitimate answer, not an error.

## Guardrails

`src/guardrails/rails.ts` implements the rail model NVIDIA NeMo Guardrails applies in its Colang
flows. NeMo itself is a Python runtime and is not embedded here; the policy is the same shape —
declarative triggers with an action — and lives on the server, where the client cannot edit it.

- **input rail** — prompt injection, other sports, and off-topic asks (code, essays, medical,
  finance, betting tips, trivia). Cricket definitions, tournament acronyms and Indian fixture
  questions are allowed; unrelated topics remain blocked.
- **dialog rail** — greetings, thanks, farewells and "who are you" get a fixed answer that
  includes the live score, so identity cannot be improvised.
- **output rail** — rejects empty answers, prompt leaks and hedged refusal boilerplate; trims
  runaway replies to a sentence boundary.
- **recent cricket information** — news, current scores and upcoming schedule questions are
  searched with Tavily first; answers must be supported by those results and include source links.
  General cricket definitions can be answered without a web search. Selected fixture metadata
  from the app is authoritative over conflicting search snippets.

## Layout

```
src/index.ts                 express app, CORS, logging, shutdown
src/config.ts                env parsing + key presence
src/types.ts                 zod schemas, card kinds, response types
src/routes/chat.ts           POST /api/chat
src/routes/health.ts         GET /api/health
src/middleware/rateLimit.ts  in-memory fixed window
src/guardrails/rails.ts      input / dialog / output rails
src/services/orchestrator.ts rail -> tool loop -> rail
src/services/groq.ts         chat completions with tool calling
src/services/tavily.ts       Tavily web search (current cricket news and scores)
src/services/facts.ts        the fact sheet the model may quote
```
