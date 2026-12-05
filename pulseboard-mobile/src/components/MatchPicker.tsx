import { useMemo, useState } from 'react';
import { Alert, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { entriesOnDate, type CalendarEntry } from '../lib/schedule';
import { matchTitle, type Match } from '../lib/demoMatch';
import { B, C, R, numeric } from '../theme';

const MONTHS = [
  { year: 2026, month: 11, label: 'DECEMBER 2026' },
  { year: 2027, month: 0, label: 'JANUARY 2027' },
];

const dateKey = (year: number, month: number, day: number) =>
  `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

function initialCalendarDate() {
  const now = new Date();
  const key = dateKey(now.getFullYear(), now.getMonth(), now.getDate());
  return key >= '2026-12-01' && key <= '2027-01-31' ? key : '2026-12-01';
}

function dateLabel(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
}

function eventTitle(entry: CalendarEntry) {
  return entry.title;
}

export default function MatchPicker({
  match,
  matches,
  onPick,
}: {
  match: Match;
  matches: Match[];
  onPick: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(initialCalendarDate);
  const [showDemos, setShowDemos] = useState(false);
  const close = () => setOpen(false);
  const openCalendar = () => {
    setSelectedDate(match.scheduled?.startDate ?? initialCalendarDate());
    setOpen(true);
  };

  const [year, month] = selectedDate.split('-').map(Number);
  const monthIndex = MONTHS.findIndex((value) => value.year === year && value.month === month - 1);
  const safeMonthIndex = monthIndex < 0 ? 0 : monthIndex;
  const currentMonth = MONTHS[safeMonthIndex];
  const firstWeekday = new Date(Date.UTC(currentMonth.year, currentMonth.month, 1)).getUTCDay();
  const dayCount = new Date(Date.UTC(currentMonth.year, currentMonth.month + 1, 0)).getUTCDate();
  const days = useMemo(
    () => Array.from({ length: firstWeekday + dayCount }, (_, index) => {
      const day = index - firstWeekday + 1;
      return day > 0 ? day : null;
    }),
    [dayCount, firstWeekday],
  );
  const selectedEntries = entriesOnDate(selectedDate);
  const demoMatches = matches.filter((item) => !item.scheduled);

  const moveMonth = (nextIndex: number) => {
    const next = MONTHS[nextIndex];
    if (!next) return;
    setSelectedDate(dateKey(next.year, next.month, 1));
  };

  const selectFixture = (entry: CalendarEntry) => {
    if (entry.kind !== 'fixture') return;
    onPick(entry.id);
    close();
  };

  return (
    <>
      <Pressable
        onPress={openCalendar}
        accessibilityRole="button"
        accessibilityLabel="Open match calendar"
        style={({ pressed }) => [styles.bar, pressed && { opacity: 0.75 }]}
      >
        <View style={styles.icon}>
          <MaterialCommunityIcons name="cricket" size={13} color={C.white} />
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>
            {match.scheduled ? 'SCHEDULED MATCH · DEMO METER' : 'DEMO FIXTURE'}
          </Text>
          <Text style={styles.name} numberOfLines={1}>
            {matchTitle(match)}
          </Text>
        </View>

        <View style={styles.change}>
          <Text style={styles.changeText}>CALENDAR</Text>
          <MaterialCommunityIcons name="calendar-month-outline" size={13} color={C.blue} />
        </View>
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
        <View style={styles.wrap}>
          <Pressable
            style={styles.backdrop}
            onPress={close}
            accessibilityRole="button"
            accessibilityLabel="Close match calendar"
          />

          <View style={styles.sheet}>
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>INDIA CRICKET CALENDAR</Text>
              <Pressable
                onPress={close}
                accessibilityRole="button"
                accessibilityLabel="Close match calendar"
                style={({ pressed }) => [styles.close, pressed && { opacity: 0.6 }]}
              >
                <MaterialCommunityIcons name="close" size={17} color={C.ink} />
              </Pressable>
            </View>

            <Text style={styles.sheetNote}>
              Published international and domestic dates for Dec 2026–Jan 2027. Selecting a
              fixture loads a clearly labelled scripted T20 demo meter, not a live score.
            </Text>

            <View style={styles.monthBar}>
              <Pressable
                onPress={() => moveMonth(safeMonthIndex - 1)}
                disabled={safeMonthIndex === 0}
                accessibilityRole="button"
                accessibilityLabel="Previous month"
                style={[styles.monthArrow, safeMonthIndex === 0 && styles.disabled]}
              >
                <MaterialCommunityIcons name="chevron-left" size={18} color={C.blue} />
              </Pressable>
              <Text style={styles.monthTitle}>{currentMonth.label}</Text>
              <Pressable
                onPress={() => moveMonth(safeMonthIndex + 1)}
                disabled={safeMonthIndex === MONTHS.length - 1}
                accessibilityRole="button"
                accessibilityLabel="Next month"
                style={[styles.monthArrow, safeMonthIndex === MONTHS.length - 1 && styles.disabled]}
              >
                <MaterialCommunityIcons name="chevron-right" size={18} color={C.blue} />
              </Pressable>
            </View>

            <View style={styles.weekdays}>
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
                <Text key={`${day}-${index}`} style={styles.weekday}>
                  {day}
                </Text>
              ))}
            </View>

            <View style={styles.calendar}>
              {days.map((day, index) => {
                if (!day) return <View key={`blank-${index}`} style={styles.dayCell} />;
                const date = dateKey(currentMonth.year, currentMonth.month, day);
                const dayEntries = entriesOnDate(date);
                const hasFixture = dayEntries.some((entry) => entry.kind === 'fixture');
                const hasWindow = dayEntries.some((entry) => entry.kind === 'tournament');
                const selected = date === selectedDate;
                return (
                  <Pressable
                    key={date}
                    onPress={() => setSelectedDate(date)}
                    accessibilityRole="button"
                    accessibilityLabel={`${dateLabel(date)}${dayEntries.length ? `, ${dayEntries.length} cricket events` : ''}`}
                    accessibilityState={{ selected }}
                    style={styles.dayCell}
                  >
                    <View style={[styles.dayButton, selected && styles.daySelected]}>
                      <Text style={[styles.dayText, selected && styles.dayTextSelected]}>{day}</Text>
                      <View style={styles.dots}>
                        {hasFixture && <View style={[styles.dot, selected && styles.dotSelected]} />}
                        {hasWindow && <View style={[styles.windowDot, selected && styles.dotSelected]} />}
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.dayHead}>
              <View style={{ flex: 1 }}>
                <Text style={styles.dayHeading}>{dateLabel(selectedDate).toUpperCase()}</Text>
                <Text style={styles.dayCount}>
                  {selectedEntries.length
                    ? `${selectedEntries.length} published calendar entr${selectedEntries.length === 1 ? 'y' : 'ies'}`
                    : 'No published fixtures for this date'}
                </Text>
              </View>
            </View>

            <ScrollView
              style={styles.eventList}
              contentContainerStyle={styles.eventContent}
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
            >
              {selectedEntries.map((entry) => {
                const active = entry.kind === 'fixture' && entry.id === match.id;
                const fixtureMeta =
                  entry.kind === 'fixture'
                    ? `${entry.series} · ${entry.format}`
                    : `${entry.series} · ${entry.phase} window`;
                const detail =
                  entry.kind === 'fixture'
                    ? [entry.time, entry.venue].filter(Boolean).join(' · ')
                    : `${entry.startDate} – ${entry.endDate} · BCCI publishes competition windows, not daily pairings, here.`;

                return (
                  <View
                    key={entry.id}
                    style={[
                      styles.event,
                      active && styles.eventActive,
                      entry.kind === 'tournament' && styles.tournamentEvent,
                    ]}
                  >
                    <Pressable
                      onPress={() => selectFixture(entry)}
                      disabled={entry.kind !== 'fixture'}
                      accessibilityRole={entry.kind === 'fixture' ? 'button' : undefined}
                      accessibilityState={entry.kind === 'fixture' ? { selected: active } : undefined}
                      style={({ pressed }) => [
                        styles.eventMain,
                        pressed && entry.kind === 'fixture' && { opacity: 0.72 },
                      ]}
                    >
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={styles.eventTitle}>{eventTitle(entry)}</Text>
                        <Text style={styles.eventMeta}>{fixtureMeta}</Text>
                        <Text style={styles.eventDetail}>{detail}</Text>
                      </View>
                      {entry.kind === 'fixture' ? (
                        <MaterialCommunityIcons
                          name={active ? 'check-circle' : 'chevron-right'}
                          size={18}
                          color={active ? C.blue : C.muted}
                        />
                      ) : (
                        <MaterialCommunityIcons
                          name="calendar-clock-outline"
                          size={16}
                          color={C.blue}
                        />
                      )}
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        Linking.openURL(entry.source).catch(() =>
                          Alert.alert('Unable to open source', 'Please try again later.'),
                        )
                      }
                      accessibilityRole="link"
                      accessibilityLabel={`Open source for ${eventTitle(entry)}`}
                      hitSlop={6}
                      style={styles.source}
                    >
                      <MaterialCommunityIcons name="open-in-new" size={13} color={C.blue} />
                    </Pressable>
                  </View>
                );
              })}
            </ScrollView>

            <Pressable
              onPress={() => setShowDemos((value) => !value)}
              accessibilityRole="button"
              accessibilityState={{ expanded: showDemos }}
              style={styles.demoToggle}
            >
              <Text style={styles.demoToggleText}>SCRIPTED DEMO CHASES</Text>
              <MaterialCommunityIcons
                name={showDemos ? 'chevron-up' : 'chevron-down'}
                size={16}
                color={C.blue}
              />
            </Pressable>

            {showDemos && (
              <ScrollView style={styles.demoList} nestedScrollEnabled>
                {demoMatches.map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() => {
                      onPick(item.id);
                      close();
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: item.id === match.id }}
                    style={styles.demoRow}
                  >
                    <Text style={styles.demoName}>{matchTitle(item)}</Text>
                    <Text style={[styles.demoScore, numeric]}>
                      {item.defend.toUpperCase()} {item.opponentScore} · TARGET {item.target}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: B.card,
    borderColor: C.line,
    borderRadius: R.tile,
    backgroundColor: C.white,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  icon: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: C.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: { fontSize: 7.3, fontWeight: '800', letterSpacing: 0.9, color: C.muted },
  name: { fontSize: 13.5, fontWeight: '900', color: C.ink, letterSpacing: -0.2 },
  change: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1.2,
    borderColor: C.line,
    borderRadius: R.pill,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  changeText: { fontSize: 7.6, fontWeight: '800', letterSpacing: 0.8, color: C.blue },
  wrap: { flex: 1, justifyContent: 'flex-end' },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15,23,42,0.4)',
  },
  sheet: {
    height: '94%',
    maxHeight: 850,
    backgroundColor: C.bg,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: B.card,
    borderColor: C.line,
    padding: 14,
    paddingBottom: 22,
    gap: 6,
  },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sheetTitle: { flex: 1, fontSize: 10, fontWeight: '800', letterSpacing: 1.3, color: C.ink },
  close: {
    width: 30,
    height: 30,
    borderRadius: 10,
    borderWidth: 1.2,
    borderColor: C.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetNote: { fontSize: 10.5, lineHeight: 14, color: C.muted, marginBottom: 2 },
  monthBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthArrow: {
    width: 28,
    height: 28,
    borderWidth: 1,
    borderColor: C.hair,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.3 },
  monthTitle: { fontSize: 10, fontWeight: '900', letterSpacing: 1.4, color: C.ink },
  weekdays: { flexDirection: 'row', marginTop: 1 },
  weekday: { flex: 1, textAlign: 'center', fontSize: 8.5, fontWeight: '800', color: C.faint },
  calendar: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: '14.2857%', height: 32, alignItems: 'center', justifyContent: 'center' },
  dayButton: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  daySelected: { backgroundColor: C.blue },
  dayText: { fontSize: 10, fontWeight: '700', color: C.ink },
  dayTextSelected: { color: C.white },
  dots: { position: 'absolute', bottom: 3, flexDirection: 'row', gap: 2 },
  dot: { width: 3.5, height: 3.5, borderRadius: 2, backgroundColor: C.blue },
  windowDot: { width: 3.5, height: 3.5, borderRadius: 2, backgroundColor: C.faint },
  dotSelected: { backgroundColor: C.white },
  dayHead: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderColor: C.hair,
    paddingTop: 7,
  },
  dayHeading: { fontSize: 9.2, fontWeight: '900', letterSpacing: 0.8, color: C.ink },
  dayCount: { fontSize: 9, color: C.faint, marginTop: 2 },
  eventList: { flex: 1, minHeight: 90 },
  eventContent: { gap: 6, paddingBottom: 4 },
  event: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 12,
    backgroundColor: C.white,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  eventMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  eventActive: { backgroundColor: C.blueSoft },
  tournamentEvent: { borderColor: C.hair, backgroundColor: C.paper },
  eventTitle: { fontSize: 11.5, fontWeight: '900', color: C.ink },
  eventMeta: { fontSize: 8.8, fontWeight: '700', color: C.muted },
  eventDetail: { fontSize: 8.7, color: C.faint },
  source: { padding: 3 },
  demoToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderColor: C.hair,
    paddingTop: 7,
  },
  demoToggleText: { fontSize: 8.7, fontWeight: '900', letterSpacing: 0.9, color: C.ink },
  demoList: { maxHeight: 110 },
  demoRow: {
    paddingVertical: 6,
    borderTopWidth: 1,
    borderColor: C.hair,
    gap: 2,
  },
  demoName: { fontSize: 11.5, fontWeight: '800', color: C.ink },
  demoScore: { fontSize: 8, fontWeight: '700', color: C.faint },
});
