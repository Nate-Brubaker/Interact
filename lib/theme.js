import { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { useColorScheme } from 'react-native';
import { getSettings, saveSettings } from './settings';

// Palette: "Voiced Current". Night-blue art grounds (assets/art) behind every
// screen's opening, white sheets over them, one cobalt tint for actions and
// spoken lines. The `night`/`onArt` keys are the same in both modes because
// the art is always dark.
export const LIGHT = {
  bg:          '#FFFFFF',
  bgAlt:       '#F2F4F8',   // filled inputs, pressed rows
  accentTint:  '#F0F4FF',   // the "you are here" row band
  card:        '#FFFFFF',   // sheets and modals only
  cardAlt:     '#F7F8FB',
  text:        '#0A1330',   // ink, tinted toward the cobalt
  textSec:     '#4E5873',
  textMuted:   '#8890A6',
  border:      '#DCE0EA',
  borderMid:   '#C4CADA',
  divider:     '#E3E6EE',   // hairline separators
  accentBg:    '#E8EEFF',
  shadow:      '#0A1330',
  dangerBg:    '#FDECEC',
  // ── Change these to retheme the whole app ──────────────────────────────────
  accent:      '#1450F5',   // cobalt: actions, selection, the quote mark
  accentLight: '#A9BFFF',
  onAccent:    '#FFFFFF',
  // ── Semantic status colors ────────────────────────────────────────────────
  success:     '#16A34A',
  warning:     '#B45309',   // dark enough to read as text on white
  danger:      '#DC2626',
  // ── Art surfaces (identical in dark mode) ─────────────────────────────────
  night:       '#020822',
  onArt:       '#FFFFFF',
  onArtSec:    'rgba(232,238,255,0.86)',
  glass:       'rgba(255,255,255,0.16)',
  scrim:       'rgba(2,8,34,0.42)',
};

export const DARK = {
  bg:          '#080C1A',
  bgAlt:       '#151B31',
  accentTint:  '#111A3A',
  card:        '#10152A',
  cardAlt:     '#0D1224',
  text:        '#EEF1FA',
  textSec:     '#A3ABC2',
  textMuted:   '#6B7390',
  border:      '#252D45',
  borderMid:   '#343C58',
  divider:     '#1C2338',
  accentBg:    '#17254D',
  shadow:      '#000000',
  dangerBg:    '#2D1216',
  // ── Change these to retheme the whole app ──────────────────────────────────
  accent:      '#5B8CFF',
  accentLight: '#5B8CFF',
  onAccent:    '#FFFFFF',
  // ── Semantic status colors ────────────────────────────────────────────────
  success:     '#22C55E',
  warning:     '#F59E0B',
  danger:      '#F87171',
  night:       '#020822',
  onArt:       '#FFFFFF',
  onArtSec:    'rgba(232,238,255,0.86)',
  glass:       'rgba(255,255,255,0.16)',
  scrim:       'rgba(2,8,34,0.42)',
};

// ─── Spacing: one 4-point scale ──────────────────────────────────────────────
// Named by size. `gutter` (20) is the screen edge padding; the semantic keys
// (row, group, section) are what layouts should reach for.
export const SPACE = {
  xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48,
  gutter:  24,   // screen edge padding
  row:     14,   // vertical padding inside a list row
  group:   20,   // between related blocks
  section: 36,   // between unrelated sections
};

// ─── Fonts ───────────────────────────────────────────────────────────────────
// Bricolage Grotesque (bundled in assets/fonts, OFL) for headlines, names and
// the words people say; the platform face for everything you read or tap.
// Loaded in App.js under this key. Never pair it with fontWeight: the file is
// already the bold cut, and a weight makes iOS and Android hunt for another.
export const FONT = { display: 'Bricolage' };

// ─── Type ramp ───────────────────────────────────────────────────────────────
// Sizes and weights only; color is applied at render time by ThemedText,
// because the palette is theme-dependent.
const D = { fontFamily: FONT.display };
export const TYPE = {
  grade:    { ...D, fontSize: 128, lineHeight: 128, letterSpacing: -5 },
  hero:     { ...D, fontSize: 34, lineHeight: 38, letterSpacing: -0.8 },
  display:  { ...D, fontSize: 30, lineHeight: 34, letterSpacing: -0.6 },
  title:    { ...D, fontSize: 22, lineHeight: 26, letterSpacing: -0.3 },
  quote:    { ...D, fontSize: 22, lineHeight: 28, letterSpacing: -0.3 },
  heading:  { ...D, fontSize: 20, lineHeight: 24, letterSpacing: -0.3 },
  numeral:  { ...D, fontSize: 22, lineHeight: 26 },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body:     { fontSize: 17, lineHeight: 23, fontWeight: '400' },
  callout:  { fontSize: 16, lineHeight: 23, fontWeight: '400' },
  subhead:  { fontSize: 15, lineHeight: 20, fontWeight: '500' },
  footnote: { fontSize: 14, lineHeight: 19, fontWeight: '400' },
  caption:  { fontSize: 13, lineHeight: 17, fontWeight: '400' },
};

// Default text color per ramp step.
export const TYPE_TONE = {
  grade: 'onArt', hero: 'onArt', quote: 'text', numeral: 'textMuted',
  display: 'text', title: 'text', heading: 'text', headline: 'text', body: 'text',
  callout: 'textSec', subhead: 'textSec', footnote: 'textSec', caption: 'textMuted',
};

export const RADIUS = { sm: 8, control: 12, sheet: 28, full: 9999 };

export const MOTION = { fast: 150, base: 250, slow: 400 };

// Only for floating surfaces (sheets, dialogs). Rows and sections never get elevation.
export function elevation(C, level = 1) {
  const o = C.shadow === '#000000' ? 0.35 : 0.08;
  return level === 2
    ? { shadowColor: C.shadow, shadowOffset: { width: 0, height: 10 }, shadowOpacity: o * 1.5, shadowRadius: 24, elevation: 10 }
    : { shadowColor: C.shadow, shadowOffset: { width: 0, height: 4 },  shadowOpacity: o,       shadowRadius: 12, elevation: 3 };
}

const ThemeContext = createContext({
  dark: false, useSystem: true, colors: LIGHT,
  setDark: () => {}, setUseSystem: () => {},
});

export function ThemeProvider({ children }) {
  const systemScheme = useColorScheme();
  const [darkManual, setDarkManual] = useState(false);
  const [useSystem,  setUseSystemState] = useState(true);

  useEffect(() => {
    getSettings().then(s => {
      setDarkManual(s.darkMode ?? false);
      setUseSystemState(s.useSystemTheme ?? true);
    });
  }, []);

  const setDark = useCallback(async (val) => {
    setDarkManual(val);
    await saveSettings({ darkMode: val });
  }, []);

  const setUseSystem = useCallback(async (val) => {
    setUseSystemState(val);
    await saveSettings({ useSystemTheme: val });
  }, []);

  const dark   = useSystem ? systemScheme === 'dark' : darkManual;
  const colors = useMemo(() => (dark ? DARK : LIGHT), [dark]);
  const value  = useMemo(
    () => ({ dark, useSystem, colors, setDark, setUseSystem }),
    [dark, useSystem, colors, setDark, setUseSystem],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
