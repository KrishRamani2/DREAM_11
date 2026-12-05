import { Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { C, R } from '../theme';

export default function Header({
  playing,
  scheduled,
  settingsOpen,
  onSettings,
}: {
  playing: boolean;
  scheduled: boolean;
  settingsOpen: boolean;
  onSettings: () => void;
}) {
  return (
    <View style={styles.wrap}>
      <View style={styles.brand}>
        <View style={styles.mark}>
          <Text style={styles.markText}>P</Text>
        </View>
        <Text style={styles.word}>PULSEBOARD</Text>
      </View>

      <View style={styles.right}>
        <View style={styles.status}>
          <View
            style={[
              styles.dot,
              !playing && !scheduled && { backgroundColor: C.faint },
            ]}
          />
          <Text style={styles.statusText}>
            {scheduled ? 'DEMO' : playing ? 'LIVE' : 'PAUSED'}
          </Text>
        </View>

        <Pressable
          onPress={onSettings}
          accessibilityRole="button"
          accessibilityLabel="Settings"
          style={({ pressed }) => [
            styles.gear,
            settingsOpen && styles.gearOn,
            pressed && { opacity: 0.7 },
          ]}
        >
          <MaterialCommunityIcons
            name="cog-outline"
            size={19}
            color={settingsOpen ? C.white : C.ink}
          />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 10,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mark: {
    width: 26,
    height: 26,
    borderRadius: 7,
    backgroundColor: C.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markText: {
    color: C.white,
    fontSize: 17,
    fontWeight: '900',
    fontStyle: 'italic',
    marginTop: -1,
  },
  word: {
    fontSize: 19,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: 1.6,
    color: C.ink,
  },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.2,
    borderColor: C.line,
    borderRadius: R.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.calm },
  statusText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: C.ink,
  },
  gear: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1.2,
    borderColor: C.line,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.white,
  },
  gearOn: { backgroundColor: C.ink },
});
