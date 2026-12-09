import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { View, ScrollView, Pressable, StyleSheet, ActivityIndicator, Animated, Alert, Easing, Modal, PanResponder, Dimensions } from 'react-native';
import SegmentedControl from '@react-native-segmented-control/segmented-control';
import { Text } from '../components/AppText';

const { width: SCREEN_W } = Dimensions.get('window');
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import {
  useAudioRecorder, useAudioRecorderState,
  requestRecordingPermissionsAsync, setAudioModeAsync,
} from 'expo-audio';
import * as FileSystem from 'expo-file-system/legacy';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { getSettings, saveSettings, INPUT_MODES, INTENSITIES, LANGUAGES, SESSION_LENGTHS, FOCUS_AREAS } from '../lib/settings';
import { useTheme, elevation, SPACE, RADIUS } from '../lib/theme';
import { Row, Line, ThemedText, SectionHeader, SwitchRow, Block, Button, Meter, ArtScreen, ArtHero, ArtBackdrop, Portrait, IconButton } from '../components/ui';
import { ART } from '../constants/art';
import { StatusBar } from 'expo-status-bar';
import { getProfile, calculateAge } from '../lib/profile';
import { saveSession } from '../lib/api';
import { useData } from '../lib/DataContext';

const WAV_RECORDING_OPTIONS = {
  extension: '.wav',
  sampleRate: 16000,
  numberOfChannels: 1,
  bitRate: 256000,
  isMeteringEnabled: true,
  android: { outputFormat: 'default', audioEncoder: 'default' },
  ios: {
    outputFormat: 'lpcm',
    audioQuality: 96,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  web: { mimeType: 'audio/wav', bitsPerSecond: 256000 },
};

const SPEECH_DB      = -35;
const SILENCE_DB     = -42;
const SILENCE_MS     = 1500;
const MIN_SPEECH_MS  = 500;  // must speak for this long before silence detection activates
const MAX_RECORD_MS  = 60000;
const COUNTDOWN_S    = 20;

const OPENAI_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY?.trim();

// ─── Scenarios ────────────────────────────────────────────────────────────────

const SCENARIOS = [
  { id: 'job_interview', label: 'Job Interview',    desc: 'Answer tough interview questions',        icon: 'briefcase-outline',  color: '#6366F1', person: 'Marcus', role: 'hiring manager', opener: "So, walk me through your background. Keep it short." },
  { id: 'networking',    label: 'Networking Event', desc: 'Meet professionals and make connections', icon: 'people-outline',     color: '#10B981', person: 'Dana', role: 'product director', opener: "I've got a few minutes. What brings you here tonight?" },
  { id: 'small_talk',    label: 'Small Talk',       desc: 'Chat comfortably with a stranger',        icon: 'chatbubble-outline', color: '#F59E0B', person: 'Alex', role: 'stranger in line', opener: "This line is not moving at all, is it?" },
  { id: 'new_friends',   label: 'Making Friends',   desc: 'Meet someone new at a social gathering',  icon: 'person-add-outline', color: '#3B82F6', person: 'Sam', role: 'guest at a party', opener: "Hey, I don't think we've met. How do you know everyone?" },
  { id: 'difficult',     label: 'Difficult Convo',  desc: 'Practice assertive communication',        icon: 'flash-outline',      color: '#EF4444', person: 'Chris', role: 'coworker', opener: "Got a minute? We need to talk about the deadline." },
];

const FIRST_MEETING_SCENARIOS = new Set(['networking', 'small_talk', 'new_friends']);

function getRolePrompt(id) {
  return {
    job_interview: `You are Marcus, a senior engineering manager at a mid-size tech company. You've interviewed hundreds of candidates and have little patience for vague, rehearsed, or buzzword-heavy answers. You're not mean, but you're direct, if an answer is weak you say so. You interrupt or redirect if someone starts rambling. You have high standards and the candidate needs to earn your respect.`,
    first_date:    `You are Jamie, on a first date at a coffee shop. You're genuinely interested but not a pushover, if the conversation gets boring or one-sided you'll say so. You're witty, a little sarcastic, and quick to call out awkward silences or weird comments. You want the date to go well but you're not going to fake it.`,
    networking:    `You are Dana, a product director at a startup. You're at a networking event and have about five minutes before you need to move on. You're friendly but busy, if someone is wasting your time with small talk you'll steer it somewhere useful. You respect people who are direct and know what they want.`,
    small_talk:    `You are a regular person, let's say Alex, waiting in line or sitting nearby somewhere. You're open to chatting but have normal human reactions: if someone is weird or dull you'll give short answers and mentally check out. If the conversation is good you'll open up.`,
    new_friends:   `You are Sam, meeting someone new at a friend's party. You're warm but not a golden retriever, you won't just agree with everything. If someone is being awkward or weird you'll notice and react like a normal person would. You want to actually connect, not just exchange pleasantries.`,
    difficult:     `You are a colleague named Chris who needs to have a hard conversation, maybe about a missed deadline, a conflict, or a performance issue. You stay calm but you're firm. You don't accept non-answers or deflection. If the other person tries to dodge the issue or gets defensive, you push back clearly.`,
  }[id] ?? 'You are having a casual conversation. Be a real human, imperfect, direct, and honest.';
}

function buildProfileContext(scenarioId, profile) {
  if (!profile) return '';
  if (FIRST_MEETING_SCENARIOS.has(scenarioId)) {
    return `\nYou don't know this person's name yet, ask for it naturally early in the conversation if the opportunity arises. Do NOT use "[Name]" or any placeholder.`;
  }
  if (!profile.firstName) return '';
  const age = calculateAge(profile.dob);
  const name = [profile.firstName, profile.lastName].filter(Boolean).join(' ');
  return `\nThe person you're speaking with is ${name}${age ? `, ${age} years old` : ''}. Use their name naturally where it fits, don't overdo it.`;
}

function buildBehaviorContext(settings) {
  if (!settings) return '';
  let ctx = '';

  const intensity = settings.intensity ?? INTENSITIES.STANDARD;
  if (intensity === INTENSITIES.RELAXED) {
    ctx += '\nBe patient and forgiving. Give the user time to think. Acknowledge genuine strengths before pointing out weaknesses. Avoid being overly critical.';
  } else if (intensity === INTENSITIES.STANDARD) {
    ctx += '\nHave balanced standards. Call out weak or vague answers directly without sugarcoating.';
  } else if (intensity === INTENSITIES.CHALLENGING) {
    ctx += '\nBe extremely critical and demanding. Aggressively challenge every weak or vague answer, do not let anything slide. Call out weaknesses directly.';
  } else if (intensity === INTENSITIES.REALISTIC) {
    ctx += '\nBe extremely demanding with very high standards. React completely naturally, no coaching commentary whatsoever. Just be the person in this scenario, a tough one.';
  }

  if (settings.language === LANGUAGES.SPANISH) {
    ctx += '\nConduct the entire conversation in Spanish only.';
  } else if (settings.language === LANGUAGES.FRENCH) {
    ctx += '\nConduct the entire conversation in French only.';
  }

  if (settings.focusArea) {
    const areaMap = { confidence: 'confidence', clarity: 'clarity and articulation', energy: 'energy and enthusiasm', specificity: 'specificity and use of concrete examples', activeListening: 'active listening' };
    ctx += `\nPay particular attention to the user's ${areaMap[settings.focusArea] ?? settings.focusArea}. React more visibly when it is strong or weak.`;
  }

  return ctx;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso) {
  const d = new Date(iso);
  const days = Math.floor((Date.now() - d) / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7)  return `${days}d ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function extractJSON(raw) {
  let s = raw
    .replace(/```(?:json)?\s*/gi, '')
    .replace(/```/g, '')
    .replace(/[""]/g, '"')
    .trim();
  const start = s.search(/[{[]/);
  const end = Math.max(s.lastIndexOf('}'), s.lastIndexOf(']'));
  if (start !== -1 && end !== -1) s = s.slice(start, end + 1);
  return JSON.parse(s);
}

// ─── API helpers ──────────────────────────────────────────────────────────────

async function fetchGPT(messages, model = 'gpt-4o', maxTokens = 200) {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${OPENAI_KEY}` },
    body: JSON.stringify({ model, messages, max_tokens: maxTokens }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(`OpenAI ${res.status}: ${err?.error?.message ?? 'unknown error'}`);
  }
  return res.json();
}

