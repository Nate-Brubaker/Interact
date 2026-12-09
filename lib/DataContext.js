import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { getSessions, getCompletedChallenges } from './api';
import { CHALLENGES } from '../constants/challenges';
import { getLevel } from './levels';
import { calcStreaks } from './streaks';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const [sessions,     setSessions]     = useState([]);
  const [completedIds, setCompletedIds] = useState(new Set());
  const [loading,      setLoading]      = useState(true);

  const reload = useCallback(async () => {
    const [sess, chal] = await Promise.all([
      getSessions(),
      getCompletedChallenges(),
    ]);
    setSessions(sess);
    setCompletedIds(new Set(chal.map(c => c.challenge_id)));
    setLoading(false);
  }, []);

  useEffect(() => { reload(); }, [reload]);

  const totalXP = useMemo(
    () => CHALLENGES.filter(c => completedIds.has(c.id)).reduce((s, c) => s + c.xp, 0),
    [completedIds],
  );
  const levelInfo       = useMemo(() => getLevel(totalXP), [totalXP]);
  const { current: currentStreak } = useMemo(() => calcStreaks(sessions), [sessions]);

  const value = useMemo(() => ({
    sessions,
    completedIds,
    totalXP,
    levelInfo,
    currentStreak,
    loading,
    reload,
  }), [sessions, completedIds, totalXP, levelInfo, currentStreak, loading, reload]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
