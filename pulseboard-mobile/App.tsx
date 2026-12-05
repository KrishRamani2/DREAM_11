import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import BoardScreen from './src/screens/BoardScreen';
import FavoriteTeamScreen from './src/screens/FavoriteTeamScreen';
import { DEFAULT_MATCH_ID, MATCHES } from './src/lib/demoMatch';
import { C, R } from './src/theme';

type Startup =
  | { kind: 'loading' }
  | { kind: 'welcome' }
  | { kind: 'board'; favoriteTeam: string; matchId: string }
  | { kind: 'error' };

export default function App() {
  const [startup, setStartup] = useState<Startup>({ kind: 'loading' });

  const loadStartup = useCallback(async () => {
    setStartup({ kind: 'loading' });
    try {
      const values = await AsyncStorage.multiGet(['pb:favouriteTeam', 'pb:match']);
      const favoriteTeam = values[0]?.[1]?.trim();
      const savedMatchId = values[1]?.[1];
      if (!favoriteTeam) {
        setStartup({ kind: 'welcome' });
        return;
      }

      const matchId = MATCHES.find((match) => match.id === savedMatchId)?.id ?? DEFAULT_MATCH_ID;
      setStartup({ kind: 'board', favoriteTeam, matchId });
    } catch {
      setStartup({ kind: 'error' });
    }
  }, []);

  useEffect(() => {
    void loadStartup();
  }, [loadStartup]);

  const completeWelcome = async (favoriteTeam: string, matchId: string) => {
    await AsyncStorage.multiSet([
      ['pb:favouriteTeam', favoriteTeam],
      ['pb:match', matchId],
    ]);
    setStartup({ kind: 'board', favoriteTeam, matchId });
  };

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {startup.kind === 'loading' && (
        <View style={styles.center}>
          <Text style={styles.brand}>PULSEBOARD</Text>
          <Text style={styles.status}>GETTING THINGS READY</Text>
        </View>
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
          <Text style={styles.error}>
            Could not load your saved team and match. Check storage access and try again.
          </Text>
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
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    backgroundColor: C.bg,
    gap: 12,
  },
  brand: { fontSize: 13, fontWeight: '900', letterSpacing: 2, color: C.ink },
  status: { fontSize: 9, fontWeight: '800', letterSpacing: 1.2, color: C.muted },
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
