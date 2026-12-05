import { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { SUGGESTIONS, type BotContext } from '../lib/bot';
import type { AssistantStatus, BotTurn, ChatCard, ChatSource } from '../lib/chatTypes';
import { askPulseBot, assistantStatus, introTurn } from '../lib/orchestrator';
import ChatCardView from '../components/ChatCards';
import { B, C, R } from '../theme';

interface Msg {
  id: string;
  from: 'bot' | 'you';
  text: string;
  cards?: ChatCard[];
  sources?: ChatSource[];
  note?: string;
  error?: string;
}

const paragraphRequest =
  /\b(?:in|as|write|give|answer|respond|reply)\s+(?:a\s+)?(?:short\s+)?(?:paragraph|para)\b|\b(?:paragraph|para)\s+form\b|\bprose\b|\bwithout\s+(?:using\s+)?(?:bullet|point)s?\b/i;

function formatReply(text: string, question: string): string {
  const providerNeutral = text
    .replace(/\bTavily\b/gi, 'web search')
    .replace(/\bGroq\b/gi, 'assistant');
  const lines = providerNeutral
    .split(/\n+/)
    .map((line) => line.trim().replace(/^(?:[-*•·]|\d+[.)])\s*/, ''))
    .filter(Boolean);

  return paragraphRequest.test(question)
    ? lines.join(' ')
    : lines.map((line) => `• ${line}`).join('\n');
}

function visibleNote(note?: string): string | undefined {
  if (!note || /\b(?:guardrail|dialog rail|off-topic|cricket definition)\b/i.test(note)) {
    return undefined;
  }
  return note.replace(/\bTavily\b/gi, 'web search').replace(/\bGroq\b/gi, 'assistant');
}

