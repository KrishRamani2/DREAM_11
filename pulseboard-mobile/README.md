# PulseBoard — mobile

The native version of PulseBoard: a second-screen pressure meter for a T20 run chase. Same
model, same copy and same numbers as the web app in `../pulseboard`, rebuilt with React Native
and Expo SDK 58 in a daylight-readable navy, white and slate palette, with emerald, amber and
crimson pressure accents.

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

`react-native-svg`, `react-native-safe-area-context`, `expo-image`,
`@react-native-async-storage/async-storage` and `@expo/vector-icons` all ship inside Expo Go, so
no dev build is needed to try it.

Checks:

```bash
npm run typecheck      # tsc --noEmit
npm run bundle:ios     # full Metro bundle for iOS (also: bundle:android, bundle:web)
```

## What's in it

- **Hero card** — the chase score, a 300° pressure arc colored by the current state, the pressure
  verdict and a runs-needed/delta chip, over the supplied stadium photograph
  (`assets/stadium-pitch.png`) used as a full-bleed, bottom-aligned background behind the meter.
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
- **PulseBot** — the floating chat button opens a full-screen assistant for cricket definitions,
  teams, tournaments, schedules and recent news, as well as this chase. Recent information is
  searched through Tavily; the assistant draws graphs and stat blocks in the conversation.
  See below.

The demo is the source of truth for the pressure meter: there is no way to type in a score. The
pressure model is shared with the web app as pure TypeScript, so both apps agree on the maths.

- **First launch** — the animated `assets/intro.gif` plays once, then asks for a favourite team
  before showing the meter. The choice is saved in AsyncStorage. If that team has a future
  published fixture in the Dec 2026–Jan 2027 calendar, its scripted demo meter opens automatically;
  otherwise the standard demo chase opens. Later launches skip the intro and welcome screen, and
  the chatbot receives the saved preference.

- **Match picker** — the bar under the header opens a calendar for December 2026 and January 2027.
  It lists published India-linked international fixtures and BCCI domestic tournament windows,
  with source links in `src/lib/schedule.ts`. The BCCI domestic calendar publishes tournament
  date ranges rather than daily team pairings, so those entries are informational and cannot be
  selected. Selecting an exact scheduled fixture loads a scripted T20 demo chase with its teams
  and venue; it is clearly labelled as simulated and is not a live score. Coastal Kings, Harbour
  Sharks and Ridgeview Ravens remain available as scripted demo fixtures. Picking any fixture
  resets playback; the meter, cards, charts and PulseBot context follow it. The choice is
  persisted in AsyncStorage (`pb:match`).

## PulseBot

The chat is a client of the backend; the guardrails, the model and the web search all live
there, out of the bundle (see `../pulseboard-server/README.md`).

- **Request** — `POST /api/chat` with the message, the last turns, and match state (`toMatchState`
  in `src/lib/orchestrator.ts`): score, rates, pressure and its five parts, overs, last ball, and
  selected fixture metadata, favourite team and its next published fixture. The assistant can
  explain cricket terms (such as SMAT), answer questions about teams and tournaments, and search
  Tavily for current news and schedules not already in the calendar.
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
TypeScript rather than embedding it. Cricket definitions and India-linked schedule questions are
allowed; unrelated topics and other sports remain blocked. See
`../pulseboard-server/src/guardrails/rails.ts`.

## Structure

```
App.tsx                     SafeAreaProvider + StatusBar + board
src/screens/FavoriteTeamScreen.tsx first-launch team preference
src/screens/BoardScreen.tsx layout and screen composition
src/screens/ChatbotSheet.tsx PulseBot chat modal (messages, cards, sources, composer)
src/hooks/useChase.ts       playback state, AsyncStorage, derived snapshot/read/insight
src/components/             Header, ToneTabs, Hero, Gauge, StatTiles, ReadCard,
                            WhyPanel, Charts, BottomBar, ChatbotFab, ChatCards
src/lib/                    pressure.ts, insights.ts, demoMatch.ts, bands.ts,
                            bot.ts (offline reader), orchestrator.ts (API client),
                            chatTypes.ts, config.ts (backend URL)
src/theme.ts                Pitch & Pulse color tokens (color, radii, border widths)
src/types/assets.d.ts       asset module declarations (.webp / .png / .gif)
```

## Differences from the web app

- `StyleSheet` + token objects instead of Tailwind; no `className` anywhere.
- Charts and the hero photograph take an explicit `width` from the screen layout instead of
  measuring `onLayout`, which keeps them stable on first paint.
- No manual score entry, no router (single screen), and portrait-locked light theme.
