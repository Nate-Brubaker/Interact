import { View, ScrollView, KeyboardAvoidingView, Platform, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, SPACE } from '../lib/theme';
import { ART } from '../constants/art';
import { Line, Button, ThemedText, TextField, ArtHero, Sheet } from './ui';

// Shared frame for Login and Sign up. The greeting is a spoken line over the
// Trainer's artwork, so the first screen already sounds and looks like the product.
export function AuthShell({ greeting, subtitle, children }) {
  const { colors: C } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.night }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        style={{ flex: 1, backgroundColor: C.night }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1 }}
      >
        <ArtHero art={ART.trainer} height={300} offsetY={10} scale={1.25}>
          <ThemedText variant="title" tone="onArt" accessibilityRole="header" style={{ marginTop: SPACE.sm }}>Interact</ThemedText>
          <View style={{ marginTop: SPACE.xl }}>
            <Line size="display" onArt>{greeting}</Line>
            <ThemedText variant="callout" tone="onArtSec" style={{ marginTop: 10, marginLeft: Line.HANG.display }}>{subtitle}</ThemedText>
          </View>
        </ArtHero>
        <Sheet style={{ paddingHorizontal: SPACE.gutter, paddingBottom: insets.bottom + SPACE.lg }}>
          {children}
        </Sheet>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export const AuthField = TextField;

export function PrimaryButton({ label, busyLabel, busy, onPress }) {
  return <Button title={busy ? busyLabel : label} loading={busy} onPress={onPress} style={{ marginTop: 14 }} />;
}

export function AuthSwitch({ prompt, action, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" hitSlop={8} style={{ alignSelf: 'center', paddingVertical: SPACE.group }}>
      <ThemedText variant="callout">
        {prompt}{' '}<ThemedText variant="callout" tone="accent" style={{ fontWeight: '600' }}>{action}</ThemedText>
      </ThemedText>
    </Pressable>
  );
}