export default function ChatbotSheet({
  visible,
  onClose,
  context,
}: {
  visible: boolean;
  onClose: () => void;
  context: BotContext;
}) {
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<Msg>>(null);
  const nextId = useRef(1);
  const reqId = useRef(0);
  const animationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // The board ticks forward while the sheet is open; answers must read the
  // freshest board, not the one captured when the sheet was opened.
  const live = useRef(context);
  live.current = context;

  const [draft, setDraft] = useState('');
  const [inputHeight, setInputHeight] = useState(44);
  const [typing, setTyping] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [status, setStatus] = useState<AssistantStatus>({ kind: 'loading' });

  useEffect(() => {
    if (!visible) {
      setTyping(false);
      setThinking(false);
      return;
    }
    setMessages((prev) =>
      prev.length
        ? prev
        : [{ id: 'm0', from: 'bot', ...introTurn(live.current) }],
    );

    // The fallback note comes from the backend's health.
    let alive = true;
    setStatus({ kind: 'loading' });
    assistantStatus().then((next) => {
      if (alive) setStatus(next);
    });

    const timer = setTimeout(() => listRef.current?.scrollToEnd({ animated: false }), 80);
    return () => {
      alive = false;
      clearTimeout(timer);
      if (animationTimer.current) clearTimeout(animationTimer.current);
      animationTimer.current = null;
      reqId.current += 1;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  useEffect(() => {
    if (status.kind !== 'down') return;
    setMessages((prev) =>
      prev.length === 1 && prev[0].id === 'm0'
        ? [{ ...prev[0], note: 'backend offline · answering from the board on this device' }]
        : prev,
    );
  }, [status]);

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || typing) return;

    const history = messages.map((m) => ({ from: m.from, text: m.text }));
    setMessages((prev) => [...prev, { id: `u${nextId.current++}`, from: 'you', text }]);
    setDraft('');
    setInputHeight(44);
    setTyping(true);
    setThinking(true);

    const ticket = ++reqId.current;
    let animating = false;
    try {
      let turn: BotTurn;
      try {
        turn = await askPulseBot({ text, history, ctx: live.current });
      } catch (err) {
        turn = {
          text: 'I lost that one. The board is still live — ask me again.',
          cards: [],
          sources: [],
          engine: 'local',
          error: err instanceof Error ? err.message : String(err),
        };
      }
      if (ticket !== reqId.current) return;

      const answer = formatReply(turn.text, text);
      const id = `b${nextId.current++}`;
      setMessages((prev) => [
        ...prev,
        {
          id,
          from: 'bot',
          text: '',
          cards: turn.cards,
          sources: turn.sources,
          note: visibleNote(turn.note),
          error: turn.error,
        },
      ]);
      setThinking(false);

      const words = answer.match(/\S+\s*/g) ?? [];
      let shown = 0;
      const revealNextWord = () => {
        if (ticket !== reqId.current) return;
        shown += 1;
        setMessages((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, text: words.slice(0, shown).join('') } : item,
          ),
        );
        if (shown < words.length) {
          animationTimer.current = setTimeout(revealNextWord, 32);
        } else {
          animationTimer.current = null;
          setTyping(false);
        }
      };

      if (words.length) {
        animating = true;
        revealNextWord();
      } else {
        setTyping(false);
      }
    } finally {
      if (ticket === reqId.current) {
        setThinking(false);
        if (!animating) setTyping(false);
      }
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
      transparent={false}
    >
      <View style={[styles.sheet, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <View style={styles.mark}>
            <Text style={styles.markText}>P</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>PULSEBOT</Text>
            <View style={styles.statusRow}>
              <View style={styles.dot} />
              <Text style={styles.status}>
                {context.match.scheduled
                  ? 'CRICKET ONLY · SIMULATED METER'
                  : 'CRICKET ONLY · GUARDRAILED'}
              </Text>
            </View>
          </View>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close chat"
            style={({ pressed }) => [styles.close, pressed && { opacity: 0.7 }]}
          >
            <MaterialCommunityIcons name="close" size={18} color={C.ink} />
          </Pressable>
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={
            Platform.OS === 'ios'
              ? 'padding'
              : Platform.OS === 'android'
                ? 'height'
                : undefined
          }
          keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top + 8 : 0}
        >
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(m) => m.id}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
            renderItem={({ item }) => {
              const mine = item.from === 'you';
              return (
                <View style={[styles.row, mine && styles.rowMine]}>
                  {!mine && (
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>P</Text>
                    </View>
                  )}
                  <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleBot]}>
                    <Text style={[styles.bubbleText, mine && styles.bubbleTextMine]}>
                      {item.text}
                    </Text>

                    {item.cards?.map((card, i) => (
                      <ChatCardView key={`${card.kind}-${i}`} card={card} />
                    ))}

                    {!!item.sources?.length && (
                      <View style={styles.sources}>
                        <View style={styles.sourceHead}>
                          <MaterialCommunityIcons name="web" size={11} color={C.muted} />
                          <Text style={styles.sourceLabel}>WEB</Text>
                        </View>
                        {item.sources.map((source) => (
                          <Pressable
                            key={source.url}
                            onPress={() => Linking.openURL(source.url).catch(() => {})}
                            accessibilityRole="link"
                            style={({ pressed }) => [styles.sourceRow, pressed && { opacity: 0.6 }]}
                          >
                            <Text style={styles.sourceText} numberOfLines={1}>
                              {source.title}
                            </Text>
                            <MaterialCommunityIcons
                              name="arrow-top-right"
                              size={11}
                              color={C.muted}
                            />
                          </Pressable>
                        ))}
                      </View>
                    )}

                    {(item.note || item.error) && (
                      <View style={styles.noteRow}>
                        <MaterialCommunityIcons
                          name={item.error ? 'cloud-off-outline' : 'shield-check-outline'}
                          size={11}
                          color={C.faint}
                        />
                        <Text style={styles.note} numberOfLines={2}>
                          {item.error
                            ? 'live assistant unavailable · using the on-device cricket reader'
                            : (item.note ?? '')
                                .replace(/\bTavily\b/gi, 'web search')
                                .replace(/\bGroq\b/gi, 'assistant')}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              );
            }}
            ListFooterComponent={
              thinking ? (
                <View style={styles.row}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>P</Text>
                  </View>
                  <View style={[styles.bubble, styles.bubbleBot]}>
                    <Text style={styles.typing}>checking cricket…</Text>
                  </View>
                </View>
              ) : undefined
            }
          />

          <View style={styles.suggestions}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.chips}
            >
              {SUGGESTIONS.map((s) => (
                <Pressable
                  key={s}
                  onPress={() => send(s)}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.chip, pressed && { opacity: 0.7 }]}
                >
                  <Text style={styles.chipText}>{s}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          <View style={[styles.composer, { paddingBottom: insets.bottom + 10 }]}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              onContentSizeChange={(event) => {
                const contentHeight = event.nativeEvent.contentSize.height;
                setInputHeight(Math.min(120, Math.max(44, contentHeight + 22)));
              }}
              onSubmitEditing={() => send(draft)}
              onKeyPress={(e) => {
                // react-native-web does not always turn Enter into onSubmitEditing.
                if (Platform.OS === 'web' && e.nativeEvent.key === 'Enter') send(draft);
              }}
              placeholder="Ask about cricket, India teams or this chase"
              placeholderTextColor={C.faint}
              returnKeyType="send"
              multiline
              scrollEnabled={inputHeight >= 120}
              style={[styles.input, { height: inputHeight }]}
              accessibilityLabel="Message PulseBot"
            />
            <Pressable
              onPress={() => send(draft)}
              accessibilityRole="button"
              accessibilityLabel="Send"
              style={({ pressed }) => [
                styles.send,
                !draft.trim() && styles.sendOff,
                pressed && { opacity: 0.85 },
              ]}
            >
              <MaterialCommunityIcons name="arrow-up" size={18} color={C.white} />
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: C.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 12,
    paddingTop: 8,
    borderBottomWidth: 1,
    borderBottomColor: C.hair,
  },
  mark: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: C.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markText: {
    color: C.white,
    fontSize: 18,
    fontWeight: '900',
    fontStyle: 'italic',
    marginTop: -1,
  },
  title: { fontSize: 15, fontWeight: '900', letterSpacing: 1.4, color: C.ink },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: C.calm },
  status: { fontSize: 7.8, fontWeight: '800', letterSpacing: 0.9, color: C.muted },
  close: {
    width: 34,
    height: 34,
    borderRadius: 11,
    borderWidth: 1.2,
    borderColor: C.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: { padding: 16, gap: 12, paddingBottom: 20 },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  rowMine: { justifyContent: 'flex-end' },
  avatar: {
    width: 22,
    height: 22,
    borderRadius: 7,
    backgroundColor: C.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  avatarText: { color: C.white, fontSize: 11, fontWeight: '900', fontStyle: 'italic' },
  bubble: { maxWidth: '86%', paddingHorizontal: 13, paddingVertical: 10 },
  bubbleBot: {
    borderWidth: 1.2,
    borderColor: C.line,
    borderRadius: 16,
    borderBottomLeftRadius: 5,
    backgroundColor: C.white,
  },
  bubbleMine: { borderRadius: 16, borderBottomRightRadius: 5, backgroundColor: C.ink },
  bubbleText: { fontSize: 13.2, lineHeight: 19.5, color: C.ink },
  bubbleTextMine: { color: C.white },
  typing: { fontSize: 12, color: C.muted, fontStyle: 'italic' },
  sources: {
    marginTop: 10,
    borderTopWidth: B.hair,
    borderTopColor: C.hair,
    paddingTop: 8,
    gap: 4,
  },
  sourceHead: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sourceLabel: { fontSize: 7.6, fontWeight: '800', letterSpacing: 1, color: C.muted },
  sourceRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sourceText: { flexShrink: 1, fontSize: 10.5, color: C.blue, textDecorationLine: 'underline' },
  noteRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 9 },
  note: { flex: 1, fontSize: 8.6, color: C.faint, letterSpacing: 0.2 },
  suggestions: { borderTopWidth: 1, borderTopColor: C.hair, paddingVertical: 10 },
  chips: { paddingHorizontal: 14, gap: 7 },
  chip: {
    borderWidth: 1.2,
    borderColor: C.line,
    borderRadius: R.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: C.white,
  },
  chipText: { fontSize: 11.5, fontWeight: '700', color: C.ink },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 2,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderWidth: B.card,
    borderColor: C.line,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 11,
    fontSize: 13.5,
    lineHeight: 19,
    color: C.ink,
    backgroundColor: C.white,
    textAlignVertical: 'top',
  },
  send: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: C.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendOff: { opacity: 0.35 },
});
