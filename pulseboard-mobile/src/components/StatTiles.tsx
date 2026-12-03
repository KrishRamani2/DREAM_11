import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { Read, Snapshot } from '../lib/pressure';
import { B, C, R, numeric } from '../theme';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

const GAP = 10;
const GRAPH_W = 48;
const GRAPH_H = 26;

function Spark({ values }: { values: number[] }) {
  const pts = values.length > 1 ? values : [values[0] ?? 0, values[0] ?? 0];
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const span = max - min || 1;
  const step = GRAPH_W / (pts.length - 1);
  const d = pts
    .map((v, i) => {
      const x = i * step;
      const y = GRAPH_H - 3 - ((v - min) / span) * (GRAPH_H - 6);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <Svg width={GRAPH_W} height={GRAPH_H}>
      <Path d={d} fill="none" stroke={C.ink} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function Bars({ values }: { values: number[] }) {
  const data = values.length ? values : [0, 0, 0, 0, 0, 0];
  const max = Math.max(...data, 1);
  const bw = 5;
  const gap = 3;
  return (
    <Svg width={GRAPH_W} height={GRAPH_H}>
      {data.map((v, i) => {
        const h = Math.max(3, (v / max) * (GRAPH_H - 2));
        return (
          <Rect
            key={i}
            x={i * (bw + gap)}
            y={GRAPH_H - h}
            width={bw}
            height={h}
            rx={1.5}
            fill={C.ink}
          />
        );
      })}
    </Svg>
  );
}

function WicketDots({ left }: { left: number }) {
  return (
    <View style={styles.dots}>
      {Array.from({ length: left }).map((_, i) => (
        <View key={i} style={styles.dot} />
      ))}
    </View>
  );
}

function Slope({ up }: { up: boolean }) {
  return (
    <Svg width={GRAPH_W} height={GRAPH_H}>
      <Line
        x1={2}
        y1={up ? GRAPH_H - 4 : 4}
        x2={GRAPH_W - 5}
        y2={up ? 4 : GRAPH_H - 4}
        stroke={C.ink}
        strokeWidth={1.4}
        strokeDasharray="3 3"
      />
      <Circle cx={GRAPH_W - 4} cy={up ? 4 : GRAPH_H - 4} r={3} fill={C.ink} />
    </Svg>
  );
}

function Tile({
  width,
  icon,
  label,
  value,
  unit,
  note,
  graphic,
}: {
  width: number;
  icon: IconName;
  label: string;
  value: string;
  unit?: string;
  note?: string;
  graphic: React.ReactNode;
}) {
  return (
    <View style={[styles.tile, { width }]}>
      <View style={styles.head}>
        <View style={styles.icon}>
          <MaterialCommunityIcons name={icon} size={15} color={C.ink} />
        </View>
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
      </View>

      <View style={styles.body}>
        <View style={{ flex: 1 }}>
          <View style={styles.valueRow}>
            <Text style={[styles.value, numeric]}>{value}</Text>
            {unit ? <Text style={styles.unit}>{unit}</Text> : null}
          </View>
          {note ? (
            <View style={styles.noteRow}>
              <Text style={styles.note}>{note}</Text>
              {note === 'on track' ? (
                <MaterialCommunityIcons name="check-circle" size={11} color={C.ink} />
              ) : null}
            </View>
          ) : null}
        </View>
        {graphic}
      </View>
    </View>
  );
}

export default function StatTiles({
  width,
  read,
  snapshot,
}: {
  width: number;
  read: Read;
  snapshot: Snapshot;
}) {
  const tileW = (width - GAP) / 2;
  const last6 = snapshot.overs.slice(-6).map((o) => o.runs);
  const avg6 = last6.length
    ? last6.reduce((a, b) => a + b, 0) / last6.length
    : read.recentRR;
  const spark = [...snapshot.overs.slice(-7).map((o) => o.rrr), read.rrr];
  const onTrack = read.projected >= snapshot.target;

  return (
    <View style={styles.grid}>
      <Tile
        width={tileW}
        icon="target"
        label="REQUIRED RATE"
        value={read.rrr.toFixed(1)}
        unit="rpo"
        graphic={<Spark values={spark} />}
      />
      <Tile
        width={tileW}
        icon="timer-outline"
        label="LAST 6 OVERS"
        value={avg6.toFixed(1)}
        unit="rpo"
        graphic={<Bars values={last6} />}
      />
      <Tile
        width={tileW}
        icon="cricket"
        label="WICKETS LEFT"
        value={String(read.wicketsLeft)}
        graphic={<WicketDots left={Math.min(10, read.wicketsLeft)} />}
      />
      <Tile
        width={tileW}
        icon="trending-up"
        label="PROJECTED"
        value={String(read.projected)}
        note={onTrack ? 'on track' : `${Math.max(0, snapshot.target - read.projected)} short`}
        graphic={<Slope up={onTrack} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  tile: {
    borderWidth: B.card,
    borderColor: C.line,
    borderRadius: R.tile,
    backgroundColor: C.white,
    paddingHorizontal: 11,
    paddingVertical: 11,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  icon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: C.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    flexShrink: 1,
    fontSize: 8.6,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: C.ink,
  },
  body: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, marginTop: 8 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 3 },
  value: { fontSize: 26, fontWeight: '900', letterSpacing: -1.2, color: C.ink },
  unit: { fontSize: 10, fontWeight: '700', color: C.inkSoft },
  noteRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 1 },
  note: { fontSize: 9.5, fontWeight: '600', color: C.muted },
  dots: {
    width: GRAPH_W,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 3,
    paddingBottom: 4,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.ink },
});