async function getOpeningLine(scenarioId, profile, settings) {
  const system = getRolePrompt(scenarioId) + buildProfileContext(scenarioId, profile) + buildBehaviorContext(settings);
  const data = await fetchGPT([
    { role: 'system', content: system },
    { role: 'user',   content: 'Open the conversation naturally in 1-2 sentences. Sound like a real person, not scripted. End with a direct question so the other person knows what to respond to. Reply with only that opening.' },
  ], 'gpt-4o', 120);
  return data.choices[0].message.content.trim();
}

async function processAudioTurn(base64Audio, ext, scenarioId, history, profile, settings) {
  const systemPrompt = `${getRolePrompt(scenarioId)}${buildProfileContext(scenarioId, profile)}${buildBehaviorContext(settings)}

Stay in character at all times. You are also secretly scoring the user's speech delivery.

Return a JSON object with EXACTLY these fields, no extra fields, no prose outside the JSON:
- "unclear": true ONLY if the audio is physically inaudible or totally unintelligible. If you can make out any words, set this to false. If true, all other fields are null.
- "endConversation": true if the user is being offensive/rude to you, OR if they are clearly not engaging (repeating one word, saying random letters, gibberish, one-syllable non-answers two turns in a row). If true, write a short in-character goodbye that fits the situation and set analysis fields to null.
- "reply": Respond as your character, a real, specific human, not a generic assistant. Use contractions, incomplete thoughts, natural reactions. React to what they ACTUALLY said, don't be generic. If their answer is weak, vague, or off-topic, say so bluntly. If it's good, acknowledge it briefly then push further. Do NOT be encouraging for bad answers. Do NOT always end with a question, sometimes a short reaction is enough and a follow-up comes naturally. Vary your sentence length. (null if unclear)
- "userTranscript": exact verbatim transcription of what the user said (null if unclear)
- "userSummary": 6-10 word summary of what the user said (null if unclear)
- "analysis": { "fillerWords": [array of filler words used], "pace": "too fast"|"good"|"too slow", "confidence": 1-10, "confidenceNote": "one sentence, why this confidence score, quote specific words or tone", "clarity": 1-10, "clarityNote": "one sentence, why this clarity score, e.g. mumbling, trailing off, clear articulation", "energy": 1-10, "energyNote": "one sentence, why this energy score, reference their vocal tone/pace/engagement", "specificity": 1-10, "specificityNote": "one sentence, why this specificity score, quote or reference what was vague or specific", "activeListening": 1-10, "activeListeningNote": "one sentence, did they respond to what was actually asked or give a generic answer, be specific" } (null if unclear)

Return ONLY valid JSON. No extra text.`;

  const data = await fetchGPT(
    [
      { role: 'system', content: systemPrompt },
      ...history,
      {
        role: 'user',
        content: [
          { type: 'input_audio', input_audio: { data: base64Audio, format: ext } },
          { type: 'text', text: 'Respond to what I just said.' },
        ],
      },
    ],
    'gpt-4o-audio-preview',
    600,
  );

  const raw = data.choices[0].message.content.trim();
  try {
    return extractJSON(raw);
  } catch {
    return { reply: raw, userSummary: 'spoke', analysis: { fillerWords: [], pace: 'good', confidence: 7, notes: '' } };
  }
}

async function generateStats(scenarioId, analyses) {
  const scenarioLabel = SCENARIOS.find(s => s.id === scenarioId)?.label ?? scenarioId;
  const data = await fetchGPT(
    [
      {
        role: 'user',
        content:
          `These are per-turn speech analyses from a "${scenarioLabel}" practice conversation:\n` +
          JSON.stringify(analyses.map(a => ({
            fillerWords:        Array.isArray(a?.fillerWords) ? a.fillerWords : [],
            pace:               a?.pace ?? null,
            confidence:         a?.confidence ?? null,
            confidenceNote:     a?.confidenceNote ?? null,
            clarity:            a?.clarity ?? null,
            clarityNote:        a?.clarityNote ?? null,
            energy:             a?.energy ?? null,
            energyNote:         a?.energyNote ?? null,
            specificity:        a?.specificity ?? null,
            specificityNote:    a?.specificityNote ?? null,
            activeListening:    a?.activeListening ?? null,
            activeListeningNote:a?.activeListeningNote ?? null,
            responseTimeMs:     a?.responseTimeMs ?? null,
            userSummary:        typeof a?.userSummary === 'string' ? a.userSummary : null,
          }))) +
          `\n\nEach turn may include "responseTimeMs", ms the user took to respond after the AI finished. ` +
          `Under 3000ms = quick, 3000-6000ms = normal, over 6000ms = slow.\n\n` +
          `Return a JSON object with:\n` +
          `- "grade": letter grade A+ to F\n` +
          `- "gradeDesc": one sentence describing the grade\n` +
          `- "totalFillers": number\n` +
          `- "topFillers": top 2-3 filler words as a string (e.g. "um, like")\n` +
          `- "pace": overall pace summary string\n` +
          `- "avgConfidence": number 1-10 rounded to 1 decimal\n` +
          `- "avgClarity": number 1-10 rounded to 1 decimal, how clear and easy to understand\n` +
          `- "avgEnergy": number 1-10 rounded to 1 decimal, vocal engagement, not monotone\n` +
          `- "avgSpecificity": number 1-10 rounded to 1 decimal, concrete examples vs vague answers\n` +
          `- "avgActiveListening": number 1-10 rounded to 1 decimal, responded to what was actually said vs generic answers\n` +
          `- "firstImpression": number 1-10, strength of the user's very first response only\n` +
          `- "firstImpressionNote": one sentence, specific reasoning for the firstImpression score, reference what they actually said in turn 1\n` +
          `- "statBreakdowns": object with keys "confidence","clarity","energy","specificity","activeListening","firstImpression". Each value is an array of 1-3 NOTABLE moments only, skip average/unremarkable turns. Each item: { "moment": "specific description of what happened and why it affected the score", "quality": "good"|"poor", "suggestion": "a better alternative phrase they could have used, ONLY include this field for poor word-choice moments, omit otherwise" }\n` +
          `- "avgResponseTime": average response time in seconds (1 decimal), or null if no data\n` +
          `- "responsivenessNote": one sentence about how quickly they responded\n` +
          `- "strongestMoment": string\n` +
          `- "improvements": array of exactly 2 strings\n` +
          `- "overallAssessment": 2-sentence paragraph\n\n` +
          `Return ONLY valid JSON.`,
      },
    ],
    'gpt-4o',
    1400,
  );
  const raw = data.choices[0].message.content.trim();
  try {
    return extractJSON(raw);
  } catch (e) {
    throw new Error('Could not parse stats: ' + e.message + '\n\nRaw: ' + raw.slice(0, 200));
  }
}

// ─── Small animated components ────────────────────────────────────────────────

