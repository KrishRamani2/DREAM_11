import { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useChase } from '../hooks/useChase';
import Header from '../components/Header';
import MatchPicker from '../components/MatchPicker';
import ToneTabs from '../components/ToneTabs';
import Hero from '../components/Hero';
import StatTiles from '../components/StatTiles';
import ReadCard from '../components/ReadCard';
import WhyPanel from '../components/WhyPanel';
import BottomBar from '../components/BottomBar';
import ChatbotFab from '../components/ChatbotFab';
import ChatbotSheet from './ChatbotSheet';
import FavoriteTeamScreen from './FavoriteTeamScreen';
import { BallStrip, PressureChart } from '../components/Charts';
import { B, C, R, numeric } from '../theme';

export default function BoardScreen({
  favoriteTeam,
  initialMatchId,
}: {
  favoriteTeam: string;
  initialMatchId: string;
}) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const chase = useChase(initialMatchId);
  const [why, setWhy] = useState(false);
  const [chat, setChat] = useState(false);
  const [settings, setSettings] = useState(false);
  const [savedFavoriteTeam, setSavedFavoriteTeam] = useState(favoriteTeam);

  const pageW = Math.max(280, Math.min(width, 620) - 32);
  const innerW = pageW - 32;
  const cycleSpeed = () =>
    chase.setSpeed(chase.speed === 1 ? 2 : chase.speed === 2 ? 4 : 1);
  const saveSettings = async (team: string, matchId: string) => {
    await AsyncStorage.multiSet([
      ['pb:favouriteTeam', team],
      ['pb:match', matchId],
    ]);
    setSavedFavoriteTeam(team);
    if (matchId !== chase.match.id) chase.pickMatch(matchId);
    setSettings(false);
  };

  return (
    <View
      style={[
        styles.screen,
        { paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right },
      ]}
    >
      <Header
        playing={chase.playing}
        scheduled={Boolean(chase.match.scheduled)}
        settingsOpen={settings}
        onSettings={() => setSettings(true)}
      />

      <Modal
        visible={settings}
        animationType="slide"
        onRequestClose={() => setSettings(false)}
        statusBarTranslucent
      >
        <FavoriteTeamScreen
          key={`${settings}-${savedFavoriteTeam}`}
          initialTeam={savedFavoriteTeam}
          initialMatchId={chase.match.id}
          onCancel={() => setSettings(false)}
          onComplete={saveSettings}
        />
      </Modal>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 96 }}
      >
        <View style={{ width: pageW, alignSelf: 'center', gap: 10 }}>
          <MatchPicker
            match={chase.match}
            matches={chase.matches}
            onPick={chase.pickMatch}
          />

          {chase.match.scheduled && (
            <View style={styles.demoNotice}>
              <MaterialCommunityIcons name="information-outline" size={14} color={C.blue} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.demoNoticeTitle}>SIMULATED T20 METER</Text>
                <Text style={styles.demoNoticeText}>
                  {chase.match.scheduled.series} · {chase.match.scheduled.startDate}. This
                  scripted chase is not the scheduled match’s live score.
                </Text>
              </View>
            </View>
          )}

          <ToneTabs tone={chase.tone} onTone={chase.setTone} />

          <Hero
            width={innerW}
            match={chase.match}
            snapshot={chase.snapshot}
            read={chase.read}
            delta={chase.delta}
          />

          <StatTiles width={pageW} read={chase.read} snapshot={chase.snapshot} />

          <ReadCard insight={chase.insight} tone={chase.tone} />

          {why && <WhyPanel read={chase.read} />}

          <View style={styles.card}>
            <View style={styles.head}>
              <Text style={styles.eyebrow}>PRESSURE, BALL BY BALL</Text>
              <Pressable
                onPress={() => setWhy((value) => !value)}
                accessibilityRole="button"
                accessibilityLabel={why ? 'Hide pressure explanation' : 'Explain pressure score'}
                style={styles.whyToggle}
              >
                <MaterialCommunityIcons
                  name={why ? 'chevron-up' : 'help-circle-outline'}
                  size={13}
                  color={C.blue}
                />
                <Text style={styles.whyText}>{why ? 'HIDE' : 'WHY?'}</Text>
              </Pressable>
              <View style={{ flex: 1 }} />
              <Text style={[styles.meta, numeric]}>PEAK {chase.peak}</Text>
            </View>
            <View style={{ marginTop: 10 }}>
              <PressureChart points={chase.snapshot.history} width={innerW} />
            </View>
            <View style={styles.axis}>
              <Text style={styles.axisText}>over 1</Text>
              <Text style={styles.axisText}>over 20</Text>
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.head}>
              <Text style={styles.eyebrow}>THIS OVER</Text>
              <View style={{ flex: 1 }} />
              <Text style={[styles.meta, numeric]}>
                {chase.inProgress ? `${chase.currentOverRuns} runs` : 'over break'}
              </Text>
              <Pressable
                onPress={cycleSpeed}
                accessibilityRole="button"
                accessibilityLabel={`Playback speed ${chase.speed} times`}
                style={styles.speed}
              >
                <Text style={[styles.speedText, numeric]}>{chase.speed}×</Text>
              </Pressable>
            </View>

            <View style={{ marginTop: 10 }}>
              <BallStrip balls={chase.currentOverBalls} />
            </View>

            <View style={styles.wicketRow}>
              <Text style={styles.wicketLabel}>BATTING</Text>
              {Array.from({ length: 10 }).map((_, i) => (
                <View
                  key={i}
                  style={[
                    styles.wicketBar,
                    i < chase.read.wicketsLeft ? styles.wicketOn : styles.wicketOff,
                  ]}
                />
              ))}
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.head}>
              <Text style={styles.eyebrow}>LATEST</Text>
              <View style={{ flex: 1 }} />
              <Text style={[styles.meta, numeric]}>BALL {chase.snapshot.balls}</Text>
            </View>

            <View style={{ marginTop: 8, gap: 7 }}>
              {chase.recent.length === 0 && (
                <Text style={styles.empty}>No balls bowled yet.</Text>
              )}
              {chase.recent.map((b) => {
                const on = b.wicket || b.runs >= 4;
                return (
                  <View key={b.id} style={styles.ballRow}>
                    <Text style={[styles.overLabel, numeric]}>{b.label}</Text>
                    <View style={[styles.miniBall, on && styles.miniBallOn]}>
                      <Text style={[styles.miniText, numeric, on && { color: C.white }]}>
                        {b.wicket ? 'W' : b.runs}
                      </Text>
                    </View>
                    <Text style={styles.ballText} numberOfLines={1}>
                      {b.text}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      </ScrollView>

      <BottomBar
        playing={chase.playing}
        atEnd={chase.atEnd}
        onPlayPause={chase.playPause}
        onNextOver={chase.nextOver}
        bottomInset={insets.bottom}
      />

      <ChatbotFab onPress={() => setChat(true)} bottom={insets.bottom + 84} />

      <ChatbotSheet
        key={chase.match.id}
        visible={chat}
        onClose={() => setChat(false)}
        context={{
          read: chase.read,
          snapshot: chase.snapshot,
          insight: chase.insight,
          tone: chase.tone,
          match: chase.match,
          favoriteTeam: savedFavoriteTeam,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  card: {
    borderWidth: B.card,
    borderColor: C.line,
    borderRadius: R.card,
    backgroundColor: C.white,
    padding: 14,
  },
  demoNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderWidth: 1,
    borderColor: C.hair,
    borderRadius: R.tile,
    backgroundColor: C.paper,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  demoNoticeTitle: { fontSize: 8, fontWeight: '900', letterSpacing: 1, color: C.ink },
  demoNoticeText: { fontSize: 9.5, lineHeight: 13, color: C.muted },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  eyebrow: { fontSize: 9.5, fontWeight: '800', letterSpacing: 1.5, color: C.ink },
  whyToggle: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  whyText: { fontSize: 8, fontWeight: '800', color: C.blue },
  meta: { fontSize: 10, fontWeight: '700', color: C.muted },
  axis: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 5 },
  axisText: { fontSize: 9, color: C.faint },
  speed: {
    borderWidth: 1.2,
    borderColor: C.line,
    borderRadius: R.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  speedText: { fontSize: 9.5, fontWeight: '800', color: C.ink },
  wicketRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 12 },
  wicketLabel: {
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 1,
    color: C.muted,
    marginRight: 3,
  },
  wicketBar: { width: 5, height: 13, borderRadius: 3 },
  wicketOn: { backgroundColor: C.ink },
  wicketOff: { backgroundColor: C.hair },
  empty: { fontSize: 11.5, color: C.muted },
  ballRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  overLabel: { width: 30, fontSize: 10.5, color: C.faint, fontWeight: '600' },
  miniBall: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.2,
    borderColor: C.line,
    backgroundColor: C.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniBallOn: { backgroundColor: C.ink },
  miniText: { fontSize: 10, fontWeight: '800', color: C.ink },
  ballText: { flex: 1, fontSize: 11.5, color: C.body },
});
