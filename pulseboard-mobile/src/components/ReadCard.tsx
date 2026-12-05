import { StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { Insight } from '../lib/insights';
import type { Tone } from '../lib/pressure';
import { B, C, R } from '../theme';

const TONE: Record<Tone, string> = {
  calm: 'THE ANALYST',
  nervous: 'THE FAN',
  hype: 'THE COMMENTATOR',
};

const TONE_COLOR: Record<Tone, { color: string; wash: string }> = {
  calm: { color: C.calm, wash: C.calmSoft },
  nervous: { color: C.nervous, wash: C.nervousSoft },
  hype: { color: C.hype, wash: C.hypeSoft },
};

export default function ReadCard({
  insight,
  tone,
}: {
  insight: Insight;
  tone: Tone;
}) {
  const accent = TONE_COLOR[tone];

  return (
    <View style={styles.card}>
      <View style={styles.decor} pointerEvents="none">
        <View style={[styles.stripe, { top: 44, right: -60 }]} />
        <View style={[styles.stripe, { top: 84, right: -84 }]} />
        <View style={[styles.stripe, { top: 124, right: -108 }]} />
      </View>

      <View style={styles.head}>
        <View style={styles.icon}>
          <MaterialCommunityIcons name="message-outline" size={15} color={accent.color} />
        </View>
        <Text style={styles.eyebrow}>THE READ</Text>
        <View style={{ flex: 1 }} />
        <View style={[styles.chip, { borderColor: accent.color, backgroundColor: accent.wash }]}>
          <MaterialCommunityIcons name="microphone-outline" size={11} color={accent.color} />
          <Text style={[styles.chipText, { color: accent.color }]}>{TONE[tone]}</Text>
        </View>
      </View>

      <Text style={styles.headline}>{insight.headline}</Text>
      <Text style={styles.body}>{insight.body}</Text>

      <View style={styles.tipRow}>
        <MaterialCommunityIcons name="lightbulb-outline" size={13} color={C.muted} />
        <Text style={styles.tip}>{insight.tip}</Text>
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
    overflow: 'hidden',
  },
  decor: { position: 'absolute', top: 0, right: 0, bottom: 0, width: 200 },
  stripe: {
    position: 'absolute',
    width: 220,
    height: 22,
    backgroundColor: C.hairSoft,
    transform: [{ rotate: '-38deg' }],
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  icon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: C.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 1.7, color: C.ink },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1.2,
    borderColor: C.line,
    borderRadius: R.pill,
    paddingHorizontal: 9,
    paddingVertical: 5,
    backgroundColor: C.white,
  },
  chipText: { fontSize: 8.4, fontWeight: '800', letterSpacing: 0.9, color: C.ink },
  headline: {
    marginTop: 12,
    fontSize: 25,
    fontWeight: '900',
    letterSpacing: -0.9,
    lineHeight: 29,
    color: C.ink,
  },
  body: { marginTop: 8, fontSize: 13.2, lineHeight: 19.5, color: C.body },
  tipRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 7, marginTop: 12 },
  tip: { flex: 1, fontSize: 11, lineHeight: 16, color: C.muted },
});
