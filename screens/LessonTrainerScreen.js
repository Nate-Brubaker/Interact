import { useState, useRef, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Animated,
  ActivityIndicator, Alert, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  useAudioRecorder, useAudioRecorderState,
  requestRecordingPermissionsAsync, setAudioModeAsync,
} from 'expo-audio';
import * as FileSystem from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../lib/theme';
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
  const unitColor  = unit?.color ?? '#6366F1';

  useEffect(() => {
    mountedRef.current = true;
    requestRecordingPermissionsAsync().then(({ granted }) => {
      if (!granted && mountedRef.current) {
        Alert.alert('Microphone access needed', 'Please enable microphone access in Settings.');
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
      Alert.alert('Processing failed', 'Try speaking again.');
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

  const p        = lesson.practices?.[practiceIndex] ?? {};
  const micColor = phase === 'recording' ? '#EF4444' : unitColor;

  // ── Processing ──────────────────────────────────────────────────────────────

  if (phase === 'processing') {
    return (
      <View style={[S.root, { backgroundColor: C.bg, paddingTop: insets.top }]}>
        <View style={S.centeredContainer}>
          <ActivityIndicator size="large" color={unitColor} />
          <Text style={[S.statusText, { color: C.textMuted, marginTop: 16 }]}>Evaluating...</Text>
        </View>
      </View>
    );
  }

  // ── Pass ────────────────────────────────────────────────────────────────────

  if (phase === 'pass') {
    return (
      <View style={[S.root, { backgroundColor: C.bg, paddingTop: insets.top }]}>
        <View style={S.centeredContainer}>
          <View style={[S.resultCircle, { backgroundColor: '#22C55E18', borderColor: '#22C55E55' }]}>
            <Ionicons name="checkmark-circle" size={64} color="#22C55E" />
          </View>
          <Text style={[S.resultTitle, { color: C.text }]}>Nice work!</Text>
          <Text style={[S.resultSubtitle, { color: C.textMuted }]}>{feedback}</Text>
        </View>
      </View>
    );
  }

  // ── Fail ────────────────────────────────────────────────────────────────────

  if (phase === 'fail') {
    return (
      <View style={[S.root, { backgroundColor: C.bg, paddingTop: insets.top }]}>
        <View style={S.centeredContainer}>
          <View style={[S.resultCircle, { backgroundColor: '#F59E0B18', borderColor: '#F59E0B55' }]}>
            <Ionicons name="refresh-circle" size={64} color="#F59E0B" />
          </View>
          <Text style={[S.resultTitle, { color: C.text }]}>Not quite</Text>
          <Text style={[S.resultSubtitle, { color: C.textMuted }]}>{feedback}</Text>
          <TouchableOpacity onPress={handleTryAgain} style={[S.resultBtn, { backgroundColor: unitColor }]}>
            <Ionicons name="refresh" size={16} color="#fff" style={{ marginRight: 6 }} />
            <Text style={S.resultBtnLabel}>Try Again</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleContinue} style={{ marginTop: 16 }}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: C.textMuted }}>Skip for now</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ── Ready / Recording ───────────────────────────────────────────────────────

  return (
    <View style={[S.root, { backgroundColor: C.bg }]}>
      <View style={[S.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => navigation.popToTop()} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <Ionicons name="close" size={24} color={C.textMuted} />
        </TouchableOpacity>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={S.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={[S.scenarioCard, { backgroundColor: dark ? '#1E293B' : '#fff' }]}>
          <Text style={[S.cardLabel, { color: dark ? '#64748B' : '#94A3B8' }]}>THE SCENARIO</Text>
          <Text style={[S.scenarioText, { color: C.text }]}>{p.scenario}</Text>
        </View>

        {p.type === 'reword' && (
          <View style={[S.avoidCard, { backgroundColor: '#EF444412', borderColor: '#EF444440' }]}>
            <Text style={[S.cardLabel, { color: '#EF4444' }]}>AVOID THIS</Text>
            <Text style={[S.scenarioText, { color: C.text, fontStyle: 'italic' }]}>"{p.original}"</Text>
          </View>
        )}

        <View style={[S.goalCard, { backgroundColor: unitColor + '12', borderColor: unitColor + '40' }]}>
          <Text style={[S.cardLabel, { color: unitColor }]}>YOUR TASK</Text>
          <Text style={[S.goalText, { color: C.text }]}>{p.goal}</Text>
        </View>
      </ScrollView>

      <View style={[S.micArea, { paddingBottom: insets.bottom + 32 }]}>
        <Text style={[S.instructionText, { color: dark ? '#64748B' : '#94A3B8' }]}>
          {phase === 'ready' ? 'Tap to speak' : 'Tap to send'}
        </Text>
        <TouchableOpacity onPress={handleMicPress} activeOpacity={0.8}>
          <Animated.View style={[S.micRing, {
            backgroundColor: micColor + '18',
            transform: [{ scale: pulseAnim }],
          }]}>
            <View style={[S.micButton, { backgroundColor: micColor }]}>
              <Ionicons name={phase === 'recording' ? 'stop' : 'mic'} size={32} color="#fff" />
            </View>
          </Animated.View>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1 },

  header: { paddingHorizontal: 20, paddingBottom: 12 },

  scrollContent: { padding: 20, gap: 16 },

  scenarioCard: {
    borderRadius: 20, padding: 20,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 10, elevation: 3,
  },
  goalCard:  { borderRadius: 20, borderWidth: 1.5, padding: 20 },
  avoidCard: { borderRadius: 20, borderWidth: 1.5, padding: 20 },

  cardLabel:    { fontSize: 10, fontWeight: '800', letterSpacing: 1.2, marginBottom: 10 },
  scenarioText: { fontSize: 17, fontWeight: '600', lineHeight: 26 },
  goalText:     { fontSize: 17, fontWeight: '700', lineHeight: 26 },

  micArea:        { alignItems: 'center', paddingTop: 8, gap: 14 },
  instructionText:{ fontSize: 13, fontWeight: '600' },
  micRing:        { width: 120, height: 120, borderRadius: 60, alignItems: 'center', justifyContent: 'center' },
  micButton:      { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center' },

  centeredContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  statusText:        { fontSize: 16, fontWeight: '500' },

  resultCircle:   { width: 120, height: 120, borderRadius: 60, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginBottom: 28 },
  resultTitle:    { fontSize: 28, fontWeight: '900', marginBottom: 10 },
  resultSubtitle: { fontSize: 16, textAlign: 'center', lineHeight: 24, marginBottom: 36 },
  resultBtn:      { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 32, paddingVertical: 16, borderRadius: 16 },
  resultBtnLabel: { fontSize: 16, fontWeight: '700', color: '#fff' },
});
