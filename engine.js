/* =========================================================================
   LOOK UP — cricket's attention filter
   Engine: ball-by-ball match, exact win-expectancy model (backward DP),
   tension = expected swing in win probability over the next over.
   Plain script (no modules) so it runs from file://, a static server or Bun.
   ========================================================================= */
(function (global) {
  'use strict';

  var TARGET = 187;          // Blaze made 186/6. Mavericks need 188 to win.
  var WIN_SCORE = TARGET + 1;
  var TOTAL_BALLS = 120;

  var BATTING = [
    'Aarav Menon', 'Dev Sharma', 'Kabir Rao', 'Ishaan Verma',
    'Rohan Iyer', 'Tejas Nair', 'Manav Deshpande', 'Arjun Kulkarni'
  ];

  /* ---------------------------------------------------------------------
     The innings. One object per over: bowler, six legal deliveries,
     and a beat line used by the read.
     Tokens: runs (0,1,2,3,4,6) or 'W'.
     --------------------------------------------------------------------- */
  var OVERS = [
    { bowler: 'Nikhil Rane', balls: [1, 0, 4, 1, 0, 1],
      note: 'Rane finds swing under the lights; Menon survives two big shouts.' },
    { bowler: 'Zaheer Qureshi', balls: [0, 1, 1, 0, 4, 0],
      note: 'Qureshi hits 148kph but the openers are hanging in.' },
    { bowler: 'Nikhil Rane', balls: [1, 4, 0, 'W', 0, 0],
      note: 'Sharma falls to a slower ball; the powerplay stalls.' },
    { bowler: 'Zaheer Qureshi', balls: [6, 0, 1, 0, 4, 1],
      note: 'Rao announces himself with a six over long-on.' },
    { bowler: 'Vikram Sethi', balls: [0, 1, 4, 0, 1, 6],
      note: 'Sethi drags it short twice and gets punished.' },
    { bowler: 'Nikhil Rane', balls: [0, 0, 1, 0, 4, 1],
      note: 'Powerplay closes on 48/1 — six short of where they wanted to be.' },
    { bowler: 'Aditya Bose', balls: [1, 0, 0, 'W', 0, 1],
      note: 'Bose gets one to grip; Sharma is caught at deep midwicket.' },
    { bowler: 'Rahul Pillai', balls: [4, 0, 1, 0, 0, 6],
      note: 'Pillai bowls into the arc and pays for it.' },
    { bowler: 'Aditya Bose', balls: [0, 1, 0, 2, 0, 0],
      note: 'Bose strings together five dots at the halfway mark.' },
    { bowler: 'Farhan Sheikh', balls: [1, 0, 4, 0, 1, 0],
      note: 'Ten overs gone, 70/2. The chase is now a math problem.' },
    { bowler: 'Aditya Bose', balls: [6, 0, 1, 4, 0, 1],
      note: 'Two boundaries off Bose release some of the pressure.' },
    { bowler: 'Farhan Sheikh', balls: [1, 0, 1, 0, 1, 0],
      note: 'A three-run over. Legspin squeezing the life out of the chase.' },
    { bowler: 'Rahul Pillai', balls: [6, 0, 4, 1, 4, 0],
      note: 'Pillai tossed it up and got taken apart — 15 off the over.' },
    { bowler: 'Zaheer Qureshi', balls: [0, 'W', 1, 0, 4, 1],
      note: 'Qureshi returns and removes the captain. Big, big wicket.' },
    { bowler: 'Vikram Sethi', balls: [1, 6, 0, 4, 0, 1],
      note: 'Sethi keeps missing his yorker; Iyer keeps clearing the ropes.' },
    { bowler: 'Farhan Sheikh', balls: [6, 1, 0, 4, 1, 0],
      note: 'Sheikh bowls his last over — 130/3 with four to go.' },
    { bowler: 'Vikram Sethi', balls: [0, 'W', 1, 4, 0, 6],
      note: 'Sethi gets Verma, then Iyer deposits one into the top tier.' },
    { bowler: 'Rahul Pillai', balls: [1, 6, 0, 4, 1, 2],
      note: 'Fourteen off Pillai. 32 wanted off the last two overs.' },
    { bowler: 'Aditya Bose', balls: [6, 1, 0, 'W', 1, 4],
      note: 'Bose strikes on his last ball — but Iyer keeps the chase breathing.' },
    { bowler: 'Zaheer Qureshi', balls: [1, 6, 0, 4, 6, 4],
      note: 'Twenty-one needed. Qureshi to bowl the last. Nair on strike.' }
  ];

  /* ---------------------------------------------------------------------
     Outcome distribution per delivery.
     [dot, single, two, three, four, six, wicket]
     Depends on phase of innings and how many wickets are gone.
     --------------------------------------------------------------------- */
  var BASE = [
    [0.380, 0.300, 0.085, 0.010, 0.145, 0.035, 0.045], // 0-5   powerplay
    [0.300, 0.345, 0.100, 0.011, 0.135, 0.065, 0.044], // 6-14  middle
    [0.235, 0.270, 0.095, 0.010, 0.165, 0.145, 0.080]  // 15-19 death
  ];
  var RUNS = [0, 1, 2, 3, 4, 6, 0];

  function dist(ballIdx, wktsLost) {
    var phase = ballIdx < 36 ? 0 : ballIdx < 90 ? 1 : 2;
    var b = BASE[phase];
    var pw = Math.min(0.30, b[6] * (1 + 0.028 * wktsLost));
    var scale = (1 - pw) / (1 - b[6]);
    return [b[0] * scale, b[1] * scale, b[2] * scale, b[3] * scale,
            b[4] * scale, b[5] * scale, pw];
  }

  /* ---------------------------------------------------------------------
     Exact win expectancy: P[b][n][w]
     b = balls remaining, n = runs still needed, w = wickets lost.
     Built by backward induction over every reachable state.
     --------------------------------------------------------------------- */
  var MAXN = WIN_SCORE; // 188
  var P = new Float32Array((TOTAL_BALLS + 1) * (MAXN + 1) * 10);
  function ix(b, n, w) { return (b * (MAXN + 1) + n) * 10 + w; }

  (function buildWinTable() {
    for (var b = 0; b <= TOTAL_BALLS; b++) {
      for (var w = 0; w < 10; w++) P[ix(b, 0, w)] = 1;
    }
    for (var bb = 1; bb <= TOTAL_BALLS; bb++) {
      var ballIdx = TOTAL_BALLS - bb;
      for (var ww = 0; ww < 10; ww++) {
        var d = dist(ballIdx, ww);
        for (var n = 1; n <= MAXN; n++) {
          var s = 0;
          for (var o = 0; o < 7; o++) {
            var p = d[o];
            if (!p) continue;
            if (o === 6) {
              if (ww + 1 < 10) s += p * P[ix(bb - 1, n, ww + 1)];
            } else {
              var nn = n - RUNS[o];
              s += p * P[ix(bb - 1, nn <= 0 ? 0 : nn, ww)];
            }
          }
          P[ix(bb, n, ww)] = s;
        }
      }
    }
  })();

  function pWin(runs, wkts, balls) {
    if (runs >= WIN_SCORE) return 1;
    if (wkts >= 10) return 0;
    var left = TOTAL_BALLS - balls;
    if (left <= 0) return 0;
    var need = WIN_SCORE - runs;
    if (need > MAXN) need = MAXN;
    return P[ix(left, need, wkts)];
  }

  /* Look forward ~three overs. Returns two things:
       meanAbs  — expected |Δ win probability| over that window
       pSwing10 — chance the window moves win probability by 10+ points
     Tension is built from these: "will the next 15 minutes matter?" */
  function horizonStats(runs, wkts, balls, horizon) {
    var p0 = pWin(runs, wkts, balls);
    var n = Math.min(horizon || 18, TOTAL_BALLS - balls);
    if (n <= 0) return { meanAbs: 0, pSwing10: 0, pSwing20: 0 };
    var states = { '0,0': 1 };
    for (var i = 0; i < n; i++) {
      var next = {};
      for (var k in states) {
        var pr = states[k];
        var parts = k.split(',');
        var r0 = +parts[0], w0 = +parts[1];
        if (wkts + w0 >= 10) continue;
        var d = dist(balls + i, Math.min(9, wkts + w0));
        for (var o = 0; o < 7; o++) {
          var q = d[o];
          if (!q) continue;
          var nr = r0 + (o === 6 ? 0 : RUNS[o]);
          var nw = w0 + (o === 6 ? 1 : 0);
          if (nr > 120) nr = 120; // clamp: beyond this the window already won it
          var key = nr + ',' + nw;
          next[key] = (next[key] || 0) + pr * q;
        }
      }
      states = next;
    }
    var futureBalls = balls + n;
    var e = 0, s10 = 0, s20 = 0;
    for (var kk in states) {
      var pp = kk.split(',');
      var pf = pWin(runs + (+pp[0]), Math.min(10, wkts + (+pp[1])), futureBalls);
      var d = Math.abs(pf - p0);
      e += states[kk] * d;
      if (d >= 0.10) s10 += states[kk];
      if (d >= 0.20) s20 += states[kk];
    }
    return { meanAbs: e, pSwing10: s10, pSwing20: s20 };
  }

  /*
     Tension, as a fan feels it, is not "how much win probability moves".
     Early in a chase a single over can move the model a lot and still feel
     like nothing, because there is time to recover. What makes a fan look up
     is consequence that cannot be undone: little time left, result still live.

     tension = time-pressure (irreversibility) × liveness, plus a shock term
     for what the next over alone can do.
  */
  function tension(runs, wkts, balls) {
    var p = pWin(runs, wkts, balls);
    if (p <= 0.004 || p >= 0.996) return 0;
    var left = TOTAL_BALLS - balls;
    var need = WIN_SCORE - runs;
    var rr = left > 0 ? need / (left / 6) : 99;

    // 1. Time pressure: a mistake early is recoverable, a mistake now is not.
    var clock = 0.10 + 0.90 * (1 - left / TOTAL_BALLS);
    // 2. The equation: how hard the ask is, relative to a par T20 rate.
    var difficulty = Math.max(0, Math.min(1, (rr - 8.2) / 8.5));
    // 3. Is the result still live? (a blowout has no tension at any hour)
    var alive = Math.max(0, Math.min(1, Math.min(p, 1 - p) / 0.14));

    var t = clock * (0.42 + 0.58 * difficulty) * (0.58 + 0.42 * alive);

    // 4. Shock: one delivery (or one over) that flips the result lifts it.
    var soon = horizonStats(runs, wkts, balls, 6);
    var shock = Math.min(1, soon.pSwing10 * 1.2) * alive;
    t = 0.88 * t + 0.12 * shock;

    return Math.max(0, Math.min(99, Math.round(t * 100)));
  }

  /* ---------------------------------------------------------------------
     Build the innings, ball by ball, with strike rotation and a scorecard.
     --------------------------------------------------------------------- */
  var DISMISSAL = [
    'caught at deep midwicket', 'bowled through the gate',
    'lbw, trapped in front', 'caught behind', 'caught at long-on',
    'caught at deep square leg'
  ];
  var RAN_TEXT = [
    'pushes into the gap', 'works it off the pads', 'nudges to third man',
    'drives to long-off', 'taps it and runs', 'steers past point'
  ];
  var FOUR_TEXT = [
    'finds the gap at cover', 'carves it over point', 'drills it past mid-off',
    'sweeps fine, beats the man', 'punches through extra cover', 'whips it to the fence'
  ];
  var SIX_TEXT = [
    'clears long-on', 'goes downtown over midwicket', 'slogsweeps into the stands',
    'launches it over extra cover', 'picks the length and deposits it over cow corner'
  ];

  function statusFor(t) {
    if (t >= 80) return { key: 'now', label: 'LOOK UP NOW', blurb: 'This over decides something.' };
    if (t >= 62) return { key: 'half', label: 'KEEP HALF AN EYE', blurb: 'The match is starting to lean.' };
    if (t >= 40) return { key: 'ear', label: 'ONE EAR ON IT', blurb: 'Competitive, not decisive.' };
    return { key: 'away', label: 'GO LIVE YOUR LIFE', blurb: 'Nothing at stake in the next over.' };
  }

  function build() {
    var balls = [];
    var runs = 0, wkts = 0, bIndex = 0;
    var batters = BATTING.map(function (n) {
      return { name: n, runs: 0, balls: 0, out: false, how: '', bowler: '' };
    });
    var striker = 0, nonStriker = 1, nextIn = 2;
    var bowlerFigures = {};
    var dismissIdx = 0;

    for (var oi = 0; oi < OVERS.length; oi++) {
      var ov = OVERS[oi];
      var bf = bowlerFigures[ov.bowler] || (bowlerFigures[ov.bowler] = { balls: 0, runs: 0, wkts: 0 });
      for (var bi = 0; bi < ov.balls.length; bi++) {
        var val = ov.balls[bi];
        var isW = val === 'W';
        var r = isW ? 0 : val;
        var batter = batters[striker];
        var strikerBefore = batter.name;
        var pBefore = pWin(runs, wkts, bIndex);
        var tBefore = tension(runs, wkts, bIndex);
        var text;

        if (isW) {
          var how = DISMISSAL[dismissIdx % DISMISSAL.length];
          dismissIdx++;
          batter.out = true;
          batter.how = how;
          batter.bowler = ov.bowler;
          batter.balls += 1;
          wkts += 1;
          bf.balls += 1; bf.wkts += 1;
          text = 'WICKET! ' + batter.name + ' ' + how + '. ' + ov.bowler + ' gets the breakthrough.';
          if (nextIn < batters.length) {
            striker = nextIn;
            batters[striker].balls += 0;
            nextIn++;
          }
        } else {
          runs += r;
          batter.runs += r;
          batter.balls += 1;
          bf.balls += 1; bf.runs += r;
          var pick = (bIndex + r) % 6;
          if (r === 0) text = batter.name + ' ' + ['can\'t beat the field', 'digs out a yorker', 'misses the sweep', 'defends solidly', 'swings and misses'][pick % 5] + '.';
          else if (r === 1) text = batter.name + ' ' + RAN_TEXT[pick] + ' for one.';
          else if (r === 2) text = batter.name + ' ' + RAN_TEXT[pick] + ', back for two.';
          else if (r === 3) text = batter.name + ' ' + RAN_TEXT[pick] + ', three — good running.';
          else if (r === 4) text = 'FOUR! ' + batter.name + ' ' + FOUR_TEXT[pick] + '.';
          else text = 'SIX! ' + batter.name + ' ' + SIX_TEXT[pick] + '.';
          if (r % 2 === 1) { var tmp = striker; striker = nonStriker; nonStriker = tmp; }
        }

        bIndex += 1;
        var pAfter = pWin(runs, wkts, bIndex);
        var tAfter = tension(runs, wkts, bIndex);
        var label = (oi + 1) + '.' + (bi + 1);

        balls.push({
          idx: bIndex,
          overIndex: oi,
          overLabel: label,
          ballInOver: bi + 1,
          runs: r,
          wicket: isW,
          batter: batter.name,
          strikerBefore: strikerBefore,
          bowler: ov.bowler,
          text: text,
          note: ov.note,
          runsAfter: runs,
          wktsAfter: wkts,
          pBefore: pBefore,
          pAfter: pAfter,
          swing: pAfter - pBefore,
          absSwing: Math.abs(pAfter - pBefore),
          tension: tBefore,
          tensionAfter: tAfter,
          status: statusFor(tBefore)
        });
      }
    }

    // Watch list: the deliveries where the match actually moved, or was about to.
    var clutch = balls.filter(function (b) {
      return b.tension >= 62 || b.absSwing >= 0.12;
    });

    // Longest dead stretch (>=3 balls with tension < 40) — the "go live your life" proof.
    var dead = [], cur = [];
    balls.forEach(function (b) {
      if (b.tension < 40) cur.push(b);
      else { if (cur.length > dead.length) dead = cur; cur = []; }
    });
    if (cur.length > dead.length) dead = cur;

    // A T20 takes ~3 hours of wall-clock. That is the cost of following it live.
    var totalSeconds = balls.length * 90;
    var watchedSeconds = clutch.reduce(function (a, b) { return a + 90; }, 0);

    return {
      target: TARGET,
      winScore: WIN_SCORE,
      totalBalls: TOTAL_BALLS,
      balls: balls,
      clutch: clutch,
      dead: dead,
      batters: batters.filter(function (b) { return b.balls > 0; }),
      bowlers: bowlerFigures,
      finalRuns: runs,
      finalWkts: wkts,
      totalSeconds: totalSeconds,
      watchedSeconds: watchedSeconds
    };
  }

  /* ---------------------------------------------------------------------
     The read — plain-language, grounded in the live numbers.
     --------------------------------------------------------------------- */
  function pct(p) { return Math.round(p * 100); }

  function read(state, ball) {
    var need = WIN_SCORE - state.runs;
    var left = TOTAL_BALLS - state.balls;
    var rr = need > 0 && left > 0 ? (need / (left / 6)) : 0;
    var wktsLeft = 10 - state.wkts;

    if (need <= 0) {
      return {
        tag: 'RESULT',
        line1: 'Mavericks win by ' + wktsLeft + ' wickets, off the last ball.',
        line2: (state.notOut || 'Two batters') + ' saw it home. The chase was alive for exactly one over.'
      };
    }
    if (left <= 0 || state.wkts >= 10) {
      return {
        tag: 'RESULT',
        line1: 'Blaze win by ' + (need - 1) + ' runs.',
        line2: 'The equation got away from Mavericks in the middle overs and never came back.'
      };
    }

    var p = state.p;
    var phase = state.balls < 36 ? 'Powerplay' : state.balls < 90 ? 'Middle overs' : 'Death overs';
    var l1, l2, tag;

    if (left <= 6) {
      tag = 'LAST OVER';
      l1 = need + ' needed off ' + left + '. ' + (ball ? ball.batter : 'The batsman') + ' on strike.';
      l2 = p < 0.12
        ? 'The model gives Mavericks ' + pct(p) + '%. One clean swing changes that entirely — which is the whole point of watching.'
        : 'The model gives Mavericks ' + pct(p) + '%. This is the highest-leverage passage of the match.';
    } else if (left <= 24) {
      tag = 'ENDGAME';
      l1 = 'Mavericks need ' + need + ' off ' + left + ' balls — ' + rr.toFixed(1) + ' an over.';
      l2 = 'They have ' + wktsLeft + ' wickets in hand and the model says ' + pct(p) + '%. ' +
        'Every dot now costs roughly ' + Math.max(2, Math.round(need / Math.max(1, left))) + '% win probability.';
    } else if (left <= 60) {
      tag = 'SQUEEZE';
      l1 = phase + '. ' + need + ' off ' + left + ' at ' + rr.toFixed(1) + ' an over.';
      l2 = 'Blaze are ' + (p > 0.5 ? 'under pressure' : 'on top') + ': the model has Mavericks at ' + pct(p) + '%, ' +
        'and the rate keeps climbing faster than the boundaries are coming.';
    } else {
      tag = phase;
      l1 = need + ' to win, ' + left + ' balls left.';
      l2 = 'Plenty of runway — the model has Mavericks at ' + pct(p) + '%. ' +
        'Nothing here is decided, which is exactly why the next hour is skippable.';
    }
    return { tag: tag, line1: l1, line2: l2 };
  }

  global.LOOKUP = {
    TARGET: TARGET, WIN_SCORE: WIN_SCORE, TOTAL_BALLS: TOTAL_BALLS,
    OVERS: OVERS, build: build, pWin: pWin, tension: tension,
    horizonStats: horizonStats, read: read, statusFor: statusFor, pct: pct
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
