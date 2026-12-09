import { View } from 'react-native';
import { TextInput } from '../AppText';
import { useTheme, RADIUS, SPACE, TYPE } from '../../lib/theme';
import ThemedText from './ThemedText';

// Filled text field in the platform's shape: tinted fill, no outline.
// `error` shows an inline message under the field instead of an alert.
export function TextField({ error, style, ...props }) {
  const { colors: C } = useTheme();
  return (
    <View style={[{ marginBottom: SPACE.sm + 2 }, style]}>
      <TextInput
        placeholderTextColor={C.textMuted}
        selectionColor={C.accent}
        style={{
          minHeight: 52, borderRadius: RADIUS.control, borderCurve: 'continuous',
          backgroundColor: C.bgAlt, paddingHorizontal: SPACE.md,
          fontSize: TYPE.body.fontSize, color: C.text,
          borderWidth: error ? 1.5 : 0, borderColor: C.danger,
        }}
        {...props}
      />
      {error ? <ThemedText variant="footnote" tone="danger" style={{ marginTop: 6 }}>{error}</ThemedText> : null}
    </View>
  );
}
