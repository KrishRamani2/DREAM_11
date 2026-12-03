import { Pressable, StyleSheet, View } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { C } from '../theme';

/** Floating launcher for the PulseBot chat, parked above the bottom bar. */
export default function ChatbotFab({
  onPress,
  bottom,
}: {
  onPress: () => void;
  bottom: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Open PulseBot chat"
      style={({ pressed }) => [styles.fab, { bottom }, pressed && styles.pressed]}
    >
      <View style={styles.ring} />
      <MaterialCommunityIcons name="message-text-outline" size={22} color={C.white} />
      <View style={styles.dot} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 18,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: C.ink,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  ring: {
    position: 'absolute',
    top: -4,
    left: -4,
    right: -4,
    bottom: -4,
    borderRadius: 32,
    borderWidth: 1.2,
    borderColor: C.ink,
    opacity: 0.14,
  },
  dot: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: C.white,
    borderWidth: 1.5,
    borderColor: C.ink,
  },
  pressed: { opacity: 0.85 },
});
