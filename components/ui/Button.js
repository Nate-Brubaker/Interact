import { Pressable, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, TYPE, LIGHT } from '../../lib/theme';
import { Text } from '../AppText';

// Pill buttons.
// variant: filled (the primary action), tinted (secondary), plain (text only),
//          destructive (irreversible), onArt (white on artwork), glass (quiet, on artwork).
// size:    sm | md | lg. `icon` is an Ionicons name shown before the title.
// Callers may pass `style` for layout only.
const SIZES = {
  sm: { height: 36, paddingHorizontal: 16, text: TYPE.subhead.fontSize, icon: 16 },
  md: { height: 44, paddingHorizontal: 20, text: TYPE.headline.fontSize, icon: 18 },
  lg: { height: 54, paddingHorizontal: 26, text: TYPE.headline.fontSize, icon: 20 },
};

export default function Button({ title, onPress, variant = 'filled', size = 'lg', icon, loading, disabled, accessibilityLabel, style }) {
  const { colors: C } = useTheme();
  const v = {
    filled:      { bg: C.accent,      fg: C.onAccent },
    tinted:      { bg: C.accentBg,    fg: C.accent },
    plain:       { bg: 'transparent', fg: C.accent },
    destructive: { bg: C.dangerBg,    fg: C.danger },
    onArt:       { bg: C.onArt,       fg: LIGHT.accent }, // light-mode cobalt: the pill is white in both modes
    glass:       { bg: C.glass,       fg: C.onArt },
  }[variant];
  const s = SIZES[size];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      style={({ pressed }) => [{
        height: s.height, paddingHorizontal: variant === 'plain' ? 0 : s.paddingHorizontal,
        borderRadius: s.height / 2, borderCurve: 'continuous',
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
        backgroundColor: v.bg,
        opacity: disabled ? 0.4 : pressed ? 0.75 : 1,
      }, style]}
    >
      {loading ? <ActivityIndicator size="small" color={v.fg} /> : icon ? <Ionicons name={icon} size={s.icon} color={v.fg} /> : null}
      <Text style={{ fontSize: s.text, fontWeight: '600', color: v.fg }} numberOfLines={1}>{title}</Text>
    </Pressable>
  );
}
