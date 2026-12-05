import { Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { Tone } from '../lib/pressure';
import { C, R } from '../theme';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

const ITEMS: { key: Tone; icon: IconName; label: string }[] = [
  { key: 'calm', icon: 'chart-bar', label: 'Calm' },
  { key: 'nervous', icon: 'brain', label: 'Nervous' },
  { key: 'hype', icon: 'flash', label: 'Hype' },
];

const ACCENT: Record<Tone, string> = {
  calm: C.calm,
  nervous: C.nervous,
  hype: C.hype,
};

export default function ToneTabs({
  tone,
  onTone,
}: {
  tone: Tone;
  onTone: (t: Tone) => void;
}) {
  return (
    <View style={styles.bar}>
      {ITEMS.map(({ key, icon, label }) => {
        const on = tone === key;
        return (
          <Pressable
            key={key}
            onPress={() => onTone(key)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            style={({ pressed }) => [
              styles.item,
              on && { backgroundColor: ACCENT[key] },
              pressed && { opacity: 0.85 },
            ]}
          >
            <MaterialCommunityIcons name={icon} size={16} color={on ? C.white : C.ink} />
            <Text style={[styles.text, on && styles.textOn]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.3,
    borderColor: C.line,
    borderRadius: R.pill,
    padding: 4,
    backgroundColor: C.white,
    gap: 2,
  },
  item: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: R.pill,
  },
  text: { fontSize: 13, fontWeight: '700', color: C.ink, letterSpacing: -0.1 },
  textOn: { color: C.white, fontWeight: '800' },
});
