import fs from 'fs';
import vm from 'vm';

const code = fs.readFileSync(new URL('./engine.js', import.meta.url), 'utf8');
const ctx = { console, Math, Float32Array };
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(code, ctx);

const L = ctx.LOOKUP;
const m = L.build();

let bad = 0;
const sum = m.balls.reduce((a, b) => a + b.runs, 0);
if (m.finalRuns !== 188) { console.log('FAIL runs', m.finalRuns); bad++; }
if (m.finalWkts !== 5) { console.log('FAIL wkts', m.finalWkts); bad++; }
if (m.balls.length !== 120) { console.log('FAIL balls', m.balls.length); bad++; }
if (sum !== 188) { console.log('FAIL token sum', sum); bad++; }

console.log('final:', m.finalRuns + '/' + m.finalWkts, 'in', m.balls.length, 'balls');
let line = '';
for (let i = 0; i < 20; i++) {
  const bi = Math.min((i + 1) * 6 - 1, m.balls.length - 1);
  const b = m.balls[bi];
  const maxT = Math.max(...m.balls.slice(i * 6, i * 6 + 6).map(x => x.tension));
  const minT = Math.min(...m.balls.slice(i * 6, i * 6 + 6).map(x => x.tension));
  const hs = L.horizonStats(b.runsAfter, b.wktsAfter, b.idx, 18);
  console.log(
    (i + 1) + ' ov',
    String(b.runsAfter).padStart(3) + '/' + b.wktsAfter,
    'need', String(188 - b.runsAfter).padStart(3),
    'p=' + String(L.pct(b.pAfter)).padStart(3) + '%',
    'tension ' + String(minT).padStart(2) + '-' + String(maxT).padStart(2),
    '| 3ov: E=' + hs.meanAbs.toFixed(2) + ' p10=' + hs.pSwing10.toFixed(2)
  );
}

const bands = { now: 0, half: 0, ear: 0, away: 0 };
m.balls.forEach(b => bands[b.status.key]++);
console.log('\nbands (pre-ball tension):', bands);
console.log('clutch balls:', m.clutch.length, m.clutch.map(b => b.overLabel + ':' + b.tension + '/' + b.absSwing.toFixed(2)).join(' '));
console.log('longest dead stretch:', m.dead.length, m.dead.length ? m.dead[0].overLabel + '→' + m.dead[m.dead.length - 1].overLabel : '');
console.log('saved:', Math.round(m.watchedSeconds / 60) + 'min watched of', Math.round(m.totalSeconds / 60) + 'min');
console.log('\nbatters:', m.batters.map(b => b.name.split(' ')[1] + ' ' + b.runs + '(' + b.balls + ')' + (b.out ? '' : '*')).join(', '));
console.log('bowlers:', Object.entries(m.bowlers).map(([n, f]) => n.split(' ')[1] + ' ' + f.balls / 6 + '-' + f.runs + '-' + f.wkts).join(', '));

// sample reads
[10, 60, 84, 102, 114, 119].forEach(i => {
  const b = m.balls[i];
  const r = L.read({ runs: b.runsAfter, wkts: b.wktsAfter, balls: b.idx, p: b.pAfter, strikerBefore: b.strikerBefore }, b);
  console.log('\n[' + b.overLabel + '] ' + r.tag + ' | ' + r.line1 + ' ' + r.line2);
});

if (bad) { console.log('\nFAILURES:', bad); process.exit(1); }
console.log('\nOK');
