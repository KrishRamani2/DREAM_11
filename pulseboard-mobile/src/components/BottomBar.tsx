import { Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { C, R } from '../theme';

export default function BottomBar({
  playing,
  atEnd,
  onPlayPause,
  onNextOver,
  bottomInset,
}: {
  playing: boolean;
  atEnd: boolean;
  onPlayPause: () => void;
  onNextOver: () => void;
  bottomInset: number;
}) {
  const primary = atEnd ? 'Replay' : playing ? 'Pause' : 'Play';
  const icon = atEnd ? 'restart' : playing ? 'pause' : 'play';

  return (
    <View style={[styles.bar, { paddingBottom: bottomInset + 10 }]}>
      <Pressable
        onPress={onPlayPause}
        accessibilityRole="button"
        accessibilityLabel={primary}
        style={({ pressed }) => [styles.primary, pressed && { opacity: 0.85 }]}
      >
        <MaterialCommunityIcons name={icon} size={16} color={C.white} />
        <Text style={styles.primaryText}>{primary}</Text>
      </Pressable>

      <Pressable
        onPress={onNextOver}
        accessibilityRole="button"
        style={({ pressed }) => [styles.ghost, pressed && { opacity: 0.7 }]}
      >
        <MaterialCommunityIcons name="skip-next" size={16} color={C.ink} />
        <Text style={styles.ghostText}>Next Over</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    gap: 9,
    paddingHorizontal: 16,
    paddingTop: 10,
    backgroundColor: C.bg,
    borderTopWidth: 1,
    borderTopColor: C.hair,
  },
  primary: {
    flex: 1.15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: C.ink,
    borderRadius: R.pill,
    paddingVertical: 14,
  },
  primaryText: { color: C.white, fontSize: 13.5, fontWeight: '800' },
  ghost: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderWidth: 1.3,
    borderColor: C.line,
    borderRadius: R.pill,
    paddingVertical: 14,
    backgroundColor: C.white,
  },
  ghostText: { color: C.ink, fontSize: 13.5, fontWeight: '800' },
});
