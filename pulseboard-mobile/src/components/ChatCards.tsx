import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import type { ChatCard } from '../lib/chatTypes';
import { bandFor, TOTAL_BALLS } from '../lib/pressure';
import { BAND } from '../lib/bands';
import { B, C, R, numeric } from '../theme';

/**
 * Visual blocks the assistant can attach to a reply. Everything is drawn from
 * the live snapshot, in the same visual language as the board, so a chart
 * inside the chat can never contradict the meter on the screen behind it.
 */
export default function ChatCardView({ card }: { card: ChatCard }) {
  const [width, setWidth] = useState(0);
  const w = Math.max(0, width - 24);

  return (
    <View
      style={styles.card}
      onLayout={(e) => {
        const next = Math.round(e.nativeEvent.layout.width);
        if (next !== width) setWidth(next);
      }}
    >
      {card.kind === 'pressure' && <PressureBlock card={card} width={w} />}
      {card.kind === 'overs' && <OversBlock card={card} width={w} />}
      {card.kind === 'stats' && <StatsBlock card={card} />}
      {card.kind === 'breakdown' && <BreakdownBlock card={card} />}
    </View>
  );
}

const H = 76;

function PressureBlock({
  card,
  width,
}: {
  card: Extract<ChatCard, { kind: 'pressure' }>;
  width: number;
}) {
  const pts = card.history.length ? card.history : [{ balls: 0, pressure: 0 }];
  const x = (balls: number) => (Math.min(TOTAL_BALLS, balls) / TOTAL_BALLS) * width;
  const y = (p: number) => H - (Math.max(0, Math.min(100, p)) / 100) * H;

  const line = pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.balls).toFixed(1)} ${y(p.pressure).toFixed(1)}`)
    .join(' ');
  const last = pts[pts.length - 1];
  const area = `${line} L${x(last.balls).toFixed(1)} ${H} L0 ${H} Z`;
  const accent = BAND[bandFor(card.pressure)].color;

  return (
    <View>
      <View style={styles.head}>
        <Text style={styles.eyebrow}>PRESSURE</Text>
        <View style={{ flex: 1 }} />
        <Text style={[styles.meta, numeric]}>PEAK {card.peak}</Text>
        <Text style={[styles.now, numeric]}>{card.pressure}/100</Text>
      </View>

      {width > 0 && (
        <View style={{ marginTop: 8 }}>
          <Svg width={width} height={H}>
            <Line x1={0} y1={y(0)} x2={width} y2={y(0)} stroke={C.hair} strokeWidth={1} />
            <Line
              x1={0}
              y1={y(65)}
              x2={width}
              y2={y(65)}
              stroke={C.line}
              strokeWidth={1}
              strokeDasharray="4 4"
            />
            <Path d={area} fill={accent} opacity={0.1} />
            <Path
              d={line}
              fill="none"
              stroke={accent}
              strokeWidth={1.8}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <Circle cx={x(last.balls)} cy={y(last.pressure)} r={3.6} fill={C.white} />
            <Circle cx={x(last.balls)} cy={y(last.pressure)} r={2.4} fill={accent} />
          </Svg>
        </View>
      )}

      <View style={styles.axis}>
        <Text style={styles.axisText}>over 1</Text>
        <Text style={styles.axisText}>over 20</Text>
      </View>
    </View>
  );
}

function OversBlock({
  card,
  width,
}: {
  card: Extract<ChatCard, { kind: 'overs' }>;
  width: number;
}) {
  const overs = card.overs;
  const gap = 3;
  const bar = overs.length ? Math.max(3, (width - gap * (overs.length - 1)) / overs.length) : 0;
  const top = Math.max(10, ...overs.map((o) => o.runs));
  const height = 58;

  return (
    <View>
      <View style={styles.head}>
        <Text style={styles.eyebrow}>RUNS PER OVER</Text>
        <View style={{ flex: 1 }} />
        <Text style={[styles.meta, numeric]}>{overs.length} OV</Text>
      </View>

      {width > 0 && overs.length > 0 && (
        <View style={{ marginTop: 10 }}>
          <Svg width={width} height={height}>
            {overs.map((o, i) => {
              const h = Math.max(2, (o.runs / top) * (height - 6));
              const big = o.runs >= 10;
              return (
                <Rect
                  key={o.over}
                  x={i * (bar + gap)}
                  y={height - h}
                  width={bar}
                  height={h}
                  rx={2}
                  fill={big ? C.ink : C.ink}
                  opacity={big ? 1 : 0.22}
                />
              );
            })}
          </Svg>
        </View>
      )}

      <View style={styles.axis}>
        <Text style={styles.axisText}>ov {overs[0]?.over ?? '—'}</Text>
        <Text style={styles.axisText}>ov {overs[overs.length - 1]?.over ?? '—'}</Text>
      </View>
    </View>
  );
}

function StatsBlock({ card }: { card: Extract<ChatCard, { kind: 'stats' }> }) {
  return (
    <View>
      <Text style={styles.eyebrow}>MATCH STATS</Text>
      <View style={styles.grid}>
        {card.rows.map((row) => (
          <View key={row.label} style={styles.cell}>
            <Text style={styles.cellLabel}>{row.label.toUpperCase()}</Text>
            <Text style={[styles.cellValue, numeric]}>{row.value}</Text>
            {row.note ? <Text style={styles.cellNote}>{row.note}</Text> : null}
          </View>
        ))}
      </View>
    </View>
  );
}

function BreakdownBlock({ card }: { card: Extract<ChatCard, { kind: 'breakdown' }> }) {
  return (
    <View>
      <View style={styles.head}>
        <Text style={styles.eyebrow}>WHY THE NUMBER</Text>
        <View style={{ flex: 1 }} />
        <Text style={styles.meta}>OF 100</Text>
      </View>
      <View style={{ marginTop: 9, gap: 8 }}>
        {card.parts.map((part) => {
          const pct = Math.max(0, Math.min(1, part.points / part.max));
          return (
            <View key={part.label}>
              <View style={styles.partHead}>
                <Text style={styles.partLabel}>{part.label}</Text>
                <Text style={[styles.partPoints, numeric]}>
                  {part.points.toFixed(1)} / {part.max}
                </Text>
              </View>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${pct * 100}%` }]} />
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 10,
    borderWidth: 1.2,
    borderColor: C.line,
    borderRadius: R.tile - 6,
    backgroundColor: C.white,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  eyebrow: { fontSize: 8.6, fontWeight: '800', letterSpacing: 1.3, color: C.ink },
  meta: { fontSize: 8.6, fontWeight: '700', letterSpacing: 0.6, color: C.muted },
  now: { fontSize: 11, fontWeight: '900', color: C.ink },
  axis: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  axisText: { fontSize: 8, color: C.faint },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 },
  cell: {
    width: '33.33%',
    paddingVertical: 7,
    paddingRight: 6,
  },
  cellLabel: { fontSize: 7.6, fontWeight: '800', letterSpacing: 0.9, color: C.faint },
  cellValue: { marginTop: 2, fontSize: 17, fontWeight: '900', letterSpacing: -0.6, color: C.ink },
  cellNote: { fontSize: 8.4, color: C.muted },
  partHead: { flexDirection: 'row', alignItems: 'baseline' },
  partLabel: { flex: 1, fontSize: 10.5, fontWeight: '700', color: C.ink },
  partPoints: { fontSize: 9.5, fontWeight: '700', color: C.muted },
  track: {
    marginTop: 4,
    height: 5,
    borderRadius: 3,
    backgroundColor: C.hair,
    overflow: 'hidden',
  },
  fill: { height: 5, borderRadius: 3, backgroundColor: C.ink },
  divider: { height: B.hair, backgroundColor: C.hair },
});
