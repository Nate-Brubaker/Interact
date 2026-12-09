import { useState, useRef, useEffect } from 'react';
import { View, Pressable, StyleSheet, Animated, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  useAudioRecorder, useAudioRecorderState,
  requestRecordingPermissionsAsync, setAudioModeAsync,
} from 'expo-audio';
import * as FileSystem from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme, SPACE, RADIUS, LIGHT } from '../lib/theme';
import { ThemedText, Line, Button, ArtBackdrop } from '../components/ui';
import { ART } from '../constants/art';
import { StatusBar } from 'expo-status-bar';
import { UNITS } from '../constants/lessons';

const OPENAI_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY?.trim();
const WAV_OPTIONS = { extension: '.wav', sampleRate: 16000, numberOfChannels: 1, bitRate: 128000 };

async function fetchGPT(messages, model = 'gpt-4o', maxTokens = 150) {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${OPENAI_KEY}` },
    body: JSON.stringify({ model, messages, max_tokens: maxTokens }),
  });
  if (!res.ok) throw new Error(`API ${res.status}`);
  return res.json();
}

function extractJSON(raw) {
  let s = raw.replace(/```(?:json)?\s*/gi, '').replace(/```/g, '').trim();
  const start = s.search(/[{[]/);
  const end   = Math.max(s.lastIndexOf('}'), s.lastIndexOf(']'));
  if (start !== -1 && end !== -1) s = s.slice(start, end + 1);
  return JSON.parse(s);
}

// phases: ready | recording | processing | pass | fail
export default function LessonTrainerScreen({ route, navigation }) {
  const { lessonId, unitId, practiceIndex = 0 } = route.params;
  const { colors: C, dark } = useTheme();
  const insets = useSafeAreaInsets();

  const unit   = UNITS.find(u => u.id === unitId);
  const lesson = unit?.lessons.find(l => l.id === lessonId);

  const [phase,    setPhase]    = useState('ready');
  const [feedback, setFeedback] = useState('');

  const recorder  = useAudioRecorder(WAV_OPTIONS);
  useAudioRecorderState(recorder, 100);
  const pulseAnim  = useRef(new Animated.Value(1)).current;
  const pulseLoop  = useRef(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    requestRecordingPermissionsAsync().then(({ granted }) => {
      if (!granted && mountedRef.current) {
        Alert.alert('Microphone access needed', 'Turn on microphone access for Interact in Settings to practice out loud.');
        navigation.goBack();
      }
    });
    return () => {
      mountedRef.current = false;
      pulseLoop.current?.stop();
    };
  }, []);

  // Auto-advance when pass - skip the summary screen
  useEffect(() => {
    if (phase !== 'pass') return;
    const t = setTimeout(() => { if (mountedRef.current) handleContinue(); }, 800);
    return () => clearTimeout(t);
  }, [phase]);

  useEffect(() => {
    if (phase === 'recording') {
      pulseLoop.current = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.35, duration: 600, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1,    duration: 600, useNativeDriver: true }),
        ])
      );
      pulseLoop.current.start();
    } else {
      pulseLoop.current?.stop();
      pulseAnim.setValue(1);
    }
  }, [phase]);

  async function startRecording() {
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setPhase('recording');
    } catch (e) {
      Alert.alert('Recording failed', e.message);
    }
  }

  async function stopAndEvaluate() {
    setPhase('processing');
    try {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false });
      const uri = recorder.uri;
      if (!uri) throw new Error('No audio captured.');
      const base64Audio = await FileSystem.readAsStringAsync(uri, { encoding: 'base64' });
      const ext = uri.split('.').pop()?.toLowerCase() ?? 'wav';

      const data = await fetchGPT([
        {
          role: 'system',
          content: `Evaluate whether the user completed a speaking task. Judge only the words spoken, not physical cues.

Scenario: "${p.scenario}"
Task: "${p.goal}"

Transcribe what the user said, then evaluate strictly. Pass ONLY if they clearly and specifically completed the task. Vague, off-topic, or partial responses do not pass.

Return JSON only:
- "passed": true only if the task was clearly and specifically completed.
- "feedback": one sentence under 15 words. If passed, name exactly what they did right. If not, tell them exactly what to say or do differently. No em dashes. No hyphens.`,
        },
        {
          role: 'user',
          content: [
            { type: 'input_audio', input_audio: { data: base64Audio, format: ext } },
            { type: 'text', text: 'Transcribe and evaluate.' },
          ],
        },
      ], 'gpt-4o-audio-preview', 200);

      if (!mountedRef.current) return;

      let passed = false;
      let feedbackText = '';
      try {
        const ev = extractJSON(data.choices[0].message.content.trim());
        passed       = ev.passed   === true;
        feedbackText = ev.feedback ?? '';
      } catch {}

      setFeedback(feedbackText);
      setPhase(passed ? 'pass' : 'fail');
    } catch {
      if (!mountedRef.current) return;
      setPhase('ready');
      Alert.alert('Could not check that', 'Something went wrong sending your recording. Try saying it again.');
    }
  }

  function handleMicPress() {
    if (phase === 'ready')     startRecording();
    else if (phase === 'recording') stopAndEvaluate();
  }

  function handleContinue() {
    AsyncStorage.setItem(`lesson_practice_done_${lessonId}_${practiceIndex}`, '1').finally(() => navigation.goBack());
  }

  function handleTryAgain() {
    setFeedback('');
    setPhase('ready');
  }

  if (!lesson || !unit) return null;

  const p         = lesson.practices?.[practiceIndex] ?? {};
  const total     = lesson.practices?.length ?? 1;
  const recording = phase === 'recording';

  const header = (onArt) => (
    <View style={[S.header, { paddingTop: insets.top + SPACE.sm }]}>
      <StatusBar style={onArt || dark ? 'light' : 'dark'} />
      <Pressable onPress={() => navigation.popToTop()} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close lesson">
        <Ionicons name="close" size={26} color={onArt ? C.onArt : C.textSec} />
      </Pressable>
      <ThemedText variant="subhead" tone={onArt ? 'onArtSec' : undefined}>Practice {practiceIndex + 1} of {total}</ThemedText>
    </View>
  );

  // ── Processing ──────────────────────────────────────────────────────────────

  if (phase === 'processing') {
    return (
      <View style={{ flex: 1 }}>
        <ArtBackdrop source={ART.learn} offsetY={60} scale={1.5} />
        {header(true)}
        <View style={S.center}>
          <ActivityIndicator color={C.onArt} />
          <ThemedText variant="title" tone="onArt" style={{ marginTop: SPACE.md, textAlign: 'center' }}>Checking what you said</ThemedText>
        </View>
      </View>
    );
  }

  // ── Pass / Fail ─────────────────────────────────────────────────────────────

  if (phase === 'pass' || phase === 'fail') {
    const passed = phase === 'pass';
    return (
      <View style={{ flex: 1 }}>
        <ArtBackdrop source={passed ? ART.challenges : ART.learn} offsetY={passed ? -60 : 40} scale={1.5} dim={!passed} />
        {header(true)}
        <View style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: SPACE.gutter, paddingBottom: insets.bottom + SPACE.lg }}>
          <ThemedText variant="hero" accessibilityRole="header">{passed ? 'Nice work' : 'Not quite yet'}</ThemedText>
          {feedback ? <ThemedText variant="body" tone="onArtSec" style={{ marginTop: SPACE.sm, lineHeight: 25 }}>{feedback}</ThemedText> : null}
          {!passed && (
            <View style={{ marginTop: SPACE.xl, gap: SPACE.sm }}>
              <Button title="Try again" variant="onArt" icon="mic" onPress={handleTryAgain} />
              <Button title="Skip for now" variant="glass" onPress={handleContinue} />
            </View>
          )}
        </View>
      </View>
    );
  }

  // ── Ready / Recording ───────────────────────────────────────────────────────

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {header(false)}

      <ScrollView style={{ flex: 1 }} contentContainerStyle={S.content} showsVerticalScrollIndicator={false}>
        <ThemedText variant="title" style={{ lineHeight: 30 }}>{p.scenario}</ThemedText>

        {p.type === 'reword' && (
          <View style={{ marginTop: SPACE.lg }}>
            <Line size="title" muted>{p.original}</Line>
            <ThemedText variant="footnote" tone="danger" style={{ marginTop: 6, marginLeft: Line.HANG.title }}>Don't say it like this</ThemedText>
          </View>
        )}

        <View style={{ marginTop: SPACE.section }}>
          <ThemedText variant="heading">Your turn</ThemedText>
          <ThemedText variant="body" style={{ marginTop: SPACE.sm, lineHeight: 25 }}>{p.goal}</ThemedText>
        </View>
      </ScrollView>

      <View style={[S.micArea, { paddingBottom: insets.bottom + SPACE.xl }]}>
        <ArtBackdrop source={ART.learn} offsetY={-120} scale={1.3} />
        <Pressable
          onPress={handleMicPress}
          accessibilityRole="button"
          accessibilityLabel={recording ? 'Stop recording and check' : 'Start recording'}
        >
          {({ pressed }) => (
            <Animated.View style={[S.micRing, { transform: [{ scale: pulseAnim }] }]}>
              <View style={[S.micButton, { backgroundColor: recording ? C.danger : C.onArt, opacity: pressed ? 0.85 : 1 }]}>
                <Ionicons name={recording ? 'stop' : 'mic'} size={32} color={recording ? C.onArt : LIGHT.accent} />
              </View>
            </Animated.View>
          )}
        </Pressable>
        <ThemedText variant="subhead" tone="onArt">
          {recording ? 'Listening. Tap to stop.' : 'Tap and say it out loud'}
        </ThemedText>
      </View>
    </View>
  );
}

const S = StyleSheet.create({
  header:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SPACE.gutter, paddingBottom: SPACE.md },
  content:   { paddingHorizontal: SPACE.gutter, paddingTop: SPACE.group, paddingBottom: SPACE.xl },
  center:    { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACE.xl },
  micArea:   {
    alignItems: 'center', gap: SPACE.md, paddingTop: SPACE.xl, overflow: 'hidden',
    borderTopLeftRadius: RADIUS.sheet, borderTopRightRadius: RADIUS.sheet, borderCurve: 'continuous',
  },
  micRing:   { width: 124, height: 124, borderRadius: 62, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)' },
  micButton: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center' },
});
