import { View, Pressable, StyleSheet, Platform, Switch } from 'react-native';
import { useTheme, SPACE } from '../../lib/theme';
import ThemedText from './ThemedText';

// ─── SectionHeader ────────────────────────────────────────────────────────────
// Groups rows by heading and spacing, never by a box. `detail` sits right.
export function SectionHeader({ children, detail, first = false }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', paddingHorizontal: SPACE.gutter, paddingTop: first ? SPACE.sm : SPACE.section, paddingBottom: SPACE.sm }}>
      <ThemedText variant="heading" style={{ flex: 1 }} accessibilityRole="header">{children}</ThemedText>
      {detail != null ? <ThemedText variant="footnote" tone="textMuted">{detail}</ThemedText> : null}
    </View>
  );
}

// ─── Row ──────────────────────────────────────────────────────────────────────
// Edge-to-edge list row with an inset hairline. Pressable when given onPress:
// a background highlight on iOS, a ripple on Android (the platform idioms).
export function Row({ children, onPress, disabled, last, inset = SPACE.gutter, style, ...a11y }) {
  const { colors: C } = useTheme();
  const body = (highlight) => (
    <View style={[{ paddingHorizontal: SPACE.gutter, paddingVertical: SPACE.row, minHeight: 48, justifyContent: 'center', backgroundColor: highlight ? C.bgAlt : 'transparent' }, style]}>
      {children}
      {!last && <View style={{ position: 'absolute', left: inset, right: 0, bottom: 0, height: StyleSheet.hairlineWidth, backgroundColor: C.divider }} />}
    </View>
  );
  if (!onPress) return body(false);
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" android_ripple={{ color: C.bgAlt }} {...a11y}>
      {({ pressed }) => body(pressed && Platform.OS === 'ios')}
    </Pressable>
  );
}

// ─── ValueRow ─────────────────────────────────────────────────────────────────
// Label on the left, value on the right. For totals and read-only facts.
export function ValueRow({ label, value, valueTone = 'textSec', ...rowProps }) {
  return (
    <Row {...rowProps}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
        <ThemedText style={{ flex: 1 }}>{label}</ThemedText>
        <ThemedText tone={valueTone} style={{ fontVariant: ['tabular-nums'] }}>{value}</ThemedText>
      </View>
    </Row>
  );
}

// ─── SwitchRow ────────────────────────────────────────────────────────────────
// A setting: title, optional explanation, and the native Switch.
export function SwitchRow({ title, description, value, onValueChange, ...rowProps }) {
  const { colors: C } = useTheme();
  return (
    <Row {...rowProps}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md }}>
        <View style={{ flex: 1 }}>
          <ThemedText>{title}</ThemedText>
          {description ? <ThemedText variant="footnote" style={{ marginTop: 2 }}>{description}</ThemedText> : null}
        </View>
        <Switch
          value={!!value}
          onValueChange={onValueChange}
          trackColor={{ false: C.borderMid, true: C.accent }}
          accessibilityLabel={title}
        />
      </View>
    </Row>
  );
}
