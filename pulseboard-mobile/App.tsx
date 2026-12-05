import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import BoardScreen from './src/screens/BoardScreen';
import FavoriteTeamScreen from './src/screens/FavoriteTeamScreen';
import IntroScreen from './src/screens/IntroScreen';
import { DEFAULT_MATCH_ID, MATCHES } from './src/lib/demoMatch';
import { C, R } from './src/theme';

type Startup =
  | { kind: 'loading' }
  | { kind: 'intro' }
  | { kind: 'welcome' }
  | { kind: 'board'; favoriteTeam: string; matchId: string }
  | { kind: 'error'; message: string };

export default function App() {
  const [startup, setStartup] = useState<Startup>({ kind: 'loading' });

  const loadStartup = useCallback(async () => {
    setStartup({ kind: 'loading' });
    try {
      const values = await AsyncStorage.multiGet([
        'pb:favouriteTeam',
        'pb:match',
        'pb:introShown',
      ]);
      const favoriteTeam = values[0]?.[1]?.trim();
      const savedMatchId = values[1]?.[1];
      if (!favoriteTeam) {
        setStartup(values[2]?.[1] === 'true' ? { kind: 'welcome' } : { kind: 'intro' });
        return;
      }

      const matchId = MATCHES.find((match) => match.id === savedMatchId)?.id ?? DEFAULT_MATCH_ID;
      setStartup({ kind: 'board', favoriteTeam, matchId });
    } catch {
      setStartup({
        kind: 'error',
        message: 'Could not load your saved app setup. Check storage access and try again.',
      });
    }
  }, []);

  useEffect(() => {
    void loadStartup();
  }, [loadStartup]);

  const completeIntro = useCallback(async () => {
    try {
      await AsyncStorage.setItem('pb:introShown', 'true');
      setStartup({ kind: 'welcome' });
    } catch {
      setStartup({
        kind: 'error',
        message: 'Could not save your intro progress. Check storage access and try again.',
      });
    }
  }, []);

  const failIntro = useCallback(() => {
    setStartup({
      kind: 'error',
      message: 'Could not load the intro animation. Check the intro asset and try again.',
    });
  }, []);

  const completeWelcome = async (favoriteTeam: string, matchId: string) => {
    await AsyncStorage.multiSet([
      ['pb:favouriteTeam', favoriteTeam],
      ['pb:match', matchId],
    ]);
    setStartup({ kind: 'board', favoriteTeam, matchId });
  };

  return (
    <SafeAreaProvider>
      <StatusBar style={startup.kind === 'intro' ? 'light' : 'dark'} />
      {startup.kind === 'loading' && <View style={styles.loading} />}
      {startup.kind === 'intro' && (
        <IntroScreen onComplete={completeIntro} onError={failIntro} />
      )}
      {startup.kind === 'welcome' && <FavoriteTeamScreen onComplete={completeWelcome} />}
      {startup.kind === 'board' && (
        <BoardScreen
          favoriteTeam={startup.favoriteTeam}
          initialMatchId={startup.matchId}
        />
      )}
      {startup.kind === 'error' && (
        <View style={styles.center}>
          <Text style={styles.brand}>PULSEBOARD</Text>
          <Text style={styles.error}>{startup.message}</Text>
          <Pressable
            onPress={() => void loadStartup()}
            accessibilityRole="button"
            style={styles.retry}
          >
            <Text style={styles.retryText}>TRY AGAIN</Text>
          </Pressable>
        </View>
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, backgroundColor: C.bg },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    backgroundColor: C.bg,
    gap: 12,
  },
  brand: { fontSize: 13, fontWeight: '900', letterSpacing: 2, color: C.ink },
  error: { maxWidth: 340, textAlign: 'center', fontSize: 13, lineHeight: 19, color: C.body },
  retry: {
    borderWidth: 1.4,
    borderColor: C.line,
    borderRadius: R.pill,
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  retryText: { fontSize: 9, fontWeight: '900', letterSpacing: 1, color: C.ink },
});
