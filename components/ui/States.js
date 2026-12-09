import { View, ActivityIndicator, Image, Pressable } from 'react-native';
import { useTheme, SPACE, FONT } from '../../lib/theme';
import ThemedText from './ThemedText';
import Button from './Button';

// ─── LoadingState ─────────────────────────────────────────────────────────────
// First load only. Keep showing stale content while refreshing.
export function LoadingState() {
  const { colors: C } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg }}>
      <ActivityIndicator color={C.accent} />
    </View>
  );
}

// ─── EmptyState ───────────────────────────────────────────────────────────────
// An empty screen is an invitation to act: say what goes here and offer the action.
export function EmptyState({ title, message, actionTitle, onAction, style }) {
  return (
    <View style={[{ paddingHorizontal: SPACE.gutter, paddingVertical: SPACE.xl }, style]}>
      <ThemedText variant="headline">{title}</ThemedText>
      {message ? <ThemedText variant="callout" style={{ marginTop: 6 }}>{message}</ThemedText> : null}
      {actionTitle ? <Button title={actionTitle} onPress={onAction} variant="tinted" size="md" style={{ alignSelf: 'flex-start', marginTop: SPACE.md }} /> : null}
    </View>
  );
}

// ─── Avatar ───────────────────────────────────────────────────────────────────
// Photo when there is one, otherwise initials on the accent tint.
export function Avatar({ uri, name = '', size = 44, onPress, accessibilityLabel }) {
  const { colors: C } = useTheme();
  const initials = name.split(' ').slice(0, 2).map(w => w[0] ?? '').join('').toUpperCase() || '?';
  const face = uri
    ? <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2 }} />
    : (
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.accentBg, alignItems: 'center', justifyContent: 'center' }}>
        <ThemedText tone="accent" style={{ fontFamily: FONT.display, fontSize: size * 0.36, lineHeight: size * 0.44 }}>{initials}</ThemedText>
      </View>
    );
  if (!onPress) return face;
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel} hitSlop={6}>{face}</Pressable>;
}
