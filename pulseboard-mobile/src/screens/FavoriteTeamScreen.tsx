import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DEFAULT_MATCH_ID, nextScheduledMatchForTeam } from '../lib/demoMatch';
import { C, R } from '../theme';

export default function FavoriteTeamScreen({
  onComplete,
  initialTeam = '',
  initialMatchId,
  onCancel,
}: {
  onComplete: (favoriteTeam: string, matchId: string) => Promise<void>;
  initialTeam?: string;
  initialMatchId?: string;
  onCancel?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [team, setTeam] = useState(initialTeam);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const cleanTeam = team.trim();
  const fixture = cleanTeam ? nextScheduledMatchForTeam(cleanTeam) : undefined;

  const submit = async () => {
    if (!cleanTeam) {
      setError('Enter your favourite cricket team to continue.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onComplete(cleanTeam, initialMatchId ?? fixture?.id ?? DEFAULT_MATCH_ID);
    } catch {
      setError('Could not save your favourite team. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.content}>
        {onCancel && (
          <View style={styles.editHeader}>
            <Text style={styles.eyebrow}>SETTINGS</Text>
            <Pressable
              onPress={onCancel}
              accessibilityRole="button"
              accessibilityLabel="Close settings"
              style={styles.close}
            >
              <MaterialCommunityIcons name="close" size={18} color={C.ink} />
            </Pressable>
          </View>
        )}
        <View style={styles.mark}>
          <Text style={styles.markText}>P</Text>
        </View>
        {!onCancel && <Text style={styles.eyebrow}>BEFORE THE FIRST OVER</Text>}
        <Text style={styles.title}>
          {onCancel ? 'Change your favourite cricket team' : 'What’s your favourite cricket team?'}
        </Text>
        <Text style={styles.description}>
          {onCancel
            ? 'Your saved team will be updated. You can change the match, tone and playback speed on the board.'
            : 'We’ll start with its next published fixture when one is available. The pressure meter is a scripted demo, never a live score.'}
        </Text>

        <TextInput
          value={team}
          onChangeText={(value) => {
            setTeam(value);
            setError('');
          }}
          onSubmitEditing={() => void submit()}
          placeholder="e.g. India, India Women, Australia"
          placeholderTextColor={C.faint}
          maxLength={60}
          returnKeyType="done"
          style={styles.input}
          accessibilityLabel="Favourite cricket team"
        />

        {onCancel ? (
          <Text style={styles.fixtureNote}>
            Your current match stays selected. Use the calendar on the board to change it.
          </Text>
        ) : fixture ? (
          <Text style={styles.fixtureNote}>
            Next published fixture: {fixture.scheduled?.title} · {fixture.scheduled?.startDate}.
            Its scripted demo meter will open.
          </Text>
        ) : cleanTeam ? (
          <Text style={styles.fixtureNote}>
            No upcoming fixture for this team in the published Dec 2026–Jan 2027 calendar. We’ll
            open a demo chase instead.
          </Text>
        ) : (
          <Text style={styles.fixtureNote}>You can change matches any time in the calendar.</Text>
        )}

        {!!error && <Text style={styles.error}>{error}</Text>}

        <Pressable
          onPress={() => void submit()}
          disabled={saving}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.button,
            (pressed || saving) && { opacity: 0.65 },
          ]}
        >
          <Text style={styles.buttonText}>
            {saving ? 'SAVING…' : onCancel ? 'SAVE CHANGES' : 'CONTINUE'}
          </Text>
        </Pressable>
      </View>
      <Text style={styles.footer}>PULSEBOARD · CRICKET PRESSURE, MADE CLEAR</Text>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: C.bg,
    paddingHorizontal: 24,
  },
  content: { width: '100%', maxWidth: 440, alignSelf: 'center', gap: 14 },
  editHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  close: {
    width: 34,
    height: 34,
    borderRadius: 11,
    borderWidth: 1.2,
    borderColor: C.line,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.white,
  },
  mark: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: C.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  markText: { color: C.white, fontSize: 24, fontWeight: '900', fontStyle: 'italic' },
  eyebrow: { fontSize: 9, fontWeight: '900', letterSpacing: 1.6, color: C.muted },
  title: { maxWidth: 390, fontSize: 30, lineHeight: 36, fontWeight: '900', color: C.ink },
  description: { fontSize: 13, lineHeight: 19, color: C.body },
  input: {
    borderWidth: 1.4,
    borderColor: C.line,
    borderRadius: R.tile,
    backgroundColor: C.white,
    paddingHorizontal: 15,
    paddingVertical: 14,
    fontSize: 15,
    color: C.ink,
    marginTop: 6,
  },
  fixtureNote: { fontSize: 11, lineHeight: 16, color: C.muted },
  error: { fontSize: 11, lineHeight: 15, color: C.hypeDeep },
  button: {
    alignItems: 'center',
    backgroundColor: C.ink,
    borderRadius: R.pill,
    paddingVertical: 15,
    marginTop: 4,
  },
  buttonText: { fontSize: 10, fontWeight: '900', letterSpacing: 1.2, color: C.white },
  footer: {
    position: 'absolute',
    bottom: 14,
    alignSelf: 'center',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1,
    color: C.faint,
  },
});
