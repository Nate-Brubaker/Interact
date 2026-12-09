import { useMemo } from 'react';
import { View } from 'react-native';
import { Text } from './AppText';
import { useTheme } from '../lib/theme';

const WEEK_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function ymd(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Current streak as plain type, with this week's practice days beneath it.
export default function StreakCard({ currentStreak, sessions }) {
  const { colors: C } = useTheme();
  const sessionDays = useMemo(() => new Set(sessions.map(s => s.created_at.slice(0, 10))), [sessions]);

  const today    = new Date();
  const todayStr = ymd(today);
  const week = WEEK_LABELS.map((label, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - today.getDay() + i);
    return { key: i, label, dateStr: ymd(d), isToday: ymd(d) === todayStr };
  });

  return (
    <View style={{ flex: 1 }} accessibilityLabel={`${currentStreak} day streak`}>
      <Text style={{ fontSize: 40, lineHeight: 44, fontWeight: '700', color: C.text, fontVariant: ['tabular-nums'] }}>{currentStreak}</Text>
      <Text style={{ fontSize: 15, fontWeight: '500', color: C.textSec }}>{currentStreak === 1 ? 'day in a row' : 'days in a row'}</Text>

      <View style={{ flexDirection: 'row', marginTop: 16, justifyContent: 'space-between' }}>
        {week.map(({ key, label, dateStr, isToday }) => {
          const done = sessionDays.has(dateStr);
          return (
            <View key={key} style={{ alignItems: 'center', gap: 6 }}>
              <Text style={{ fontSize: 12, fontWeight: isToday ? '700' : '500', color: isToday ? C.accent : C.textMuted }}>{label}</Text>
              <View style={{
                width: 10, height: 10, borderRadius: 5,
                backgroundColor: done ? C.accent : 'transparent',
                borderWidth: done ? 0 : 1.5, borderColor: isToday ? C.accent : C.borderMid,
              }} />
            </View>
          );
        })}
      </View>
    </View>
  );
}
