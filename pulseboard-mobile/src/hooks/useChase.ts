import { useCallback, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_MATCH_ID, MATCHES, matchById, matchTitle } from '../lib/demoMatch';
import { insightFor } from '../lib/insights';
import { buildSnapshot, readPressure, type Snapshot, type Tone } from '../lib/pressure';

export function useChase(initialMatchId = DEFAULT_MATCH_ID) {
  const [matchId, setMatchId] = useState(initialMatchId);
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(2);
  const [tone, setTone] = useState<Tone>('calm');
  const [ready, setReady] = useState(false);

  const match = useMemo(() => matchById(matchId), [matchId]);
  const balls = match.balls;

  useEffect(() => {
    let alive = true;
    AsyncStorage.multiGet(['pb:tone', 'pb:speed', 'pb:match'])
      .then((pairs) => {
        if (!alive) return;
        const savedTone = pairs[0]?.[1];
        const savedSpeed = Number(pairs[1]?.[1]);
        const savedMatch = pairs[2]?.[1];
        if (savedTone === 'calm' || savedTone === 'nervous' || savedTone === 'hype') setTone(savedTone);
        if (savedSpeed === 1 || savedSpeed === 2 || savedSpeed === 4) setSpeed(savedSpeed);
        if (savedMatch && MATCHES.some((m) => m.id === savedMatch)) setMatchId(savedMatch);
        setReady(true);
      })
      .catch(() => setReady(true));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    AsyncStorage.multiSet([
      ['pb:tone', tone],
      ['pb:speed', String(speed)],
      ['pb:match', matchId],
    ]).catch(() => {});
  }, [tone, speed, matchId, ready]);

  useEffect(() => {
    if (!playing) return;
    if (idx >= balls.length) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setIdx((i) => i + 1), 1200 / speed);
    return () => clearTimeout(timer);
  }, [playing, idx, speed, balls.length]);

  const snapshot = useMemo<Snapshot>(
    () => buildSnapshot(match.target, balls.slice(0, idx)),
    [match.target, balls, idx],
  );

  const read = useMemo(() => readPressure(snapshot), [snapshot]);
  const insight = useMemo(() => insightFor(read, tone, match.chase), [read, tone, match.chase]);

  const history = snapshot.history;
  const delta = read.pressure - (history[Math.max(0, history.length - 7)]?.pressure ?? read.pressure);
  const peak = useMemo(() => history.reduce((m, h) => Math.max(m, h.pressure), 0), [history]);

  const inProgress = snapshot.balls % 6 !== 0;
  const currentOverNo = inProgress ? Math.floor(snapshot.balls / 6) + 1 : 0;
  const currentOverBalls = useMemo(
    () => (inProgress ? snapshot.log.filter((b) => b.over === currentOverNo) : []),
    [inProgress, currentOverNo, snapshot.log],
  );
  const currentOverRuns = currentOverBalls.reduce((a, b) => a + b.runs, 0);
  const recent = useMemo(() => snapshot.log.slice(-6).reverse(), [snapshot.log]);
  const oversLabel = `${Math.floor(snapshot.balls / 6)}.${snapshot.balls % 6}`;
  const atEnd = idx >= balls.length;

  const playPause = useCallback(() => {
    if (atEnd) {
      setIdx(0);
      setPlaying(true);
      return;
    }
    setPlaying((p) => !p);
  }, [atEnd]);

  const nextOver = useCallback(() => {
    setPlaying(false);
    setIdx((i) => {
      const end = Math.floor(i / 6) * 6 + 6;
      return Math.min(balls.length, end > i ? end : i + 1);
    });
  }, [balls.length]);

  const reset = useCallback(() => {
    setIdx(0);
    setPlaying(true);
  }, []);

  const pickMatch = useCallback((id: string) => {
    if (!MATCHES.some((m) => m.id === id)) return;
    setMatchId(id);
    setIdx(0);
    setPlaying(true);
  }, []);

  return {
    idx,
    playing,
    speed,
    tone,
    match,
    matches: MATCHES,
    snapshot,
    read,
    insight,
    delta,
    peak,
    currentOverBalls,
    currentOverRuns,
    inProgress,
    recent,
    oversLabel,
    atEnd,
    setSpeed,
    setTone,
    pickMatch,
    playPause,
    nextOver,
    reset,
    demoName: matchTitle(match),
  };
}

export type Chase = ReturnType<typeof useChase>;
