import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { Breakdown, Read } from '../lib/pressure';
import { BAND } from '../lib/bands';
import { B, C, R, numeric } from '../theme';

interface Part {
  key: keyof Breakdown;
  name: string;
  max: number;
  note: string;
}

export default function WhyPanel({ read }: { read: Read }) {
  const [open, setOpen] = useState(true);

  const parts: Part[] = [
    { key: 'ask', name: 'The ask', max: 22, note: `${read.rrr.toFixed(1)} an over vs a par 7.0` },
    {
      key: 'endgame',
      name: 'Endgame',
      max: 42,
      note:
        read.ballsLeft > 42
          ? `${read.ballsLeft - 42} balls until the last seven overs`
          : `${read.ballsLeft} balls left in the chase`,
    },
    { key: 'resources', name: 'Wickets', max: 14, note: `${read.wicketsLeft} in hand` },
    { key: 'momentum', name: 'Form', max: 8, note: `last 3 overs: ${read.recentRR.toFixed(1)} an over` },
    { key: 'clock', name: 'Clock', max: 14, note: `${read.ballsLeft} balls left` },
  ];

  return (
    <View style={styles.card}>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={styles.head}
      >
        <Text style={[styles.title, numeric]}>WHY {read.pressure}?</Text>
        <Text style={styles.sub}>five parts, weighted to 100</Text>
        <View style={{ flex: 1 }} />
        <MaterialCommunityIcons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={C.ink}
        />
      </Pressable>

      {open && (
        <View style={{ marginTop: 12, gap: 11 }}>
          {parts.map((p) => {
            const pts = read.breakdown[p.key];
            return (
              <View key={p.key}>
                <View style={styles.row}>
                  <Text style={styles.name}>{p.name}</Text>
                  <View style={{ flex: 1 }} />
                  <Text style={[styles.points, numeric]}>
                    {pts.toFixed(1)} / {p.max} pts
                  </Text>
                </View>
                <Text style={styles.note}>{p.note}</Text>
                <View style={styles.track}>
                  <View
                    style={[
                      styles.fill,
                      {
                        width: `${Math.max(0, Math.min(1, pts / p.max)) * 100}%`,
                        backgroundColor: BAND[read.band].color,
                      },
                    ]}
                  />
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: B.card,
    borderColor: C.line,
    borderRadius: R.card,
    backgroundColor: C.paper,
    padding: 14,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 12, fontWeight: '900', letterSpacing: 1, color: C.ink },
  sub: { fontSize: 9.5, color: C.muted, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'baseline' },
  name: { fontSize: 11.5, fontWeight: '800', color: C.ink },
  points: { fontSize: 10, fontWeight: '700', color: C.inkSoft },
  note: { fontSize: 9.5, color: C.muted, marginTop: 2 },
  track: {
    marginTop: 5,
    height: 4,
    borderRadius: 2,
    backgroundColor: C.hair,
    overflow: 'hidden',
  },
  fill: { height: 4, borderRadius: 2, backgroundColor: C.ink },
});
