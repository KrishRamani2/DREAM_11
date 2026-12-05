import { useCallback, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import INTRO_GIF from '../../assets/intro.gif';
import { C } from '../theme';

const INTRO_DURATION_MS = 3000;

export default function IntroScreen({
  onComplete,
  onError,
}: {
  onComplete: () => void;
  onError: () => void;
}) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const didDisplay = useRef(false);

  const handleDisplay = useCallback(() => {
    if (didDisplay.current) return;
    didDisplay.current = true;
    timer.current = setTimeout(onComplete, INTRO_DURATION_MS);
  }, [onComplete]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return (
    <View style={styles.screen}>
      <Image
        source={INTRO_GIF}
        contentFit="cover"
        autoplay
        transition={250}
        onDisplay={handleDisplay}
        onError={onError}
        accessibilityLabel="Cricket stadium intro"
        style={styles.image}
      />
      <View pointerEvents="none" style={styles.tint} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.ink, overflow: 'hidden' },
  image: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  tint: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15,23,42,0.08)',
  },
});
