import { Image, StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import STADIUM_BG from '../../assets/stadium-pitch.png';
import type { Match } from '../lib/demoMatch';
import type { Read, Snapshot } from '../lib/pressure';
import { BAND } from '../lib/bands';
import Gauge from './Gauge';
import { B, C, R, numeric } from '../theme';

export default function Hero({
  width,
  match,
  snapshot,
  read,
  delta,
}: {
  width: number;
  match: Match;
  snapshot: Snapshot;
  read: Read;
  delta: number;
}) {
  const progress = Math.max(0, Math.min(1, snapshot.runs / Math.max(1, snapshot.target)));
  const accent = BAND[read.band].color;
  const overs = `${Math.floor(snapshot.balls / 6)}.${snapshot.balls % 6}`;
  const deltaText =
    delta === 0
      ? 'steady over the last six balls'
      : `${delta > 0 ? '+' : ''}${delta} in the last six balls`;

  return (
    <View style={styles.card}>
      <View style={styles.photo} pointerEvents="none">
        <Image
          source={STADIUM_BG}
          style={{ width: '100%', height: '100%' }}
          resizeMode="stretch"
        />
      </View>

      <View style={styles.scoreRow}>
        <View style={{ flex: 1 }}>
          <View style={styles.metaRow}>
            <MaterialCommunityIcons name="trophy-outline" size={12} color={C.ink} />
            <Text style={styles.meta}>
              {match.scheduled
                ? `${match.scheduled.format.toUpperCase()} · SCRIPTED DEMO`
                : `${match.chase.toUpperCase()} · CHASING ${match.target}`}
            </Text>
          </View>

          <View style={styles.scoreLine}>
            <Text style={[styles.score, numeric]}>
              {snapshot.runs}/{snapshot.wickets}
            </Text>
            <Text style={[styles.overs, numeric]}>({overs})</Text>
          </View>

          <View style={styles.track}>
            <View
              style={[
                styles.trackFill,
                { width: `${progress * 100}%`, backgroundColor: accent },
              ]}
            />
          </View>
        </View>

        <View style={{ alignItems: 'flex-end' }}>
          <View style={styles.metaRow}>
            <MaterialCommunityIcons name="crown-outline" size={12} color={C.ink} />
            <Text style={styles.meta}>{match.defend.toUpperCase()}</Text>
          </View>
          <Text style={[styles.opp, numeric]}>{match.opponentScore}</Text>
        </View>
      </View>

      <View style={styles.gaugeWrap}>
        <Gauge width={width * 0.74} value={read.pressure} band={read.band} />
      </View>

      <View style={styles.verdictRow}>
        <MaterialCommunityIcons name="flag-checkered" size={15} color={accent} />
        <Text style={styles.verdict}>{read.verdict}</Text>
      </View>

      <View style={styles.chipRow}>
        <View style={styles.chip}>
          <MaterialCommunityIcons name="cog-outline" size={11} color={C.ink} />
          <Text style={[styles.chipText, numeric]}>
            {read.runsNeeded} off {read.ballsLeft}
          </Text>
          <View style={styles.chipDivider} />
          <Text style={[styles.chipText, numeric]}>{deltaText}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: B.card,
    borderColor: C.line,
    borderRadius: R.card,
    backgroundColor: C.white,
    padding: 16,
    paddingBottom: 20,
    minHeight: 420,
    overflow: 'hidden',
  },
  photo: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  scoreRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  meta: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 1.1,
    color: C.ink,
  },
  scoreLine: { flexDirection: 'row', alignItems: 'flex-end', gap: 5, marginTop: 2 },
  score: { fontSize: 46, fontWeight: '900', letterSpacing: -2.4, color: C.ink },
  overs: { fontSize: 15, fontWeight: '700', color: C.inkSoft, marginBottom: 7 },
  track: {
    marginTop: 4,
    height: 3,
    borderRadius: 2,
    backgroundColor: C.hair,
    width: '62%',
    overflow: 'hidden',
  },
  trackFill: { height: 3, borderRadius: 2, backgroundColor: C.calm },
  opp: { marginTop: 2, fontSize: 15, fontWeight: '900', color: C.ink, letterSpacing: -0.3 },
  gaugeWrap: { alignItems: 'center', marginTop: 2 },
  verdictRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    alignSelf: 'center',
    backgroundColor: C.white,
    borderRadius: R.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
    marginTop: 6,
  },
  verdict: { fontSize: 15, fontWeight: '900', color: C.ink, letterSpacing: -0.2 },
  chipRow: { alignItems: 'center', marginTop: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.2,
    borderColor: C.line,
    borderRadius: R.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: C.white,
  },
  chipText: { fontSize: 10, fontWeight: '700', color: C.ink },
  chipDivider: { width: 1, height: 11, backgroundColor: C.hair },
});
