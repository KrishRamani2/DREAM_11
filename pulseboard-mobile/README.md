# PulseBoard — mobile

The native version of PulseBoard: a second-screen pressure meter for a T20 run chase. Same
model, same copy and same numbers as the web app in `../pulseboard`, rebuilt with React Native
and Expo SDK 58 in a monochrome, editorial style — white paper, black ink, outlined cards.

The assistant in the chat is served by [`../pulseboard-server`](../pulseboard-server): this app
holds no provider keys.

## Run it

```bash
# terminal 1 — the assistant backend
cd ../pulseboard-server && npm install && npm run dev

# terminal 2 — the app
npm install
npx expo start         # then scan the QR code with Expo Go
npx expo start --web   # browser preview (web deps are already installed)
```

Copy `.env.example` to `.env` to point the app at a backend you moved:

```bash
cp .env.example .env   # EXPO_PUBLIC_API_URL, default http://127.0.0.1:8788
```

On a physical phone `127.0.0.1` is the phone itself, so set it to your machine's LAN address
(`http://192.168.1.20:8788`) and run the server with `HOST=0.0.0.0`. The chat header shows what
the backend reported: `GROQ + TAVILY`, `GROQ`, `NO KEY`, or `OFFLINE` if it is not reachable.

`react-native-svg`, `react-native-safe-area-context`, `@react-native-async-storage/async-storage`
and `@expo/vector-icons` all ship inside Expo Go, so no dev build is needed to try it.

Checks:

```bash
npm run typecheck      # tsc --noEmit
npm run bundle:ios     # full Metro bundle for iOS (also: bundle:android, bundle:web)
```

## What's in it

- **Hero card** — the chase score, a 300° needle in black with ticks, the pressure verdict and
  a runs-needed/delta chip, over the stadium photograph (`assets/stadium-bg.webp`) used as a
  full-bleed background (cover, centred) behind the meter.
- **Four stat tiles** — required rate (with a sparkline of the rate through the innings), last
  six overs (bar graphic), wickets left (dot row) and projection (dashed trend, "on track" or
  "n short").
- **The read** — Calm / Nervous / Hype pick a different voice for the same situation, shown with
  the commentator label and a lightbulb footnote. Tone persists via AsyncStorage.
- **Why** — the gear in the header opens the five weighted parts (ask 22, endgame 42, wickets
  14, clock 14, momentum 8) with points and bars, so the number is explainable.
- **Charts** — pressure ball by ball, drawn by hand with `react-native-svg`; no chart library.
- **This over / Latest** — ball strip, wicket pips, recent balls, and a 1×/2×/4× speed toggle.
- **Bottom bar** — Play/Pause (Replay at the end of the demo) and Next Over.
- **PulseBot** — the floating chat button opens a full-screen assistant that answers only about
  this chase, searches the web for the latest published score, and draws graphs and stat blocks
  in the conversation. See below.

The demo is the only source of truth: there is no way to type in a score. `src/lib` is copied
verbatim from the web app — pure TypeScript, no DOM — so both apps agree on the maths.

- **Fixture picker** — the bar under the header opens the list of scripted chases
  (`src/lib/demoMatch.ts`: Coastal Kings, Harbour Sharks, Ridgeview Ravens). Picking one resets
  playback to the first ball; the meter, the cards, the charts and PulseBot's context follow it.
  The choice is persisted in AsyncStorage (`pb:match`).

## PulseBot

The chat is a client of the backend; the guardrails, the model and the web search all live
there, out of the bundle (see `../pulseboard-server/README.md`).

- **Request** — `POST /api/chat` with the message, the last turns, and the live match state
  (`toMatchState` in `src/lib/orchestrator.ts`): score, rates, pressure and its five parts,
  overs, last ball.
- **Answer** — the server returns prose, a list of card *kinds* (`pressure`, `overs`, `stats`,
  `breakdown`) and any web sources. `src/components/ChatCards.tsx` draws each card from this
  app's own snapshot, so a chart in the chat always matches the meter behind it.
- **Badge** — `GET /api/health` tells the header whether the server has Groq and Tavily keys.
- **Fallback** — if the backend is down, has no key, times out or trips an output rail, the app
  answers from `src/lib/bot.ts`, its on-device reader, and still attaches the relevant card. The
  message says why in small print under the reply.

### Guardrails

The policy is server-side and applies to every turn: input rail (prompt injection, coding,
essays, medical, finance, betting tips, general trivia — anything without cricket vocabulary),
dialog rail (greetings and identity answered deterministically with the live score) and output
rail (prompt leaks, empty answers, runaway length). Blocked turns never reach the model, and the
app shows the rail that caught them, for example `guardrail · off-topic-code`.

NeMo Guardrails itself is a Python runtime, so the backend implements its rail model in
TypeScript rather than embedding it; see `../pulseboard-server/src/guardrails/rails.ts`.

## Structure

```
App.tsx                     SafeAreaProvider + StatusBar + board
src/screens/BoardScreen.tsx layout and screen composition
src/screens/ChatbotSheet.tsx PulseBot chat modal (messages, cards, sources, composer)
src/hooks/useChase.ts       playback state, AsyncStorage, derived snapshot/read/insight
src/components/             Header, ToneTabs, Hero, Gauge, StatTiles, ReadCard,
                            WhyPanel, Charts, BottomBar, ChatbotFab, ChatCards
src/lib/                    pressure.ts, insights.ts, demoMatch.ts, bands.ts,
                            bot.ts (offline reader), orchestrator.ts (API client),
                            chatTypes.ts, config.ts (backend URL)
src/theme.ts                monochrome tokens (colour, radii, border widths)
src/types/assets.d.ts       asset module declarations (.webp / .png)
```

## Differences from the web app

- `StyleSheet` + token objects instead of Tailwind; no `className` anywhere.
- Charts and the hero photograph take an explicit `width` from the screen layout instead of
  measuring `onLayout`, which keeps them stable on first paint.
- No manual score entry, no router (single screen), and portrait-locked light theme.
