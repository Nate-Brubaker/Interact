import { useState } from 'react';
import { Alert } from 'react-native';
import { supabase } from '../lib/supabase';
import { AuthShell, AuthField, PrimaryButton, AuthSwitch } from '../components/AuthShell';

export default function LoginScreen({ navigation }) {
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [loading,  setLoading]  = useState(false);

  async function handleLogin() {
    if (!email || !password) {
      Alert.alert('Missing details', 'Enter your email and password to sign in.');
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) Alert.alert('Sign in failed', error.message);
    setLoading(false);
  }

  return (
    <AuthShell greeting="Good to see you again." subtitle="Sign in to pick up where you left off.">
      <AuthField
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
      />
      <AuthField
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="password"
        textContentType="password"
        onSubmitEditing={handleLogin}
      />
      <PrimaryButton label="Sign in" busyLabel="Signing in" busy={loading} onPress={handleLogin} />
      <AuthSwitch prompt="New here?" action="Create an account" onPress={() => navigation.navigate('SignUp')} />
    </AuthShell>
  );
}
