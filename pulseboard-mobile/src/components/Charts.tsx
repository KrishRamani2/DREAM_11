import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { bandFor, TOTAL_BALLS, type BallEvent, type HistoryPoint } from '../lib/pressure';
import { BAND } from '../lib/bands';
import { C, numeric } from '../theme';

const H = 104;

export function PressureChart({
  points,
  width,
}: {
  points: HistoryPoint[];
  width: number;
}) {
  const pts = points.length ? points : [{ balls: 0, pressure: 0 }];
  const x = (balls: number) => (Math.min(TOTAL_BALLS, balls) / TOTAL_BALLS) * width;
  const y = (p: number) => H - (Math.max(0, Math.min(100, p)) / 100) * H;

  const line = pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.balls).toFixed(1)} ${y(p.pressure).toFixed(1)}`)
    .join(' ');
  const last = pts[pts.length - 1];
  const area = `${line} L${x(last.balls).toFixed(1)} ${H} L0 ${H} Z`;
  const accent = BAND[bandFor(last.pressure)].color;

  return (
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
      <Line x1={x(36)} y1={0} x2={x(36)} y2={H} stroke={C.hairSoft} strokeWidth={1} />
      <Line x1={x(90)} y1={0} x2={x(90)} y2={H} stroke={C.hairSoft} strokeWidth={1} />
      <Path d={area} fill={accent} opacity={0.1} />
      <Path
        d={line}
        fill="none"
        stroke={accent}
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <Circle cx={x(last.balls)} cy={y(last.pressure)} r={4.5} fill={C.white} />
      <Circle cx={x(last.balls)} cy={y(last.pressure)} r={3} fill={accent} />
    </Svg>
  );
}

export function BallStrip({ balls }: { balls: BallEvent[] }) {
  if (!balls.length) {
    return <Text style={styles.empty}>Over complete — next over not started.</Text>;
  }
  return (
    <View style={styles.strip}>
      {balls.map((b) => {
        const big = b.wicket || b.runs >= 4;
        return (
          <View key={b.id} style={[styles.ball, big && styles.ballOn]}>
            <Text style={[styles.ballText, numeric, big && { color: C.white }]}>
              {b.wicket ? 'W' : b.runs}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: 11.5, color: C.muted, paddingVertical: 6 },
  strip: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  ball: {
    width: 30,
    height: 30,
    borderRadius: 9,
    borderWidth: 1.2,
    borderColor: C.line,
    backgroundColor: C.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ballOn: { backgroundColor: C.ink },
  ballText: { fontSize: 11.5, fontWeight: '800', color: C.ink },
});
