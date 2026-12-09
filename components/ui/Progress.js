import { View } from 'react-native';
import { useTheme, SPACE } from '../../lib/theme';
import ThemedText from './ThemedText';

// ─── Meter ────────────────────────────────────────────────────────────────────
// A rounded score bar on a pale cobalt track.
export function Meter({ value, color, height = 5, label, track }) {
  const { colors: C } = useTheme();
  const pct = Math.max(0, Math.min(1, value || 0));
  return (
    <View
      style={{ height, borderRadius: height / 2, overflow: 'hidden', backgroundColor: track ?? C.accentBg }}
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}
    >
      <View style={{ height: '100%', width: `${pct * 100}%`, borderRadius: height / 2, backgroundColor: color ?? C.accent }} />
    </View>
  );
}

// ─── LevelProgress ────────────────────────────────────────────────────────────
// "Level 2, Ice Breaker ... 120 XP", a meter, and what is left to the next level.
// `onArt` sets it in white for use on artwork.
export function LevelProgress({ levelInfo, totalXP, onArt = false }) {
  const { colors: C } = useTheme();
  const toNext = levelInfo.next ? levelInfo.next.threshold - totalXP : 0;
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', marginBottom: SPACE.sm + 2 }}>
        <ThemedText variant="headline" tone={onArt ? 'onArt' : undefined} style={{ flex: 1 }}>Level {levelInfo.index + 1}, {levelInfo.title}</ThemedText>
        <ThemedText variant="subhead" tone={onArt ? 'onArtSec' : undefined} style={{ fontVariant: ['tabular-nums'] }}>{totalXP} XP</ThemedText>
      </View>
      <Meter value={levelInfo.progress} label="Level progress" color={onArt ? C.onArt : undefined} track={onArt ? 'rgba(255,255,255,0.28)' : undefined} />
      <ThemedText variant="caption" tone={onArt ? 'onArtSec' : undefined} style={{ marginTop: 6 }}>
        {levelInfo.next ? `${toNext} XP until ${levelInfo.next.title}` : 'Top level reached'}
      </ThemedText>
    </View>
  );
}