function WaveBars({ active }) {
  const { colors: C } = useTheme();
  const REST = [0.3, 0.6, 0.9, 0.5, 0.75, 1, 0.55, 0.8, 0.4, 0.25];
  const bars = useRef(REST.map(v => new Animated.Value(v))).current;
  const loopsRef = useRef([]);
  useEffect(() => {
    loopsRef.current.forEach(l => l?.stop());
    if (active) {
      loopsRef.current = bars.map((bar, i) => {
        const dur = 280 + (i % 5) * 60;
        const loop = Animated.loop(
          Animated.sequence([
            Animated.timing(bar, { toValue: 1,    duration: dur, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
            Animated.timing(bar, { toValue: 0.08, duration: dur, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
          ])
        );
        loop.start();
        return loop;
      });
    } else {
      loopsRef.current = [];
      bars.forEach((bar, i) =>
        Animated.spring(bar, { toValue: REST[i], useNativeDriver: true }).start()
      );
    }
  }, [active]);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, height: 48 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {bars.map((bar, i) => (
        <Animated.View
          key={i}
          style={{
            width: 5, height: 44, borderRadius: 3,
            backgroundColor: C.accent,
            transform: [{ scaleY: bar }],
          }}
        />
      ))}
    </View>
  );
}

function FadeSlide({ fromRight = false, delay = 0, children }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(anim, {
      toValue: 1, useNativeDriver: true,
      tension: 60, friction: 10, delay,
    }).start();
  }, []);
  return (
    <Animated.View style={{
      opacity: anim,
      transform: [{
        translateX: anim.interpolate({ inputRange: [0, 1], outputRange: [fromRight ? 18 : -18, 0] }),
      }],
    }}>
      {children}
    </Animated.View>
  );
}

// ─── Report helpers ───────────────────────────────────────────────────────────

const STAT_LABELS = {
  confidence: 'Confidence', clarity: 'Clarity', energy: 'Energy',
  specificity: 'Specificity', activeListening: 'Active listening', firstImpression: 'First impression',
};
const SCORE_KEYS = ['confidence', 'clarity', 'energy', 'specificity', 'activeListening', 'firstImpression'];

function cap(str) {
  return str ? str[0].toUpperCase() + str.slice(1) : str;
}

// "Hiring manager, job interview"
function castLine(sc) {
  return `${cap(sc.role)}, ${sc.label.toLowerCase()}`;
}

function gradeTone(g) {
  if (g?.startsWith('A')) return 'success';
  if (g?.startsWith('B')) return 'accent';
  if (g?.startsWith('C')) return 'warning';
  return 'danger';
}

function paceWord(pace) {
  const p = pace?.toLowerCase() ?? '';
  return p.includes('fast') ? 'Fast' : p.includes('slow') ? 'Slow' : 'Good';
}

// Live stats (from analysis) and saved sessions store the same report under
// different keys. Normalize both into one shape for renderReport.
function reportFromStats(st) {
  return {
    grade: st.grade, gradeDesc: st.gradeDesc,
    scores: {
      confidence: st.avgConfidence, clarity: st.avgClarity, energy: st.avgEnergy,
      specificity: st.avgSpecificity, activeListening: st.avgActiveListening, firstImpression: st.firstImpression,
    },
    fillers: st.totalFillers ?? 0, topFillers: st.topFillers, pace: st.pace,
    responseTime: st.avgResponseTime, responsivenessNote: st.responsivenessNote,
    strongestMoment: st.strongestMoment, improvements: st.improvements, overallAssessment: st.overallAssessment,
  };
}

function reportFromSession(sesh) {
  const sd = sesh.stats_json ?? {};
  return {
    grade: sesh.grade ?? sd.grade, gradeDesc: sd.gradeDesc,
    scores: {
      confidence: sesh.avg_confidence, clarity: sesh.avg_clarity, energy: sesh.avg_energy,
      specificity: sesh.avg_specificity, activeListening: sesh.avg_active_listening, firstImpression: sd.firstImpression,
    },
    fillers: sd.totalFillers ?? sesh.total_fillers ?? 0, topFillers: sd.topFillers, pace: sd.pace,
    responseTime: sesh.avg_response_time, responsivenessNote: sd.responsivenessNote,
    strongestMoment: sd.strongestMoment, improvements: sd.improvements, overallAssessment: sd.overallAssessment,
  };
}

// ─── Training settings: a checkmark list, the platform's single-choice idiom ──

function ChoiceRows({ options, selected, onChange }) {
  const { colors: C } = useTheme();
  return options.map((opt, i) => {
    const sel = selected === opt.id;
    return (
      <Row
        key={String(opt.id ?? 'none')}
        onPress={() => onChange(opt.id)}
        last={i === options.length - 1}
        accessibilityRole="radio"
        accessibilityState={{ checked: sel }}
        accessibilityLabel={opt.desc ? `${opt.label}. ${opt.desc}` : opt.label}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md }}>
          <View style={{ flex: 1 }}>
            <ThemedText>{opt.label}</ThemedText>
            {opt.desc ? <ThemedText variant="footnote" style={{ marginTop: 2 }}>{opt.desc}</ThemedText> : null}
          </View>
          <View style={{ width: 22 }}>
            {sel ? <Ionicons name="checkmark" size={22} color={C.accent} /> : null}
          </View>
        </View>
      </Row>
    );
  });
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function TrainerScreen() {
  const { dark, colors: C } = useTheme();
  const S = useMemo(() => makeStyles(C), [C]);

  const [profileAvatarUri, setProfileAvatarUri] = useState(null);
  const [phase, setPhase] = useState('selecting');
  const [featuredId, setFeaturedId] = useState(SCENARIOS[0].id);
  const [scenario, setScenario] = useState(null);
  const [messages, setMessages] = useState([]);
  const [gptHistory, setGptHistory] = useState([]);
  const [analyses, setAnalyses] = useState([]);
  const [stats, setStats] = useState(null);
  const [recStatus, setRecStatus] = useState('idle');
  const [inputMode, setInputMode] = useState(INPUT_MODES.AUTO_VAD);
  const [countdown, setCountdown] = useState(COUNTDOWN_S);
  const [responseElapsed, setResponseElapsed] = useState(0);
  const [earlyEnded, setEarlyEnded] = useState(false);
  const [selectedStat, setSelectedStat] = useState(null);
  const [fillerCount, setFillerCount] = useState(0);
  const [trainSettingsOpen, setTrainSettingsOpen] = useState(false);
  const [trainSettings, setTrainSettings] = useState(null);
  const { sessions: recentSessions, reload: reloadData } = useData();
  const [sessionDetailOpen, setSessionDetailOpen] = useState(false);
  const [sessionDetailData, setSessionDetailData] = useState(null);

  const insets      = useSafeAreaInsets();
  const navigation  = useNavigation();
  const recorder    = useAudioRecorder(WAV_RECORDING_OPTIONS);
  const recorderState = useAudioRecorderState(recorder, 150);
  const scrollRef   = useRef(null);

  // Animation refs
  const cardAnims    = useRef(SCENARIOS.map(() => new Animated.Value(0))).current;
  const headerAnim   = useRef(new Animated.Value(0)).current;
  const gradeAnim    = useRef(new Animated.Value(0)).current;
  const statsAnims   = useRef(Array.from({ length: 9 }, () => new Animated.Value(0))).current;
  const ringAnim     = useRef(new Animated.Value(0)).current;
  const ringLoopRef  = useRef(null);
  const modalY          = useRef(new Animated.Value(600)).current;
  const dismissRef      = useRef(null);
  const closeModalRef   = useRef(null);
  const modalPan        = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder:  () => true,
    onPanResponderMove: (_, g) => { modalY.setValue(g.dy); },
    onPanResponderRelease: (_, g) => {
      if (g.dy > 80 || g.vy > 0.5) {
        Animated.timing(modalY, { toValue: 800, duration: 220, useNativeDriver: true })
          .start(() => dismissRef.current?.());
      } else {
        Animated.spring(modalY, { toValue: 0, tension: 65, friction: 11, useNativeDriver: true }).start();
      }
    },
  })).current;

  // Separate refs for session detail sheet (so stat breakdown modal can open on top without conflict)
  const sessionModalY    = useRef(new Animated.Value(600)).current;
  const sessionDismissRef = useRef(null);
  const sessionCloseRef   = useRef(null);
  const sessionModalPan   = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder:  () => true,
    onPanResponderMove: (_, g) => { if (g.dy > 0) sessionModalY.setValue(g.dy); },
    onPanResponderRelease: (_, g) => {
      if (g.dy > 80 || g.vy > 0.5) {
        Animated.timing(sessionModalY, { toValue: 800, duration: 220, useNativeDriver: true })
          .start(() => sessionDismissRef.current?.());
      } else {
        Animated.spring(sessionModalY, { toValue: 0, tension: 65, friction: 11, useNativeDriver: true }).start();
      }
    },
  })).current;
  const breakdownStatsRef   = useRef(null);
  const breakdownModalY     = useRef(new Animated.Value(600)).current;
  const breakdownDismissRef = useRef(null);
  const breakdownCloseRef   = useRef(null);
  const breakdownModalPan   = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder:  () => true,
    onPanResponderMove: (_, g) => { if (g.dy > 0) breakdownModalY.setValue(g.dy); },
    onPanResponderRelease: (_, g) => {
      if (g.dy > 80 || g.vy > 0.5) {
        Animated.timing(breakdownModalY, { toValue: 800, duration: 220, useNativeDriver: true })
          .start(() => breakdownDismissRef.current?.());
      } else {
        Animated.spring(breakdownModalY, { toValue: 0, tension: 65, friction: 11, useNativeDriver: true }).start();
      }
    },
  })).current;

  // Recording timing refs
  const recordingStartRef  = useRef(null);
  const responseShownAtRef = useRef(null); // when AI text appears (for mode 3 timer)
  const speechStartRef     = useRef(null); // when user taps mic (mode 3)
  const speechDetectedRef  = useRef(false);
  const silenceStartRef    = useRef(null);
  const autoStoppingRef    = useRef(false);
  const maxRecTimerRef     = useRef(null);
  const countdownTimerRef  = useRef(null);
  const responseTimerRef   = useRef(null);
  const autoStartTimerRef  = useRef(null);
  const typewriterRef      = useRef(null);
  const profileRef         = useRef(null);
  const settingsRef        = useRef(null);
  const turnCountRef       = useRef(0);
  const analysesRef        = useRef([]);

  // Mirror refs
  const inputModeRef  = useRef(INPUT_MODES.AUTO_VAD);
  const recStatusRef  = useRef('idle');
  useEffect(() => { inputModeRef.current = inputMode; }, [inputMode]);
  useEffect(() => { recStatusRef.current = recStatus; }, [recStatus]);

  // Drive the stat breakdown sheet open/close via useEffect so it works
  // reliably on Android (onShow is not dependable for transparent modals)
  useEffect(() => {
    if (selectedStat !== null) {
      breakdownDismissRef.current = () => { setSelectedStat(null); breakdownModalY.setValue(600); };
      breakdownCloseRef.current   = () => {
        Animated.timing(breakdownModalY, { toValue: 600, duration: 280, useNativeDriver: true })
          .start(() => breakdownDismissRef.current?.());
      };
      breakdownModalY.setValue(600);
      Animated.spring(breakdownModalY, { toValue: 0, tension: 65, friction: 11, useNativeDriver: true }).start();
    }
  }, [selectedStat]);

  useFocusEffect(
    useCallback(() => {
      getSettings().then(s => setInputMode(s.inputMode));
      AsyncStorage.getItem('profile_avatar_uri').then(uri => { if (uri) setProfileAvatarUri(uri); });
    }, [])
  );

  // Load recent sessions whenever selecting screen is shown
  useEffect(() => {
    if (phase === 'selecting') {
      reloadData();
    }
  }, [phase]);

  // Stats entrance
  useEffect(() => {
    if (phase === 'stats') {
      gradeAnim.setValue(0);
      statsAnims.forEach(a => a.setValue(0));
      Animated.sequence([Animated.spring(gradeAnim, {
        toValue: 1,
        tension: 40,
        friction: 6,
        useNativeDriver: true
      }), Animated.stagger(70, statsAnims.map(a => Animated.spring(a, {
        toValue: 1,
        tension: 55,
        friction: 9,
        useNativeDriver: true
      })))]).start();
    }
  }, [phase]);

  // Mic ring pulse (mode 3 recording)
  useEffect(() => {
    ringLoopRef.current?.stop();
    if (recStatus === 'recording' && inputMode === INPUT_MODES.PUSH_TO_SPEAK) {
      ringAnim.setValue(0);
      ringLoopRef.current = Animated.loop(Animated.timing(ringAnim, {
        toValue: 1,
        duration: 900,
        useNativeDriver: true,
        easing: Easing.out(Easing.ease)
      }));
      ringLoopRef.current.start();
    } else { ringAnim.setValue(0); }
    return () => ringLoopRef.current?.stop();
  }, [recStatus, inputMode]);

  // VAD silence detection (mode 1)
  useEffect(() => {
    if (inputModeRef.current !== INPUT_MODES.AUTO_VAD) return;
    if (recStatusRef.current !== 'recording') return;
    const db = recorderState.metering ?? -160;
    if (!speechDetectedRef.current && db > SPEECH_DB) {
      speechDetectedRef.current = true;
      speechStartRef.current = Date.now();
      silenceStartRef.current = null;
    }
    if (speechDetectedRef.current) {
      if (db < SILENCE_DB) {
        // Don't trigger silence stop until user has spoken for at least MIN_SPEECH_MS -
        // prevents a brief noise from immediately stopping the recording
        const spokenMs = speechStartRef.current ? Date.now() - speechStartRef.current : 0;
        if (spokenMs < MIN_SPEECH_MS) return;
        if (!silenceStartRef.current) silenceStartRef.current = Date.now();
        else if (Date.now() - silenceStartRef.current > SILENCE_MS && !autoStoppingRef.current) {
          autoStoppingRef.current = true;
          stopRecording();
        }
      } else {
        silenceStartRef.current = null;
      }
    }
  }, [recorderState.metering]);

  // Countdown (mode 2)
  useEffect(() => {
    if (inputMode !== INPUT_MODES.AUTO_COUNTDOWN || recStatus !== 'recording') {
      clearInterval(countdownTimerRef.current);
      return;
    }
    setCountdown(COUNTDOWN_S);
    countdownTimerRef.current = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(countdownTimerRef.current);
          if (!autoStoppingRef.current) { autoStoppingRef.current = true; stopRecording(); }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(countdownTimerRef.current);
  }, [recStatus, inputMode]);

  // Response timer (mode 3): counts up while user is idle after seeing AI text
  useEffect(() => {
    clearInterval(responseTimerRef.current);
    if (inputMode !== INPUT_MODES.PUSH_TO_SPEAK || phase !== 'conversation' || recStatus !== 'idle') {
      if (recStatus !== 'idle') setResponseElapsed(0);
      return;
    }
    responseTimerRef.current = setInterval(() => setResponseElapsed(p => p + 1), 1000);
    return () => clearInterval(responseTimerRef.current);
  }, [recStatus, inputMode, phase]);

  // ── Sheet scaffolding (shared by every bottom sheet on this screen) ──────────

  function renderSheet(y, close, pan, children, dim = 0.4) {
    return (
      <View style={{ flex: 1, justifyContent: 'flex-end' }} pointerEvents="box-none">
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: C.shadow, opacity: y.interpolate({ inputRange: [0, 600], outputRange: [dim, 0], extrapolate: 'clamp' }) }]}
        />
        <Pressable style={{ flex: 1 }} onPress={close} accessibilityRole="button" accessibilityLabel="Close" />
        <Animated.View style={[S.sheet, { transform: [{ translateY: y.interpolate({ inputRange: [0, 800], outputRange: [0, 800], extrapolateLeft: 'clamp' }) }] }]}>
          <View style={S.grabArea} {...pan.panHandlers}>
            <View style={S.grabber} />
          </View>
          {children}
        </Animated.View>
      </View>
    );
  }

  function renderSheetHeader(title, detail, close, scenarioId) {
    return (
      <View style={S.sheetHeader}>
        {scenarioId ? <Portrait scenarioId={scenarioId} size={44} /> : null}
        <View style={{ flex: 1 }}>
          <ThemedText variant="title" accessibilityRole="header">{title}</ThemedText>
          {detail ? <ThemedText variant="footnote" style={{ marginTop: 2 }}>{detail}</ThemedText> : null}
        </View>
        <Pressable onPress={close} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close">
          <Ionicons name="close" size={24} color={C.textSec} />
        </Pressable>
      </View>
    );
  }

  // ── The report: grade, scores, delivery, notes. Live results and history ──

  function renderReport(rep, breakdownSource, { showGrade = true } = {}) {
    const tone = gradeTone(rep.grade);
    const facts = [
      { label: 'Filler words', value: String(rep.fillers), note: rep.topFillers ? `Most often: ${rep.topFillers}` : null },
      { label: 'Pace', value: paceWord(rep.pace) },
      rep.responseTime != null && {
        label: 'Response time', value: `${rep.responseTime}s average`,
        tone: rep.responseTime > 6 ? 'danger' : 'success', note: rep.responsivenessNote,
      },
    ].filter(Boolean);

    return (
      <>
        {showGrade && <Block>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: SPACE.md }}>
            <ThemedText variant="display" tone={tone} style={S.gradeText}>{rep.grade ?? '-'}</ThemedText>
            <ThemedText variant="subhead" style={{ flex: 1, paddingBottom: 12 }}>Overall grade</ThemedText>
          </View>
          {rep.gradeDesc ? <ThemedText variant="body" tone="textSec" style={{ marginTop: SPACE.sm, lineHeight: 25 }}>{rep.gradeDesc}</ThemedText> : null}
        </Block>}

        <SectionHeader first={!showGrade} detail="out of 10, tap for moments">Scores</SectionHeader>
        {SCORE_KEYS.map((k, i) => {
          const v = rep.scores[k];
          const num = typeof v === 'number';
          const low = num && v < 6;
          return (
            <Row
              key={k}
              last={i === SCORE_KEYS.length - 1}
              onPress={() => { breakdownStatsRef.current = breakdownSource; setSelectedStat(k); }}
              accessibilityLabel={`${STAT_LABELS[k]}, ${v ?? 'no score'} out of 10. Show moments.`}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <ThemedText style={{ flex: 1 }}>{STAT_LABELS[k]}</ThemedText>
                <ThemedText variant="heading" tone={low ? 'warning' : 'accent'}>{num ? v.toFixed(1) : '-'}</ThemedText>
                <Ionicons name="chevron-forward" size={16} color={C.textMuted} style={{ marginLeft: SPACE.sm }} />
              </View>
              {num ? <View style={{ marginTop: SPACE.sm, marginRight: 24 }}><Meter value={v / 10} color={low ? C.warning : C.accent} /></View> : null}
            </Row>
          );
        })}

        <SectionHeader>Delivery</SectionHeader>
        {facts.map((f, i) => (
          <Row key={f.label} last={i === facts.length - 1}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
              <ThemedText style={{ flex: 1 }}>{f.label}</ThemedText>
              <ThemedText tone={f.tone ?? 'textSec'} style={{ fontVariant: ['tabular-nums'] }}>{f.value}</ThemedText>
            </View>
            {f.note ? <ThemedText variant="footnote" style={{ marginTop: 4 }}>{f.note}</ThemedText> : null}
          </Row>
        ))}

        {rep.strongestMoment ? (
          <>
            <SectionHeader>Your best moment</SectionHeader>
            <Block><ThemedText variant="body" style={{ lineHeight: 25 }}>{rep.strongestMoment}</ThemedText></Block>
          </>
        ) : null}

        {rep.improvements?.length > 0 && (
          <>
            <SectionHeader>Work on next</SectionHeader>
            {rep.improvements.map((item, i) => (
              <Row key={i} last={i === rep.improvements.length - 1}>
                <ThemedText variant="body">{item}</ThemedText>
              </Row>
            ))}
          </>
        )}

        {rep.overallAssessment ? (
          <>
            <SectionHeader>Overall</SectionHeader>
            <Block><ThemedText variant="body" tone="textSec" style={{ lineHeight: 25 }}>{rep.overallAssessment}</ThemedText></Block>
          </>
        ) : null}
      </>
    );
  }

  // ── Stat breakdown sheet (shared between live stats and session history) ────

  function renderBreakdownBody() {
    const moments = breakdownStatsRef.current?.statBreakdowns?.[selectedStat] ?? [];
    return (
      <>
        {renderSheetHeader(STAT_LABELS[selectedStat], 'Moments from your conversation', () => breakdownCloseRef.current?.())}
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + SPACE.lg }}>
          {!moments.length ? (
            <Block style={{ paddingVertical: SPACE.md }}>
              <ThemedText variant="callout">Nothing stood out for this one.</ThemedText>
            </Block>
          ) : moments.map((m, i) => (
            <Row key={i} last={i === moments.length - 1}>
              <ThemedText variant="footnote" tone={m.quality === 'good' ? 'success' : 'danger'} style={{ fontWeight: '600' }}>
                {m.quality === 'good' ? 'Worked well' : 'Fell flat'}
              </ThemedText>
              <ThemedText variant="body" style={{ marginTop: 4 }}>{m.moment}</ThemedText>
              {m.suggestion ? (
                <View style={{ marginTop: SPACE.md }}>
                  <Line>{m.suggestion}</Line>
                  <ThemedText variant="footnote" style={{ marginTop: 4, marginLeft: Line.HANG.body }}>Try this instead</ThemedText>
                </View>
              ) : null}
            </Row>
          ))}
        </ScrollView>
      </>
    );
  }

  function renderStatBreakdownModal() {
    return (
      <Modal
        visible={selectedStat !== null}
        transparent
        animationType="none"
        onRequestClose={() => breakdownCloseRef.current?.()}
      >
        {renderSheet(breakdownModalY, () => breakdownCloseRef.current?.(), breakdownModalPan, renderBreakdownBody(), 0.45)}
      </Modal>
    );
  }

  // ── Session detail sheet ──────────────────────────────────────────────────

  function renderSessionDetailModal() {
    if (!sessionDetailData) return null;
    const sesh = sessionDetailData;
    const sc   = SCENARIOS.find(s => s.id === sesh.scenario_id) ?? { id: sesh.scenario_id, label: sesh.scenario_label };
    const detail = `${formatDate(sesh.created_at)}${sesh.turn_count ? `, ${sesh.turn_count} turns` : ''}`;
    const close  = () => sessionCloseRef.current?.();

    return (
      <Modal
        visible={sessionDetailOpen}
        transparent
        animationType="none"
        onRequestClose={close}
        onShow={() => {
          sessionDismissRef.current = () => { setSessionDetailOpen(false); setSelectedStat(null); sessionModalY.setValue(600); };
          sessionCloseRef.current   = () => {
            Animated.timing(sessionModalY, { toValue: 600, duration: 280, useNativeDriver: true })
              .start(() => sessionDismissRef.current?.());
          };
          sessionModalY.setValue(600);
          Animated.spring(sessionModalY, { toValue: 0, tension: 65, friction: 11, useNativeDriver: true }).start();
        }}
      >
        {renderSheet(sessionModalY, close, sessionModalPan, (
          <>
            {renderSheetHeader(sc.person ?? sc.label, sc.person ? `${sc.label}, ${detail}` : detail, close, sc.id)}
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: SPACE.sm, paddingBottom: insets.bottom + SPACE.xl }}>
              {renderReport(reportFromSession(sesh), sesh.stats_json ?? {})}
            </ScrollView>
          </>
        ))}
        {/* Breakdown overlay inside this Modal to avoid Android nested-Modal stacking */}
        {selectedStat !== null && (
          <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
            {renderSheet(breakdownModalY, () => breakdownCloseRef.current?.(), breakdownModalPan, renderBreakdownBody(), 0.45)}
          </View>
        )}
      </Modal>
    );
  }

  // ── Training settings ─────────────────────────────────────────────────────

  function openTrainSettings() {
    getSettings().then(s => {
      setTrainSettings(s);
      setTrainSettingsOpen(true);
    });
  }
  function updateTrainSetting(key, value) {
    const next = {
      ...trainSettings,
      [key]: value
    };
    setTrainSettings(next);
    saveSettings({
      [key]: value
    });
    if (settingsRef.current) settingsRef.current = {
      ...settingsRef.current,
      [key]: value
    };
    if (key === 'inputMode') {
      setInputMode(value);
      inputModeRef.current = value;
    }
  }

  function renderTrainSettingsModal() {
    const close = () => closeModalRef.current?.();
    const LANGS = [LANGUAGES.ENGLISH, LANGUAGES.SPANISH, LANGUAGES.FRENCH];
    return (
      <Modal
        visible={trainSettingsOpen}
        transparent
        animationType="none"
        onRequestClose={close}
        onShow={() => {
          dismissRef.current    = () => { setTrainSettingsOpen(false); modalY.setValue(600); };
          closeModalRef.current = () => {
            Animated.timing(modalY, { toValue: 600, duration: 280, useNativeDriver: true })
              .start(() => dismissRef.current?.());
          };
          modalY.setValue(600);
          Animated.spring(modalY, { toValue: 0, tension: 65, friction: 11, useNativeDriver: true }).start();
        }}
      >
        {renderSheet(modalY, close, modalPan, (
          <>
            {renderSheetHeader('Training settings', 'Changes apply to your next answer', close)}
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + SPACE.xl }}>
              {trainSettings && (
                <>
                  <SectionHeader first>How you answer</SectionHeader>
                  <ChoiceRows
                    options={[
                      { id: INPUT_MODES.AUTO_VAD,       label: 'Hands-free',    desc: 'Listens on its own and stops when you go quiet.' },
                      { id: INPUT_MODES.AUTO_COUNTDOWN, label: 'Timed answer',  desc: `Listens on its own. You get ${COUNTDOWN_S} seconds.` },
                      { id: INPUT_MODES.PUSH_TO_SPEAK,  label: 'Tap to talk',   desc: 'You tap to start and stop each answer.' },
                    ]}
                    selected={trainSettings.inputMode}
                    onChange={v => updateTrainSetting('inputMode', v)}
                  />

                  <SectionHeader>How tough they are</SectionHeader>
                  <ChoiceRows
                    options={[
                      { id: INTENSITIES.RELAXED,     label: 'Relaxed',     desc: 'Patient and forgiving. Points out what went well.' },
                      { id: INTENSITIES.STANDARD,    label: 'Standard',    desc: 'Balanced. Calls out weak answers directly.' },
                      { id: INTENSITIES.CHALLENGING, label: 'Challenging', desc: 'Very critical. High standards, no sugarcoating.' },
                      { id: INTENSITIES.REALISTIC,   label: 'Realistic',   desc: 'Hardest. No coaching hints at all.' },
                    ]}
                    selected={trainSettings.intensity}
                    onChange={v => updateTrainSetting('intensity', v)}
                  />

                  <SectionHeader>Session length</SectionHeader>
                  <ChoiceRows
                    options={[
                      { id: SESSION_LENGTHS.SHORT,     label: 'Short',     desc: 'Ends after 5 turns.' },
                      { id: SESSION_LENGTHS.MEDIUM,    label: 'Medium',    desc: 'Ends after 10 turns.' },
                      { id: SESSION_LENGTHS.UNLIMITED, label: 'Open',      desc: 'Ends when you tap End.' },
                    ]}
                    selected={trainSettings.sessionLength}
                    onChange={v => updateTrainSetting('sessionLength', v)}
                  />

                  <SectionHeader>Language</SectionHeader>
                  <Block style={{ paddingVertical: SPACE.sm }}>
                    <SegmentedControl
                      values={['English', 'Spanish', 'French']}
                      selectedIndex={Math.max(0, LANGS.indexOf(trainSettings.language))}
                      onChange={e => updateTrainSetting('language', LANGS[e.nativeEvent.selectedSegmentIndex])}
                      accessibilityLabel="Conversation language"
                    />
                  </Block>

                  <SectionHeader>Focus on</SectionHeader>
                  <ChoiceRows
                    options={[{ id: null, label: 'Everything' }, ...FOCUS_AREAS]}
                    selected={trainSettings.focusArea}
                    onChange={v => updateTrainSetting('focusArea', v)}
                  />

                  <SectionHeader>Feedback</SectionHeader>
                  <SwitchRow
                    title="Scores after each answer"
                    description="A quick read on every reply."
                    value={trainSettings.postTurnFeedback}
                    onValueChange={v => updateTrainSetting('postTurnFeedback', v)}
                  />
                  <SwitchRow
                    title="Filler word counter"
                    description="Counts each um, like, and you know."
                    value={trainSettings.showFillerCounter}
                    onValueChange={v => updateTrainSetting('showFillerCounter', v)}
                    last
                  />
                </>
              )}
            </ScrollView>
          </>
        ))}
      </Modal>
    );
  }

  // ── Core functions ────────────────────────────────────────────────────────

  function scheduleAutoStart() {
    clearTimeout(autoStartTimerRef.current);
    autoStartTimerRef.current = setTimeout(() => {
      if (recStatusRef.current === 'idle') startRecording();
    }, 600);
  }

  function typewriteLastMessage(fullText, onDone) {
    clearTimeout(typewriterRef.current);
    let idx = 0;
    const step = () => {
      idx++;
      setMessages(prev => {
        if (!prev.length) return prev;
        const copy = [...prev];
        copy[copy.length - 1] = { ...copy[copy.length - 1], text: fullText.slice(0, idx) };
        return copy;
      });
      if (idx < fullText.length) typewriterRef.current = setTimeout(step, 10);
      else onDone?.();
    };
    step();
  }

  async function startConversation(s) {
    const { granted } = await requestRecordingPermissionsAsync();
    if (!granted) {
      Alert.alert('Microphone access needed', 'Enable microphone permission in your device settings.');
      return;
    }
    clearTimeout(autoStartTimerRef.current);
    setScenario(s);
    setPhase('conversation');
    setMessages([]);
    setGptHistory([]);
    setAnalyses([]);
    setRecStatus('idle');
    setResponseElapsed(0);
    setEarlyEnded(false);
    setFillerCount(0);
    analysesRef.current = [];
    turnCountRef.current = 0;
    try {
      const [loadedProfile, loadedSettings] = await Promise.all([getProfile(), getSettings()]);
      profileRef.current = loadedProfile;
      settingsRef.current = loadedSettings;
      setInputMode(loadedSettings.inputMode);
      const opening = await getOpeningLine(s.id, profileRef.current, settingsRef.current);
      setMessages([{ role: 'ai', text: '' }]);
      setGptHistory([{ role: 'assistant', content: opening }]);
      setRecStatus('typing');
      typewriteLastMessage(opening, () => {
        setRecStatus('idle');
        responseShownAtRef.current = Date.now();
        if (inputModeRef.current === INPUT_MODES.AUTO_VAD || inputModeRef.current === INPUT_MODES.AUTO_COUNTDOWN) {
          scheduleAutoStart();
        }
      });
    } catch (e) { Alert.alert('Could not start conversation', e.message); setPhase('selecting'); }
  }

  async function startRecording() {
    if (recStatusRef.current !== 'idle') return;
    speechDetectedRef.current = false;
    silenceStartRef.current = null;
    autoStoppingRef.current = false;
    speechStartRef.current = null;
    if (inputModeRef.current === INPUT_MODES.PUSH_TO_SPEAK) { speechStartRef.current = Date.now(); }
    if (settingsRef.current?.hapticFeedback) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      recordingStartRef.current = Date.now();
      setRecStatus('recording');
      maxRecTimerRef.current = setTimeout(() => {
        if (!autoStoppingRef.current && recStatusRef.current === 'recording') {
          autoStoppingRef.current = true;
          stopRecording();
        }
      }, MAX_RECORD_MS);
    } catch (e) { Alert.alert('Could not start recording', e.message); }
  }

  async function stopRecording() {
    clearTimeout(maxRecTimerRef.current);
    clearInterval(countdownTimerRef.current);
    const duration = Date.now() - (recordingStartRef.current ?? Date.now());
    setRecStatus('processing');
    if (settingsRef.current?.hapticFeedback) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    try {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false });
      if (duration < 1200) { setRecStatus('idle'); autoStoppingRef.current = false; return; }
      const uri = recorder.uri;
      if (!uri) throw new Error('No audio recorded.');
      const base64Audio = await FileSystem.readAsStringAsync(uri, { encoding: 'base64' });
      const ext = uri.split('.').pop()?.toLowerCase() ?? 'wav';
      let responseTimeMs = null;
      if (responseShownAtRef.current && speechStartRef.current) {
        responseTimeMs = Math.max(0, speechStartRef.current - responseShownAtRef.current);
      }
      const result = await processAudioTurn(base64Audio, ext, scenario.id, gptHistory, profileRef.current, settingsRef.current);
      if (result.unclear) {
        setMessages(prev => [...prev, {
          role: 'info',
          text: "Couldn't hear that clearly. Speak up a little and try again."
        }]);
        setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
        setRecStatus('idle');
        if (inputModeRef.current === INPUT_MODES.AUTO_VAD || inputModeRef.current === INPUT_MODES.AUTO_COUNTDOWN) {
          scheduleAutoStart();
        }
        return;
      }
      const { reply, userTranscript, userSummary, analysis, endConversation: shouldEnd } = result;
      const enrichedAnalysis = { ...analysis, responseTimeMs, userSummary, userTranscript };

      // Keep analysesRef in sync for session-length check inside the typewriter closure
      const newAnalyses = [...analysesRef.current, enrichedAnalysis];
      analysesRef.current = newAnalyses;
      setAnalyses(newAnalyses);
      turnCountRef.current++;
      const currentTurn = turnCountRef.current;

      // Accumulate filler words
      const fillerDelta = analysis?.fillerWords?.length ?? 0;
      if (fillerDelta > 0) setFillerCount(prev => prev + fillerDelta);

      // Build message list for this turn
      const turnMsgs = [{ role: 'user', text: userSummary }];
      if (settingsRef.current?.postTurnFeedback && analysis) {
        turnMsgs.push({ role: 'feedback', analysis });
      }
      turnMsgs.push({ role: 'ai', text: '' });
      setMessages(prev => [...prev, ...turnMsgs]);
      setGptHistory(prev => [...prev, { role: 'user', content: userTranscript ?? userSummary }, { role: 'assistant', content: reply }]);
      setResponseElapsed(0);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
      typewriteLastMessage(reply, () => {
        setRecStatus('idle');
        if (shouldEnd) { setEarlyEnded(true); return; }
        // Session length auto-end
        const maxTurns = settingsRef.current?.sessionLength;
        if (maxTurns && maxTurns > 0 && currentTurn >= maxTurns) { endConversation(newAnalyses); return; }
        responseShownAtRef.current = Date.now();
        if (inputModeRef.current === INPUT_MODES.AUTO_VAD || inputModeRef.current === INPUT_MODES.AUTO_COUNTDOWN) {
          scheduleAutoStart();
        }
      });
    } catch (e) { Alert.alert('Something went wrong', e.message); setRecStatus('idle'); } finally { autoStoppingRef.current = false; speechStartRef.current = null; }
  }

  async function endConversation(explicitAnalyses) {
    clearTimeout(autoStartTimerRef.current);
    clearTimeout(maxRecTimerRef.current);
    clearInterval(countdownTimerRef.current);
    clearInterval(responseTimerRef.current);
    if (recStatusRef.current === 'recording') {
      await recorder.stop().catch(() => {});
      await setAudioModeAsync({ allowsRecording: false }).catch(() => {});
    }
    const analysesToUse = explicitAnalyses ?? analyses;
    if (analysesToUse.length === 0) { setPhase('selecting'); return; }
    setPhase('analyzing');
    try {
      const result = await generateStats(scenario.id, analysesToUse);
      setStats(result);
      setPhase('stats');
      saveSession({
        scenarioId: scenario.id,
        scenarioLabel: scenario.label,
        turnCount: turnCountRef.current,
        stats: result
      }).then(() => reloadData()).catch(e => Alert.alert('Session not saved', e?.message ?? String(e)));
    } catch (e) { Alert.alert('Could not generate stats', e.message); setPhase('selecting'); }
  }

  function reset() {
    headerAnim.setValue(0);
    cardAnims.forEach(a => a.setValue(0));
    setPhase('selecting');
    setScenario(null);
    setMessages([]);
    setGptHistory([]);
    setAnalyses([]);
    setStats(null);
    setRecStatus('idle');
    setEarlyEnded(false);
    setFillerCount(0);
    setSelectedStat(null);
    analysesRef.current = [];
    turnCountRef.current = 0;
  }

  // ── Render: selecting ─────────────────────────────────────────────────────

  if (phase === 'selecting') {
    const f = SCENARIOS.find(x => x.id === featuredId) ?? SCENARIOS[0];
    const others = SCENARIOS.filter(x => x.id !== f.id);
    return (
      <>
        <ArtScreen
          art={ART.trainer}
          heroHeight={290}
          hero={
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: SPACE.md, marginTop: SPACE.lg }}>
              <ThemedText variant="hero" accessibilityRole="header" style={{ flex: 1 }}>Who do you want to talk to?</ThemedText>
              <IconButton icon="options-outline" onPress={openTrainSettings} accessibilityLabel="Training settings" />
            </View>
          }
        >
          <View style={{ paddingHorizontal: SPACE.gutter }}>
            <Portrait scenarioId={f.id} size={104} ring={4} style={{ marginTop: -80 }} />
            <ThemedText variant="display" style={{ marginTop: SPACE.sm + 4 }}>{f.person}</ThemedText>
            <ThemedText variant="subhead" style={{ marginTop: 2 }}>{castLine(f)}</ThemedText>
            <Line size="title" style={{ marginTop: 18 }}>{f.opener}</Line>
            <Button title={`Talk to ${f.person}`} icon="mic" onPress={() => startConversation(f)} style={{ marginTop: 22 }} />
          </View>

          <SectionHeader>Or someone else</SectionHeader>
          <View style={S.cast}>
            {others.map(o => (
              <Pressable
                key={o.id}
                onPress={() => setFeaturedId(o.id)}
                accessibilityRole="button"
                accessibilityLabel={`${o.person}, ${castLine(o)}`}
                style={({ pressed }) => [S.castItem, { opacity: pressed ? 0.7 : 1 }]}
              >
                <Portrait scenarioId={o.id} size={64} />
                <ThemedText variant="caption" tone="text" style={{ fontWeight: '600' }}>{o.person}</ThemedText>
              </Pressable>
            ))}
          </View>

          {recentSessions.length > 0 && (
            <>
              <SectionHeader>Recent</SectionHeader>
              {recentSessions.slice(0, 5).map((session, i, arr) => {
                const who = SCENARIOS.find(x => x.id === session.scenario_id);
                return (
                  <Row
                    key={session.id}
                    last={i === arr.length - 1}
                    inset={SPACE.gutter + 52}
                    onPress={() => { setSessionDetailData(session); setSessionDetailOpen(true); }}
                    accessibilityLabel={`${who?.person ?? session.scenario_label}, ${formatDate(session.created_at)}${session.grade ? `, grade ${session.grade}` : ''}`}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md - 4 }}>
                      <Portrait scenarioId={session.scenario_id} size={40} />
                      <View style={{ flex: 1 }}>
                        <ThemedText variant="headline" numberOfLines={1}>{who ? `${who.person}, ${who.label.toLowerCase()}` : session.scenario_label}</ThemedText>
                        <ThemedText variant="footnote" style={{ marginTop: 2 }}>
                          {formatDate(session.created_at)}{session.turn_count ? `, ${session.turn_count} turns` : ''}
                        </ThemedText>
                      </View>
                      {session.grade ? <ThemedText variant="title" tone={gradeTone(session.grade)}>{session.grade}</ThemedText> : null}
                    </View>
                  </Row>
                );
              })}
            </>
          )}
        </ArtScreen>
        {renderSessionDetailModal()}
        {renderTrainSettingsModal()}
      </>
    );
  }

  // ── Render: analyzing ─────────────────────────────────────────────────────

  const sc = SCENARIOS.find(x => x.id === scenario?.id) ?? scenario;

  if (phase === 'analyzing') {
    return (
      <View style={{ flex: 1 }}>
        <StatusBar style="light" />
        <ArtBackdrop source={ART.trainer} offsetY={140} scale={1.5} />
        <View style={[S.center, { backgroundColor: 'transparent' }]}>
          <Portrait scenarioId={sc?.id} size={88} ring={3} ringColor={C.onArt} />
          <ActivityIndicator color={C.onArt} style={{ marginTop: SPACE.lg }} />
          <ThemedText variant="title" tone="onArt" style={{ marginTop: SPACE.md, textAlign: 'center' }}>Reading back your conversation</ThemedText>
          {sc?.person ? <ThemedText variant="callout" tone="onArtSec" style={{ marginTop: 6, textAlign: 'center' }}>{sc.person} is writing up how it went.</ThemedText> : null}
        </View>
      </View>
    );
  }

  // ── Render: results ───────────────────────────────────────────────────────

  if (phase === 'stats' && stats) {
    return (
      <>
        <View style={{ flex: 1, backgroundColor: C.bg }}>
          <ArtScreen
            art={ART.trainer}
            heroHeight={300}
            offsetY={70}
            scale={1.3}
            hero={
              <View style={{ marginTop: SPACE.lg }}>
                <ThemedText variant="subhead" tone="onArtSec">Session complete</ThemedText>
                <ThemedText variant="grade" accessibilityLabel={`Grade ${stats.grade}`}>{stats.grade ?? '-'}</ThemedText>
                <ThemedText variant="headline" tone="onArt" style={S.onArtShadow}>
                  {sc?.person ? `${sc.label} with ${sc.person}` : sc?.label}
                </ThemedText>
                {stats.gradeDesc ? <ThemedText variant="subhead" tone="onArtSec" style={[S.onArtShadow, { marginTop: 6 }]}>{stats.gradeDesc}</ThemedText> : null}
              </View>
            }
          >
            {renderReport(reportFromStats(stats), stats, { showGrade: false })}
          </ArtScreen>
          <View style={S.actionBar}>
            <Button title={sc?.person ? `Talk to ${sc.person} again` : 'Try again'} onPress={() => startConversation(scenario)} />
            <Button title="Pick someone else" variant="plain" size="md" onPress={reset} />
          </View>
        </View>
        {renderStatBreakdownModal()}
      </>
    );
  }

  // ── Render: conversation ──────────────────────────────────────────────────

  function renderFooter() {
    if (earlyEnded) return null;
    const stopNow = () => {
      if (!autoStoppingRef.current) { autoStoppingRef.current = true; stopRecording(); }
    };

    if (recStatus === 'processing') {
      return (
        <View style={S.footerCenter}>
          <ActivityIndicator color={C.accent} />
          <ThemedText variant="subhead">Thinking it over</ThemedText>
        </View>
      );
    }

    if (inputMode === INPUT_MODES.AUTO_VAD) {
      if (recStatus === 'recording') {
        return (
          <View style={S.footerCenter}>
            <WaveBars active />
            <ThemedText variant="subhead">Listening</ThemedText>
            <Button title="I'm done" variant="tinted" size="md" onPress={stopNow} />
          </View>
        );
      }
      if (recStatus === 'idle') return <ThemedText variant="subhead">Getting ready to listen</ThemedText>;
      return null;
    }

    if (inputMode === INPUT_MODES.AUTO_COUNTDOWN) {
      if (recStatus === 'recording') {
        const urgent = countdown <= 5;
        return (
          <View style={S.footerCenter}>
            <ThemedText variant="display" tone={urgent ? 'danger' : 'accent'} style={S.countdownNum}>{countdown}</ThemedText>
            <ThemedText variant="subhead">seconds left</ThemedText>
            <Button title="Send answer" size="md" onPress={stopNow} />
          </View>
        );
      }
      return <ThemedText variant="subhead">Get ready</ThemedText>;
    }

    // Mode 3: tap to talk
    const isTyping    = recStatus === 'typing';
    const isRecording = recStatus === 'recording';
    return (
      <View style={S.footerCenter}>
        <View style={S.micWrap}>
          {isRecording && (
            <Animated.View style={[S.micRing, {
              backgroundColor: C.danger,
              opacity: ringAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.45, 0.1, 0] }),
              transform: [{ scale: ringAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.9] }) }],
            }]} />
          )}
          <Pressable
            onPress={recStatus === 'idle' ? startRecording : isRecording ? stopRecording : null}
            disabled={isTyping}
            accessibilityRole="button"
            accessibilityLabel={isRecording ? 'Stop and send your answer' : 'Start your answer'}
          >
            {({ pressed }) => (
              <View style={[S.micBtn, {
                backgroundColor: isTyping ? C.accentLight : isRecording ? C.danger : C.accent,
                opacity: pressed ? 0.8 : 1,
              }]}>
                <Ionicons name={isRecording ? 'stop' : 'mic'} size={26} color={C.onAccent} />
              </View>
            )}
          </Pressable>
        </View>
        <ThemedText variant="subhead" tone={isRecording ? 'danger' : 'textSec'}>
          {isRecording ? 'Tap to send' : isTyping ? `${sc?.person ?? 'They'} is talking` : 'Tap to answer'}
        </ThemedText>
      </View>
    );
  }

  return (
    <>
      <View style={{ flex: 1, backgroundColor: C.night }}>
        <ArtHero art={ART.trainer} height={104} offsetY={-170} dim>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md - 4 }}>
            <Portrait scenarioId={sc?.id} size={48} ring={2} ringColor={C.onArt} />
            <View style={{ flex: 1 }}>
              <ThemedText variant="heading" tone="onArt" accessibilityRole="header">{sc?.person ?? sc?.label}</ThemedText>
              {sc?.role ? <ThemedText variant="footnote" tone="onArtSec">{cap(sc.role)}</ThemedText> : null}
            </View>
            <IconButton icon="options-outline" size={36} onPress={openTrainSettings} accessibilityLabel="Training settings" />
            <Button title="End" variant="glass" size="sm" onPress={() => endConversation()} accessibilityLabel="End conversation" />
          </View>
        </ArtHero>

        <View style={S.convSheet}>
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={S.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {messages.map((msg, i) => {
            if (msg.role === 'info') {
              return (
                <FadeSlide key={i}>
                  <ThemedText variant="footnote" tone="textMuted" style={{ marginLeft: Line.HANG.body }}>{msg.text}</ThemedText>
                </FadeSlide>
              );
            }
            if (msg.role === 'feedback') {
              const a = msg.analysis;
              return (
                <FadeSlide key={i}>
                  <View style={S.feedbackRow}>
                    {[
                      { label: 'Confidence',  value: a?.confidence },
                      { label: 'Clarity',     value: a?.clarity },
                      { label: 'Energy',      value: a?.energy },
                      { label: 'Specificity', value: a?.specificity },
                    ].map(st => st.value != null ? (
                      <ThemedText key={st.label} variant="caption">
                        {st.label} <ThemedText variant="caption" tone="accent" style={{ fontWeight: '700' }}>{st.value}</ThemedText>
                      </ThemedText>
                    ) : null)}
                  </View>
                </FadeSlide>
              );
            }
            const isAI = msg.role === 'ai';
            return (
              <FadeSlide key={i} fromRight={!isAI}>
                <ThemedText variant="caption" tone={isAI ? 'textMuted' : 'accent'} style={S.speaker}>
                  {isAI ? (sc?.person ?? 'Them') : 'You'}
                </ThemedText>
                {isAI
                  ? <Line>{msg.text}</Line>
                  : <ThemedText variant="callout" style={{ marginLeft: Line.HANG.body }}>{msg.text}</ThemedText>}
              </FadeSlide>
            );
          })}
        </ScrollView>

        {!earlyEnded && (
          <View style={S.footer}>
            {settingsRef.current?.showFillerCounter && fillerCount > 0 && (
              <ThemedText variant="footnote" tone="warning" style={{ marginBottom: SPACE.sm }}>
                {fillerCount} filler word{fillerCount !== 1 ? 's' : ''} so far
              </ThemedText>
            )}
            {renderFooter()}
          </View>
        )}
        </View>
      </View>
      {renderTrainSettingsModal()}
    </>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const makeStyles = (C) => StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  center:    { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACE.xl, backgroundColor: C.bg },

  // Selecting
  cast:     { flexDirection: 'row', gap: 18, paddingHorizontal: SPACE.gutter, paddingTop: 6 },
  castItem: { width: 68, alignItems: 'center', gap: 8 },

  // Results
  onArtShadow: { textShadowColor: 'rgba(2,8,34,0.6)', textShadowRadius: 16, textShadowOffset: { width: 0, height: 1 } },
  actionBar:   { paddingHorizontal: SPACE.gutter, paddingTop: SPACE.md - 4, paddingBottom: SPACE.sm, gap: 2, backgroundColor: C.bg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.divider },

  // Conversation
  convSheet: {
    flex: 1, marginTop: -32, backgroundColor: C.bg, overflow: 'hidden',
    borderTopLeftRadius: RADIUS.sheet, borderTopRightRadius: RADIUS.sheet, borderCurve: 'continuous',
  },
  scrollContent: { paddingHorizontal: SPACE.gutter, paddingTop: SPACE.lg + 4, paddingBottom: SPACE.xl, gap: SPACE.lg - 2 },
  speaker:       { marginLeft: Line.HANG.body, marginBottom: 2, fontWeight: '600' },
  feedbackRow:   { flexDirection: 'row', flexWrap: 'wrap', columnGap: SPACE.md, rowGap: 4, marginLeft: Line.HANG.body },

  footer:       { alignItems: 'center', paddingHorizontal: SPACE.gutter, paddingTop: SPACE.md, paddingBottom: SPACE.md, minHeight: 112, justifyContent: 'center', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.divider },
  footerCenter: { alignItems: 'center', gap: SPACE.sm },
  countdownNum: { fontSize: 44, lineHeight: 50, fontVariant: ['tabular-nums'] },

  micWrap: { alignItems: 'center', justifyContent: 'center', width: 72, height: 72 },
  micRing: { position: 'absolute', width: 72, height: 72, borderRadius: 36 },
  micBtn:  { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center' },

  // Report
  gradeText: { fontSize: 64, lineHeight: 70, letterSpacing: -1.5 },

  // Sheets
  sheet:       { backgroundColor: C.card, borderTopLeftRadius: RADIUS.sheet, borderTopRightRadius: RADIUS.sheet, maxHeight: '88%', ...elevation(C, 2) },
  grabArea:    { alignItems: 'center', paddingTop: 10, paddingBottom: 6 },
  grabber:     { width: 36, height: 5, borderRadius: 3, backgroundColor: C.borderMid },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md - 4, paddingHorizontal: SPACE.gutter, paddingTop: SPACE.sm, paddingBottom: SPACE.md },
});
