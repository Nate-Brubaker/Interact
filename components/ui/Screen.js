import { ScrollView, View } from 'react-native';
import { useTheme, SPACE } from '../../lib/theme';

// The scrolling page under a native stack header. `contentInsetAdjustmentBehavior`
// lets iOS large titles collapse as you scroll; nothing is hand-padded for the notch.
export default function Screen({ children, contentStyle, scroll = true, ...props }) {
  const { colors: C } = useTheme();
  if (!scroll) return <View style={[{ flex: 1, backgroundColor: C.bg }, contentStyle]}>{children}</View>;
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.bg }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[{ paddingBottom: SPACE.xxl }, contentStyle]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      {...props}
    >
      {children}
    </ScrollView>
  );
}

// Content block aligned to the screen gutter. `spaced` adds section spacing above.
export function Block({ children, spaced = false, style }) {
  return (
    <View style={[{ paddingHorizontal: SPACE.gutter, marginTop: spaced ? SPACE.section : 0 }, style]}>
      {children}
    </View>
  );
}
