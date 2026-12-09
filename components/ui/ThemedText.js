import { Text } from '../AppText';
import { useTheme, TYPE, TYPE_TONE } from '../../lib/theme';

// Every piece of UI text goes through a named ramp step, so screens never set
// font sizes. `tone` overrides the step's default color with a palette key
// (e.g. 'accent', 'success', 'danger').
export default function ThemedText({ variant = 'body', tone, style, ...props }) {
  const { colors: C } = useTheme();
  const color = C[tone ?? TYPE_TONE[variant]] ?? C.text;
  return <Text {...props} style={[TYPE[variant], { color }, style]} />;
}
