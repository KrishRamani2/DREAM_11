import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { matchTitle, type Match } from '../lib/demoMatch';
import { B, C, R, numeric } from '../theme';

export default function MatchPicker({
  match,
  matches,
  onPick,
}: {
  match: Match;
  matches: Match[];
  onPick: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="Change match"
        style={({ pressed }) => [styles.bar, pressed && { opacity: 0.75 }]}
      >
        <View style={styles.icon}>
          <MaterialCommunityIcons name="cricket" size={13} color={C.white} />
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>FIXTURE</Text>
          <Text style={styles.name} numberOfLines={1}>
            {matchTitle(match)}
          </Text>
        </View>

        <View style={styles.change}>
          <Text style={styles.changeText}>CHANGE</Text>
          <MaterialCommunityIcons name="chevron-down" size={13} color={C.ink} />
        </View>
      </Pressable>

      <Modal visible={open} transparent animationType="none" onRequestClose={close}>
        <View style={styles.wrap}>
          <Pressable
            style={styles.backdrop}
            onPress={close}
            accessibilityRole="button"
            accessibilityLabel="Close match list"
          />

          <View style={styles.sheet}>
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>CHOOSE THE CHASE</Text>
              <Pressable
                onPress={close}
                accessibilityRole="button"
                accessibilityLabel="Close match list"
                style={({ pressed }) => [styles.close, pressed && { opacity: 0.6 }]}
              >
                <MaterialCommunityIcons name="close" size={17} color={C.ink} />
              </Pressable>
            </View>

            <Text style={styles.sheetNote}>
              Every fixture is a scripted chase, replayed ball by ball. The meter, the
              assistant and the charts follow whichever one you pick.
            </Text>

            {matches.map((m) => {
              const active = m.id === match.id;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => {
                    onPick(m.id);
                    close();
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={({ pressed }) => [
                    styles.row,
                    active && styles.rowOn,
                    pressed && { opacity: 0.75 },
                  ]}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.rowTitle}>{matchTitle(m)}</Text>
                    <Text style={[styles.rowMeta, numeric]}>
                      {m.defend.toUpperCase()} {m.opponentScore} · CHASE {m.target}
                    </Text>
                    <Text style={styles.rowVenue}>{m.venue}</Text>
                  </View>

                  {active ? (
                    <MaterialCommunityIcons name="check-circle" size={18} color={C.ink} />
                  ) : (
                    <MaterialCommunityIcons name="circle-outline" size={18} color={C.faint} />
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: B.card,
    borderColor: C.line,
    borderRadius: R.tile,
    backgroundColor: C.white,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  icon: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: C.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: { fontSize: 8, fontWeight: '800', letterSpacing: 1.3, color: C.muted },
  name: { fontSize: 13.5, fontWeight: '900', color: C.ink, letterSpacing: -0.2 },
  change: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderWidth: 1.2,
    borderColor: C.line,
    borderRadius: R.pill,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  changeText: { fontSize: 7.6, fontWeight: '800', letterSpacing: 0.9, color: C.ink },

  wrap: { flex: 1, justifyContent: 'flex-end' },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(10,10,10,0.35)',
  },
  sheet: {
    backgroundColor: C.bg,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: B.card,
    borderColor: C.line,
    padding: 16,
    paddingBottom: 26,
    gap: 8,
  },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sheetTitle: { flex: 1, fontSize: 10, fontWeight: '800', letterSpacing: 1.4, color: C.ink },
  close: {
    width: 30,
    height: 30,
    borderRadius: 10,
    borderWidth: 1.2,
    borderColor: C.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetNote: { fontSize: 11, lineHeight: 16, color: C.muted, marginBottom: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.2,
    borderColor: C.line,
    borderRadius: R.tile,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: C.white,
  },
  rowOn: { backgroundColor: C.hairSoft },
  rowTitle: { fontSize: 13, fontWeight: '900', color: C.ink },
  rowMeta: { fontSize: 8.6, fontWeight: '800', letterSpacing: 0.8, color: C.muted },
  rowVenue: { fontSize: 9.5, color: C.faint },
});
