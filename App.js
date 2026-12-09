import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { View, ActivityIndicator, Animated, StyleSheet } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { supabase } from './lib/supabase';
import { ThemeProvider, useTheme, LIGHT, DARK, FONT } from './lib/theme';
import { DataProvider } from './lib/DataContext';
import TabNavigator from './navigation/TabNavigator';
import AuthNavigator from './navigation/AuthNavigator';

function AppContent({ session }) {
  const { dark } = useTheme();
  const fadeAnim      = useRef(new Animated.Value(0)).current;
  const animRef       = useRef(null);
  const isFirstRender = useRef(true);
  const prevDarkRef   = useRef(dark);

  // Computed during render before useLayoutEffect updates prevDarkRef - gives the OLD bg color
  const overlayBg = prevDarkRef.current ? DARK.bg : LIGHT.bg;

  useLayoutEffect(() => {
    if (isFirstRender.current) { isFirstRender.current = false; prevDarkRef.current = dark; return; }
    prevDarkRef.current = dark;
    animRef.current?.stop();
    fadeAnim.setValue(1);
    animRef.current = Animated.timing(fadeAnim, { toValue: 0, duration: 300, useNativeDriver: false });
    animRef.current.start();
  }, [dark]);

  const navTheme = dark
    ? { ...DarkTheme,    colors: { ...DarkTheme.colors,    background: DARK.bg, card: DARK.card } }
    : { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: LIGHT.bg, card: LIGHT.card } };

  return (
    <NavigationContainer theme={navTheme}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      {session ? (
        <DataProvider>
          <TabNavigator />
        </DataProvider>
      ) : (
        <AuthNavigator />
      )}
      <Animated.View
        style={[StyleSheet.absoluteFill, { backgroundColor: overlayBg, opacity: fadeAnim }]}
        pointerEvents="none"
      />
    </NavigationContainer>
  );
}

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fontsLoaded, fontError] = useFonts({ [FONT.display]: require('./assets/fonts/BricolageGrotesque-Bold.ttf') });

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    }).catch(() => setLoading(false));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });
    return () => subscription.unsubscribe();
  }, []);

  return (
    <ThemeProvider>
      {loading || (!fontsLoaded && !fontError) ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: LIGHT.night }}>
          <ActivityIndicator size="large" color={LIGHT.onArt} />
        </View>
      ) : (
        <AppContent session={session} />
      )}
    </ThemeProvider>
  );
}
