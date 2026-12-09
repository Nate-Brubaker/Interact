import { View } from 'react-native';
import { Text } from '../AppText';
import { useTheme, FONT } from '../../lib/theme';

// The app's signature device: anything a person says (an opener, a reply, a
// "try this instead") is set as dialogue, with a cobalt quote mark in the
// display face hanging in the left margin. Use `Line.HANG[size]` to align
// text beneath it. Title and display sizes set the words in the display face
// too; body stays in the reading face. `onArt` turns it white for artwork.
const SIZES = {
  display: { text: 28, lh: 33, display: true,  mark: 56, hang: 30, offset: -8 },
  title:   { text: 22, lh: 28, display: true,  mark: 48, hang: 26, offset: -6 },
  body:    { text: 17, lh: 25, display: false, mark: 36, hang: 26, offset: -3 },
};

export default function Line({ children, size = 'body', muted = false, onArt = false, numberOfLines, style }) {
  const { colors: C } = useTheme();
  const t = SIZES[size];
  const color = onArt ? C.onArt : muted ? C.textSec : C.text;
  return (
    <View style={[{ flexDirection: 'row' }, style]}>
      <Text
        style={{ width: t.hang, fontFamily: FONT.display, fontSize: t.mark, lineHeight: t.mark, color: onArt ? C.onArt : C.accent, marginTop: t.offset }}
        accessibilityElementsHidden
        importantForAccessibility="no"
      >
        {'\u201C'}
      </Text>
      <Text
        style={[{ flex: 1, fontSize: t.text, lineHeight: t.lh, color, letterSpacing: t.display ? -0.3 : 0 },
          t.display ? { fontFamily: FONT.display } : { fontWeight: '500' }]}
        numberOfLines={numberOfLines}
      >
        {children}
      </Text>
    </View>
  );
}

Line.HANG = Object.fromEntries(Object.entries(SIZES).map(([k, v]) => [k, v.hang]));
