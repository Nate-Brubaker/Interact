import { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Animated, ActivityIndicator, Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../lib/theme';
import { UNITS } from '../constants/lessons';
import { CHALLENGES } from '../constants/challenges';
import { useData } from '../lib/DataContext';
import { markChallengeComplete } from '../lib/api';

const { width: SCREEN_W } = Dimensions.get('window');
const STORAGE_KEY = 'learn_completed';

export default function LessonDetailScreen({ route, navigation }) {
  const { lessonId, unitId } = route.params;
  const { colors: C, dark } = useTheme();
  const insets = useSafeAreaInsets();
  const { completedIds, reload } = useData();

  const unit   = UNITS.find(u => u.id === unitId);
  const lesson = unit?.lessons.find(l => l.id === lessonId);

  const totalCards     = lesson?.content?.length   ?? 0;
  const totalQ         = lesson?.quiz?.length      ?? 0;
  const totalPractices = lesson?.practices?.length ?? 0;

  const [step,           setStep]           = useState(0);
  const [cardIndex,      setCardIndex]      = useState(0);
  const [qIndex,         setQIndex]         = useState(0);
  const [quizAnswers,    setQuizAnswers]    = useState(() => Array(totalQ).fill(null));
  const [quizDone,       setQuizDone]       = useState(false);
  const [practicesDone,  setPracticesDone]  = useState(() => new Set());
  const [drillsLaunched, setDrillsLaunched] = useState(false);
  const [completing,     setCompleting]     = useState(false);
  const [pagerHeight,    setPagerHeight]    = useState(0);

  const fadeAnim             = useRef(new Animated.Value(1)).current;
  const progressAnim         = useRef(new Animated.Value(0.02)).current;
  const scrollRef            = useRef(null);
  const practiceAutoLaunched = useRef(false);
  const progressKey          = `lesson_progress_${lessonId}`;

  function goToStep(n) {
    setStep(n);
    scrollRef.current?.scrollTo({ x: n * SCREEN_W, animated: true });
  }


  // Auto-flow: detect completed drills and launch next, or advance to challenge
  useFocusEffect(
    useCallback(() => {
      if (!lesson?.practices || !drillsLaunched) return;
      const keys = lesson.practices.map((_, i) => `lesson_practice_done_${lessonId}_${i}`);
      Promise.all(keys.map(k => AsyncStorage.getItem(k))).then(vals => {
        const newDone = vals.map((v, i) => v ? i : -1).filter(i => i >= 0);
        const updatedSet = new Set(practicesDone);
        newDone.forEach(i => { AsyncStorage.removeItem(keys[i]); updatedSet.add(i); });
        if (newDone.length > 0) setPracticesDone(updatedSet);

        const next = lesson.practices.findIndex((_, i) => !updatedSet.has(i));
        if (next === -1) {
          setTimeout(() => goToStep(2), 300);
        } else if (!practiceAutoLaunched.current || newDone.length > 0) {
          practiceAutoLaunched.current = true;
          setTimeout(() => navigation.navigate('LessonTrainer', {
            lessonId: lesson.id, unitId: unit.id, practiceIndex: next,
          }), 150);
        }
      });
    }, [lessonId, drillsLaunched, practicesDone])
  );

  function getProgress() {
    if (step === 0) return Math.max(0.02, (cardIndex + 1) / Math.max(totalCards, 1) * 0.33);
    if (step === 1) {
      if (drillsLaunched) return 0.66 + practicesDone.size / Math.max(totalPractices, 1) * 0.17;
      return 0.33 + (qIndex + 1) / Math.max(totalQ, 1) * 0.33;
    }
    return 1.0;
  }

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: getProgress(),
      duration: 350,
      useNativeDriver: false,
    }).start();
  }, [step, cardIndex, qIndex, drillsLaunched, practicesDone.size]);

  if (!unit || !lesson) return null;

  const challenge     = CHALLENGES.find(c => c.id === lesson.challengeId);
  const challengeDone = challenge ? completedIds.has(challenge.id) : false;
  const unitColor     = unit.color;
  const navPadBottom  = insets.bottom + 20;

  function fadeTransition(cb) {
    Animated.timing(fadeAnim, { toValue: 0, duration: 150, useNativeDriver: true }).start(() => {
      cb();
      Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    });
  }

  function handleBack() {
    navigation.popToTop();
  }

  // ── Learn ──────────────────────────────────────────────────────────────────

  function nextCard() {
    if (cardIndex < totalCards - 1) {
      fadeTransition(() => setCardIndex(i => i + 1));
    } else {
      setQIndex(0);
      setQuizDone(false);
      setQuizAnswers(Array(totalQ).fill(null));
      goToStep(1);
    }
  }

  function prevCard() {
    if (cardIndex > 0) fadeTransition(() => setCardIndex(i => i - 1));
  }

  // ── Quiz ───────────────────────────────────────────────────────────────────

  function selectAnswer(idx) {
    if (quizAnswers[qIndex] !== null) return;
    setQuizAnswers(prev => { const n = [...prev]; n[qIndex] = idx; return n; });
  }

  function nextQuestion() {
    if (qIndex < totalQ - 1) fadeTransition(() => setQIndex(i => i + 1));
    else setDrillsLaunched(true);
  }

  function prevQuestion() {
    if (qIndex > 0) fadeTransition(() => setQIndex(i => i - 1));
    else goToStep(0);
  }

  // ── Complete ───────────────────────────────────────────────────────────────

  async function completeLesson() {
    const raw  = await AsyncStorage.getItem(STORAGE_KEY);
    const done = new Set(raw ? JSON.parse(raw) : []);
    done.add(lesson.id);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([...done]));
    await AsyncStorage.removeItem(progressKey);
    navigation.goBack();
  }

  async function handleAcceptChallenge() {
    if (!challenge || challengeDone || completing) return;
    setCompleting(true);
    try {
      await markChallengeComplete(challenge.id);
      await reload();
    } catch {}
    setCompleting(false);
  }

  // ── LEARN ──────────────────────────────────────────────────────────────────

  function LearnStep() {
    const card = lesson.content[cardIndex];
    return (
      <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={S.stepContent} showsVerticalScrollIndicator={false} directionalLockEnabled>
          <View style={[S.illustration, { backgroundColor: card.color + '18' }]}>
            <View style={[S.illustrationInner, { backgroundColor: card.color + '30' }]}>
              <Ionicons name={card.icon} size={64} color={card.color} />
            </View>
          </View>

          <View style={S.dotRow}>
            {lesson.content.map((_, i) => (
              <View key={i} style={[S.dot, { backgroundColor: i === cardIndex ? unitColor : C.border }]} />
            ))}
          </View>

          <Text style={[S.cardHeading, { color: C.text }]}>{card.heading}</Text>
          <Text style={[S.cardBody, { color: C.textSec }]}>{card.body}</Text>

          {cardIndex === totalCards - 1 && lesson.insight && (
            <View style={[S.insightBox, { backgroundColor: unitColor + '14', borderLeftColor: unitColor }]}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: unitColor, fontStyle: 'italic', lineHeight: 22 }}>
                "{lesson.insight}"
              </Text>
            </View>
          )}
        </ScrollView>

        <View style={[S.navRow, { backgroundColor: C.bg, paddingBottom: navPadBottom }]}>
          <TouchableOpacity
            onPress={prevCard}
            disabled={cardIndex === 0}
            style={[S.navBtn, { backgroundColor: C.card, opacity: cardIndex === 0 ? 0.3 : 1 }]}
          >
            <Ionicons name="arrow-back" size={18} color={C.text} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={nextCard}
            style={[S.navBtnPrimary, { backgroundColor: unitColor, flex: 1, justifyContent: 'center' }]}
          >
            <Text style={S.navBtnLabel}>{cardIndex < totalCards - 1 ? 'Next' : 'Start Quiz'}</Text>
            <Ionicons name="arrow-forward" size={16} color="#fff" style={{ marginLeft: 6 }} />
          </TouchableOpacity>
        </View>
      </Animated.View>
    );
  }

  // ── QUIZ ───────────────────────────────────────────────────────────────────

  const QUIZ_TYPE_LABELS = {
    identify_tone:   'IDENTIFY THE TONE',
    match_intent:    'MATCH THE INTENT',
    reword_quiz:     'REWORD IT',
    complete_script: 'COMPLETE THE SCRIPT',
  };

  function QuizStep() {
    const q             = lesson.quiz[qIndex];
    const currentAnswer = quizAnswers[qIndex];
    const answered      = currentAnswer !== null;
    const LETTERS       = ['A', 'B', 'C', 'D'];
    const qType         = q.type ?? 'standard';

    const headerLabel = qType === 'standard'
      ? `QUESTION ${qIndex + 1} OF ${totalQ}`
      : `${QUIZ_TYPE_LABELS[qType]} · ${qIndex + 1}/${totalQ}`;

    const optionButtons = (
      <View style={{ gap: 10, marginTop: 8 }}>
        {q.options.map((opt, i) => {
          const isCorrect  = i === q.correct;
          const isSelected = i === currentAnswer;
          let bg = C.card, border = C.border, textColor = C.text;
          if (answered) {
            if (isCorrect)       { bg = '#22C55E18'; border = '#22C55E'; textColor = '#22C55E'; }
            else if (isSelected) { bg = '#EF444418'; border = '#EF4444'; textColor = '#EF4444'; }
          }
          return (
            <TouchableOpacity
              key={i}
              onPress={() => selectAnswer(i)}
              activeOpacity={answered ? 1 : 0.7}
              style={[S.optionBtn, { backgroundColor: bg, borderColor: border }]}
            >
              <View style={[S.optionLetter, { backgroundColor: answered && isCorrect ? '#22C55E' : answered && isSelected ? '#EF4444' : unitColor + '18' }]}>
                <Text style={{ fontSize: 12, fontWeight: '800', color: answered && (isCorrect || isSelected) ? '#fff' : unitColor }}>
                  {LETTERS[i]}
                </Text>
              </View>
              <Text style={[S.optionText, { color: textColor }]}>{opt}</Text>
              {answered && isCorrect  && <Ionicons name="checkmark-circle" size={18} color="#22C55E" />}
              {answered && isSelected && !isCorrect && <Ionicons name="close-circle" size={18} color="#EF4444" />}
            </TouchableOpacity>
          );
        })}
      </View>
    );

    return (
      <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={S.stepContent} showsVerticalScrollIndicator={false} directionalLockEnabled>
          <View style={[S.quizHeader, { backgroundColor: unitColor + '14' }]}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: unitColor, letterSpacing: 1 }}>
              {headerLabel}
            </Text>
          </View>

          {qType === 'standard' && (
            <>
              <Text style={[S.questionText, { color: C.text }]}>{q.question}</Text>
              {optionButtons}
            </>
          )}

          {qType === 'identify_tone' && (
            <>
              {q.context && <Text style={[S.cardBody, { color: C.textSec, marginBottom: 12 }]}>{q.context}</Text>}
              <View style={[S.quoteBubble, { backgroundColor: dark ? '#1E293B' : '#F1F5F9', borderColor: C.border }]}>
                <Text style={{ fontSize: 15, fontStyle: 'italic', color: C.text, lineHeight: 24 }}>"{q.statement}"</Text>
              </View>
              <Text style={[S.questionText, { color: C.text }]}>{q.prompt}</Text>
              {optionButtons}
            </>
          )}

          {qType === 'match_intent' && (
            <>
              <View style={[S.quoteBubble, { backgroundColor: dark ? '#1E293B' : '#F1F5F9', borderColor: C.border }]}>
                <Text style={{ fontSize: 15, color: C.text, lineHeight: 24 }}>{q.statement}</Text>
              </View>
              <Text style={[S.questionText, { color: C.text }]}>{q.prompt}</Text>
              {optionButtons}
            </>
          )}

          {qType === 'reword_quiz' && (
            <>
              {q.context && <Text style={[S.cardBody, { color: C.textSec, marginBottom: 12 }]}>{q.context}</Text>}
              <View style={[S.originalBubble, { backgroundColor: '#F59E0B12', borderColor: '#F59E0B55' }]}>
                <Text style={{ fontSize: 10, fontWeight: '800', color: '#F59E0B', letterSpacing: 1.2, marginBottom: 8 }}>ORIGINAL</Text>
                <Text style={{ fontSize: 15, fontStyle: 'italic', color: C.text, lineHeight: 24 }}>"{q.original}"</Text>
              </View>
              <Text style={[S.questionText, { color: C.text }]}>{q.prompt}</Text>
              {optionButtons}
            </>
          )}

          {qType === 'complete_script' && (
            <>
              <View style={[S.scriptCard, { backgroundColor: dark ? '#1E293B' : '#F8FAFC', borderColor: C.border }]}>
                {q.conversation.map((line, i) => (
                  <View key={i} style={{ gap: 4, marginBottom: i < q.conversation.length - 1 ? 16 : 0 }}>
                    <Text style={{ fontSize: 10, fontWeight: '800', letterSpacing: 1, color: line.speaker === 'You' ? unitColor : C.textMuted }}>
                      {line.speaker.toUpperCase()}
                    </Text>
                    {line.text === '____'
                      ? answered
                        ? <Text style={{ fontSize: 15, lineHeight: 22, fontStyle: 'italic', color: currentAnswer === q.correct ? '#22C55E' : '#EF4444' }}>
                            "{q.options[currentAnswer]}"
                          </Text>
                        : <View style={[S.scriptBlank, { borderColor: unitColor + '70' }]}>
                            <Text style={{ color: unitColor + '90', fontSize: 12, fontWeight: '600' }}>choose below</Text>
                          </View>
                      : <Text style={{ fontSize: 15, lineHeight: 22, color: C.text }}>"{line.text}"</Text>
                    }
                  </View>
                ))}
              </View>
              <Text style={[S.questionText, { color: C.text }]}>{q.prompt}</Text>
              {optionButtons}
            </>
          )}

          {answered && (
            <View style={[S.feedbackBox, {
              backgroundColor: currentAnswer === q.correct ? '#22C55E14' : '#EF444414',
              borderColor: currentAnswer === q.correct ? '#22C55E' : '#EF4444',
            }]}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: currentAnswer === q.correct ? '#22C55E' : '#EF4444' }}>
                {currentAnswer === q.correct ? '✓ Correct!' : '✗ Not quite'}
              </Text>
              {q.explanation
                ? <Text style={{ fontSize: 13, color: C.textSec, marginTop: 4, lineHeight: 20 }}>{q.explanation}</Text>
                : <Text style={{ fontSize: 13, color: C.textSec, marginTop: 4, lineHeight: 20 }}>The correct answer is: {q.options[q.correct]}</Text>
              }
            </View>
          )}
        </ScrollView>

        <View style={[S.navRow, { backgroundColor: C.bg, paddingBottom: navPadBottom }]}>
          {answered && (
            <TouchableOpacity onPress={nextQuestion} style={[S.navBtnPrimary, { backgroundColor: unitColor, flex: 1, justifyContent: 'center' }]}>
              <Text style={S.navBtnLabel}>{qIndex < totalQ - 1 ? 'Next Question' : 'Start Practice'}</Text>
              <Ionicons name="arrow-forward" size={16} color="#fff" style={{ marginLeft: 6 }} />
            </TouchableOpacity>
          )}
        </View>
      </Animated.View>
    );
  }

  // ── PRACTICE ───────────────────────────────────────────────────────────────
  // Normally never seen - auto-launches drills. Shown only if user closes a drill mid-way.

  // ── CHALLENGE ──────────────────────────────────────────────────────────────

  function ChallengeStep() {
    if (!challenge) {
      return (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <TouchableOpacity onPress={completeLesson} style={[S.navBtnPrimary, { backgroundColor: unitColor }]}>
            <Text style={S.navBtnLabel}>Complete Lesson</Text>
          </TouchableOpacity>
        </View>
      );
    }

    const DIFF_COLOR = { Easy: '#22C55E', Medium: '#F97316', Hard: '#EF4444' };
    const dc = DIFF_COLOR[challenge.difficulty] ?? unitColor;

    return (
      <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={S.stepContent} showsVerticalScrollIndicator={false} directionalLockEnabled>
          <View style={[S.illustration, { backgroundColor: dc + '14' }]}>
            <View style={[S.illustrationInner, { backgroundColor: dc + '28' }]}>
              <Ionicons name={challenge.icon} size={64} color={dc} />
            </View>
          </View>

          <Text style={[S.sectionLabel, { color: C.textMuted }]}>YOUR CHALLENGE</Text>
          <Text style={[S.cardHeading, { color: C.text }]}>{challenge.title}</Text>
          <Text style={[S.cardBody, { color: C.textSec }]}>{challenge.description}</Text>

          <View style={[S.challengeMeta, { backgroundColor: C.card }]}>
            <View style={[S.diffBadge, { backgroundColor: dc + '18' }]}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: dc }}>{challenge.difficulty}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Ionicons name="star" size={13} color="#F59E0B" />
              <Text style={{ fontSize: 13, fontWeight: '700', color: C.text }}>{challenge.xp} XP</Text>
            </View>
            <View style={[S.tagBadge, { backgroundColor: C.bgAlt }]}>
              <Text style={{ fontSize: 11, fontWeight: '600', color: C.textMuted }}>{challenge.tag}</Text>
            </View>
          </View>

          {challengeDone && (
            <View style={[S.doneBox, { backgroundColor: '#22C55E14', borderColor: '#22C55E' }]}>
              <Ionicons name="checkmark-circle" size={18} color="#22C55E" />
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#22C55E', marginLeft: 8 }}>Challenge already completed</Text>
            </View>
          )}
        </ScrollView>

        <View style={[S.navRow, { backgroundColor: C.bg, gap: 10, paddingBottom: navPadBottom }]}>
          {!challengeDone && (
            <TouchableOpacity
              onPress={handleAcceptChallenge}
              disabled={completing}
              style={[S.navBtn, { backgroundColor: dc + '18', borderWidth: 1.5, borderColor: dc + '55', flex: 1, justifyContent: 'center' }]}
            >
              {completing
                ? <ActivityIndicator size="small" color={dc} />
                : <>
                    <Ionicons name="trophy-outline" size={15} color={dc} style={{ marginRight: 6 }} />
                    <Text style={{ fontSize: 13, fontWeight: '700', color: dc }}>Mark Done</Text>
                  </>}
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={completeLesson}
            style={[S.navBtnPrimary, { backgroundColor: unitColor, flex: 1, justifyContent: 'center' }]}
          >
            <Ionicons name="checkmark-circle-outline" size={16} color="#fff" style={{ marginRight: 6 }} />
            <Text style={S.navBtnLabel}>Complete Lesson</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    );
  }

  // ── Root render ────────────────────────────────────────────────────────────

  return (
    <View style={[S.root, { backgroundColor: C.bg }]}>
      <View style={[S.lessonHeader, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={handleBack} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <Ionicons name="close" size={24} color={C.textMuted} />
        </TouchableOpacity>
        <View style={[S.progressBarBg, { backgroundColor: C.border }]}>
          <Animated.View style={[S.progressFill, {
            backgroundColor: unitColor,
            width: progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
          }]} />
        </View>
      </View>

      <View style={{ flex: 1 }} onLayout={e => setPagerHeight(e.nativeEvent.layout.height)}>
        {pagerHeight > 0 && (
          <ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            scrollEnabled={false}
            showsHorizontalScrollIndicator={false}
            style={StyleSheet.absoluteFill}
          >
            <View style={{ width: SCREEN_W, height: pagerHeight }}><LearnStep /></View>
            <View style={{ width: SCREEN_W, height: pagerHeight }}><QuizStep /></View>
            <View style={{ width: SCREEN_W, height: pagerHeight }}><ChallengeStep /></View>
          </ScrollView>
        )}
      </View>
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1 },

  lessonHeader:  { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 12, gap: 14 },
  progressBarBg: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden' },
  progressFill:  { height: '100%', borderRadius: 4 },

  stepContent: { padding: 20, paddingBottom: 16 },

  illustration:      { borderRadius: 24, height: 200, alignItems: 'center', justifyContent: 'center', marginBottom: 24, overflow: 'hidden' },
  illustrationInner: { width: 120, height: 120, borderRadius: 60, alignItems: 'center', justifyContent: 'center' },

  dotRow: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginBottom: 20 },
  dot:    { width: 7, height: 7, borderRadius: 4 },

  cardHeading: { fontSize: 22, fontWeight: '900', lineHeight: 28, marginBottom: 12 },
  cardBody:    { fontSize: 15, lineHeight: 24, marginBottom: 16 },
  insightBox:  { borderLeftWidth: 3, paddingLeft: 14, paddingVertical: 12, borderRadius: 4, marginTop: 8 },
  sectionLabel:{ fontSize: 11, fontWeight: '700', letterSpacing: 1.2, marginBottom: 8 },

  navRow:        { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16 },
  navBtn:        { height: 50, borderRadius: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  navBtnPrimary: { height: 50, borderRadius: 14, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center' },
  navBtnLabel:   { fontSize: 15, fontWeight: '700', color: '#fff' },

  quizHeader:   { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, alignSelf: 'flex-start', marginBottom: 16 },
  questionText: { fontSize: 18, fontWeight: '800', lineHeight: 26, marginBottom: 20 },
  optionBtn:    { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, borderWidth: 1.5, padding: 14 },
  optionLetter: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  optionText:   { flex: 1, fontSize: 14, fontWeight: '600', lineHeight: 20 },
  feedbackBox:  { borderWidth: 1.5, borderRadius: 12, padding: 14, marginTop: 16 },

  scoreCircle: { width: 120, height: 120, borderRadius: 60, borderWidth: 4, alignItems: 'center', justifyContent: 'center' },
  scoreNum:    { fontSize: 36, fontWeight: '900' },

  focusBox: { borderLeftWidth: 3, paddingLeft: 14, paddingVertical: 12, borderRadius: 4, marginBottom: 8 },

  quoteBubble:    { borderRadius: 14, borderWidth: 1, padding: 16, marginBottom: 16 },
  originalBubble: { borderRadius: 14, borderWidth: 1.5, padding: 16, marginBottom: 16 },
  scriptCard:     { borderRadius: 14, borderWidth: 1, padding: 16, marginBottom: 16 },
  scriptBlank:    { borderRadius: 8, borderWidth: 1.5, borderStyle: 'dashed', paddingVertical: 8, paddingHorizontal: 12, alignSelf: 'flex-start', minWidth: 140 },

  challengeMeta: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, padding: 14, marginBottom: 16 },
  diffBadge:     { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  tagBadge:      { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  doneBox:       { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: 12, padding: 14 },
});
