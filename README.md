# LOOK UP — cricket's attention filter

A live-match companion that answers one question: **do I need to look up right now?**

## The problem

A T20 is roughly three hours of wall clock for about twelve minutes of cricket that actually decides
anything. Fans pay for that in attention: either they sit through the whole thing, or they check the
score later and miss the moments everyone ends up talking about. The second screen made it worse —
score app, fantasy app, commentary, notifications — all of it tells you *what happened*, none of it
tells you *whether it matters yet*.

Fantasy made this sharper. You have a stake in the match, so you cannot just leave, but you also cannot
spend the evening watching a passage of play where nothing at stake moves.

## The idea

Score every delivery for **tension** and only surface the ones worth your eyes. Not "here is the
score" — "nothing is happening, go live your life" versus "this over decides it, look up".

LOOK UP runs the ball-by-ball feed through a win-expectancy model and reports:

- **Tension (0–100)** — how much the next three overs can change this match.
- **The read** — two plain sentences on why it is or is not tense, grounded in the live numbers.
- **Watch list** — the deliveries that actually moved the result, collected as you go.
- **Alerts above your line** — you choose the threshold; the app only pings above it.
- **The recap** — the four balls that decided it, plus the time you got back.

## How the number is built

1. **Win expectancy, solved exactly.** Every reachable state of the chase — runs needed, balls left,
   wickets lost — is computed by backward induction over a phase-aware outcome distribution
   (powerplay / middle / death). No simulation noise in the displayed probability.
2. **Tension** combines four things a fan actually feels:
   - *time pressure* — a mistake in over 3 is recoverable, a mistake in over 19 is not;
   - *difficulty* — required rate against a par T20 rate;
   - *liveness* — a match already decided has no tension at any hour;
   - *shock* — whether one over alone can swing the result by 10+ points.
3. **Post-hoc swing** — the actual win-probability change each delivery caused, which is what fills the
   watch list.

Sanity check on the demo chase: tension reads 7 in the first over, ~35 at halfway, 78–87 through the
18th and 19th, and 99 on the winning ball. The longest stretch with nothing at stake is 67 balls.
That is the product claim, measured rather than asserted.

## What this is and is not

- The match is a **scripted T20 chase replayed ball by ball**, so the model can be watched making calls
  live. No live feed is connected.
- The win-probability model is a **heuristic for attention**, not a betting model. It knows the
  scoreboard, not team news, conditions or matchups.
- The analyst runs on a **built-in model by default**. If `OPENAI_API_KEY` is set, the same questions go
  to an LLM with the live state as context; everything works without a key.

## Run it

```bash
bun server.ts          # http://127.0.0.1:8787
```

Optional AI analyst:

```bash
OPENAI_API_KEY=... bun server.ts      # OPENAI_BASE_URL / OPENAI_MODEL also honoured
```

`index.html` also opens directly as a file — the analyst falls back to the local model.

## Next, if this were real

A live feed (Cricbuzz/ESPN or a score provider), per-batter matchups in the outcome model, a lockscreen
push budget ("you get five pings tonight"), and a fantasy layer: the tension of *your* captain's next
ball, not just the match's.
# DREAM_11
# DREAM_11
