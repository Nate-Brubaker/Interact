import { Text as RNText, TextInput as RNTextInput, StyleSheet } from 'react-native';

// The UI is set in the platform's own face (San Francisco on iOS, Roboto on
// Android), which follows Dynamic Type. These wrappers only add slightly
// tighter tracking at display sizes.
function withTracking(style) {
  const flat = StyleSheet.flatten(style) || {};
  if (flat.letterSpacing != null || !(flat.fontSize >= 24)) return style;
  return [style, { letterSpacing: -0.5 }];
}

export function Text({ style, ...props }) {
  return <RNText maxFontSizeMultiplier={1.6} {...props} style={withTracking(style)} />;
}

export function TextInput({ style, ...props }) {
  return <RNTextInput maxFontSizeMultiplier={1.6} {...props} style={style} />;
}

export default Text;
