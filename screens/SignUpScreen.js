import { useState } from 'react';
import { View, Alert } from 'react-native';
import { AuthShell, AuthField, PrimaryButton, AuthSwitch } from '../components/AuthShell';
import { supabase } from '../lib/supabase';

export default function SignUpScreen({ navigation }) {
  const [firstName, setFirstName] = useState('');
  const [lastName,  setLastName]  = useState('');
  const [dob,       setDob]       = useState('');
  const [email,     setEmail]     = useState('');
  const [password,  setPassword]  = useState('');
  const [loading,   setLoading]   = useState(false);

  function formatDob(text) {
    const digits = text.replace(/\D/g, '').slice(0, 8);
    if (digits.length <= 2) return digits;
    if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
  }

  async function handleSignUp() {
    if (!firstName || !email || !password) {
      Alert.alert('Missing details', 'Add your first name, email and password to continue.');
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { firstName, lastName, dob } },
    });
    if (error) {
      Alert.alert('Sign up failed', error.message);
    } else {
      Alert.alert('Check your email', 'We sent you a confirmation link to verify your account.');
    }
    setLoading(false);
  }

  return (
    <AuthShell greeting="Nice to meet you." subtitle="Create an account. It takes a minute, and your practice history starts today.">
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <AuthField style={{ flex: 1 }} placeholder="First name" value={firstName} onChangeText={setFirstName} autoCapitalize="words" textContentType="givenName" />
        <AuthField style={{ flex: 1 }} placeholder="Last name" value={lastName} onChangeText={setLastName} autoCapitalize="words" textContentType="familyName" />
      </View>
      <AuthField
        placeholder="Date of birth (MM/DD/YYYY)"
        value={dob}
        onChangeText={t => setDob(formatDob(t))}
        keyboardType="number-pad"
        maxLength={10}
      />
      <AuthField
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        textContentType="emailAddress"
      />
      <AuthField
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        textContentType="newPassword"
      />
      <PrimaryButton label="Create account" busyLabel="Creating account" busy={loading} onPress={handleSignUp} />
      <AuthSwitch prompt="Already have an account?" action="Sign in" onPress={() => navigation.navigate('Login')} />
    </AuthShell>
  );
}
