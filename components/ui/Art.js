import { View, Image, ScrollView, Pressable, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, SPACE, RADIUS } from '../../lib/theme';
import { PORTRAITS } from '../../constants/art';

// ─── ArtBackdrop ──────────────────────────────────────────────────────────────
// A square artwork laid behind its parent, scaled past the screen edges so the
// ribbons enter and leave the frame. `offsetY` slides it to pick the crop;
// `dim` lays the night scrim over it where text must sit on the ribbons.
export function ArtBackdrop({ source, offsetY = 0, scale = 1.2, dim = false }) {
  const { width } = useWindowDimensions();
  const { colors: C } = useTheme();
  const size = width * scale;
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden', backgroundColor: C.night }} pointerEvents="none">
      <Image
        source={source}
        resizeMode="cover"
        style={{ position: 'absolute', width: size, height: size, left: (width - size) / 2, top: offsetY }}
        accessibilityIgnoresInvertColors
      />
      {dim ? <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: C.scrim }} /> : null}
    </View>
  );
}

// ─── ArtHero ──────────────────────────────────────────────────────────────────
// The opening band of a screen: artwork, light status bar, and whatever the
// screen puts on it (title, the next action). Content clears the notch itself.
export function ArtHero({ art, height, offsetY, scale, dim, children, style }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[{ height: height + insets.top }, style]}>
      <StatusBar style="light" />
      <ArtBackdrop source={art} offsetY={offsetY} scale={scale} dim={dim} />
      <View style={{ flex: 1, paddingTop: insets.top + SPACE.md, paddingHorizontal: SPACE.lg }}>
        {children}
      </View>
    </View>
  );
}

// ─── Sheet ────────────────────────────────────────────────────────────────────
// The one surface content lives on: it rises over the art with a single
// rounded edge. Never nest one inside another, and never stack them as cards.
export function Sheet({ children, overlap = 40, style }) {
  const { colors: C } = useTheme();
  return (
    <View style={[{
      marginTop: -overlap, flexGrow: 1, backgroundColor: C.bg,
      borderTopLeftRadius: RADIUS.sheet, borderTopRightRadius: RADIUS.sheet, borderCurve: 'continuous',
      paddingTop: SPACE.lg + 4, paddingBottom: SPACE.xxl,
    }, style]}>
      {children}
    </View>
  );
}

// ─── ArtScreen ────────────────────────────────────────────────────────────────
// A tab root: hero on top, the sheet scrolling over it. Pulling down past the
// top shows more night; pulling up past the bottom shows more sheet.
export function ArtScreen({ art, heroHeight = 300, offsetY, scale, dim, hero, children, overlap, sheetStyle, ...scrollProps }) {
  const { colors: C } = useTheme();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.bg }}
      contentContainerStyle={{ flexGrow: 1 }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      {...scrollProps}
    >
      <View style={{ position: 'absolute', top: -1000, left: 0, right: 0, height: 1000, backgroundColor: C.night }} />
      <ArtHero art={art} height={heroHeight} offsetY={offsetY} scale={scale} dim={dim}>{hero}</ArtHero>
      <Sheet overlap={overlap} style={sheetStyle}>{children}</Sheet>
    </ScrollView>
  );
}

// ─── Portrait ─────────────────────────────────────────────────────────────────
// A conversation partner's artwork. `ring` cuts it out of whatever it overlaps.
export function Portrait({ scenarioId, source, size = 48, ring = 0, ringColor, style }) {
  const { colors: C } = useTheme();
  const src = source ?? PORTRAITS[scenarioId];
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.night, overflow: 'hidden', borderWidth: ring, borderColor: ringColor ?? C.bg }, style]}>
      {src ? <Image source={src} style={{ width: '100%', height: '100%' }} accessibilityIgnoresInvertColors /> : null}
    </View>
  );
}

// ─── IconButton ───────────────────────────────────────────────────────────────
// A round icon control. `glass` sits on art; `plain` sits on the sheet.
export function IconButton({ icon, onPress, accessibilityLabel, tone = 'glass', size = 40 }) {
  const { colors: C } = useTheme();
  const bg = tone === 'glass' ? C.glass : C.bgAlt;
  const fg = tone === 'glass' ? C.onArt : C.accent;
  return (
    <Pressable onPress={onPress} hitSlop={6} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>
      {({ pressed }) => (
        <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 }}>
          <Ionicons name={icon} size={size * 0.5} color={fg} />
        </View>
      )}
    </Pressable>
  );
}

// ─── Steps ────────────────────────────────────────────────────────────────────
// Segmented progress: one segment per lesson or step, filled up to `done`.
export function Steps({ total, done, onArt = false, width, label }) {
  const { colors: C } = useTheme();
  const on  = onArt ? C.onArt : C.accent;
  const off = onArt ? 'rgba(255,255,255,0.28)' : C.accentBg;
  return (
    <View
      style={{ flexDirection: 'row', gap: 6, width }}
      accessibilityRole="progressbar"
      accessibilityLabel={label ?? `${done} of ${total} done`}
      accessibilityValue={{ min: 0, max: total, now: done }}
    >
      {Array.from({ length: total }, (_, i) => (
        <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < done ? on : off }} />
      ))}
    </View>
  );
}
