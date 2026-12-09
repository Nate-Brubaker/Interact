import { useState, useEffect, useRef, useCallback } from 'react';
import { View, ScrollView, Pressable, StyleSheet, Animated, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme, SPACE, RADIUS } from '../lib/theme';
import { Block, ThemedText, Line, Row, ValueRow, Button, ArtBackdrop } from '../components/ui';
import { ART } from '../constants/art';
import { StatusBar } from 'expo-status-bar';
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

  function renderLearn() {
    const card = lesson.content[cardIndex];
    const last = cardIndex === totalCards - 1;
    return (
      <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={S.stepContent} showsVerticalScrollIndicator={false} directionalLockEnabled>
          <ThemedText variant="display">{card.heading}</ThemedText>
          <ThemedText variant="body" tone="textSec" style={S.reading}>{card.body}</ThemedText>

          {last && lesson.insight ? (
            <View style={S.takeaway}>
              <ArtBackdrop source={ART.learn} offsetY={-80} scale={1.1} dim />
              <ThemedText variant="subhead" tone="onArtSec">Takeaway</ThemedText>
              <ThemedText variant="title" tone="onArt" style={{ marginTop: SPACE.sm, lineHeight: 28 }}>{lesson.insight}</ThemedText>
            </View>
          ) : null}
        </ScrollView>

        <View style={[S.navRow, { borderTopColor: C.divider, paddingBottom: navPadBottom }]}>
          <Button title="Back" variant="tinted" onPress={prevCard} disabled={cardIndex === 0} />
          <Button title={last ? 'Start quiz' : 'Next'} onPress={nextCard} style={{ flex: 1 }} />
        </View>
      </Animated.View>
    );
  }

  // ── QUIZ ───────────────────────────────────────────────────────────────────

  function renderQuiz() {
    const q             = lesson.quiz[qIndex];
    const currentAnswer = quizAnswers[qIndex];
    const answered      = currentAnswer !== null;
    const right         = answered && currentAnswer === q.correct;
    const LETTERS       = ['A', 'B', 'C', 'D'];
    const qType         = q.type ?? 'standard';

    return (
      <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: SPACE.group, paddingBottom: SPACE.lg }} showsVerticalScrollIndicator={false} directionalLockEnabled>
          <Block>
            {(qType === 'identify_tone' || qType === 'reword_quiz') && q.context
              ? <ThemedText variant="callout">{q.context}</ThemedText>
              : null}

            {(qType === 'identify_tone' || qType === 'match_intent') && (
              <Line size="title" style={{ marginTop: SPACE.lg }}>{q.statement}</Line>
            )}

            {qType === 'reword_quiz' && (
              <>
                <Line size="title" style={{ marginTop: SPACE.lg }}>{q.original}</Line>
                <ThemedText variant="footnote" style={{ marginTop: 6, marginLeft: Line.HANG.title }}>The original line</ThemedText>
              </>
            )}

            {qType === 'complete_script' && (
              <View style={{ marginTop: SPACE.lg, gap: SPACE.md }}>
                {q.conversation.map((line, i) => {
                  const blank = line.text === '____';
                  const you   = line.speaker === 'You';
                  return (
                    <View key={i} style={{ flexDirection: 'row' }}>
                      <ThemedText variant="subhead" tone={you ? 'accent' : 'textMuted'} style={{ width: 52 }}>{line.speaker}</ThemedText>
                      {blank ? (
                        answered
                          ? <ThemedText variant="callout" tone={right ? 'success' : 'danger'} style={{ flex: 1, fontWeight: '600' }}>{q.options[currentAnswer]}</ThemedText>
                          : <View style={{ flex: 1, borderBottomWidth: 2, borderColor: C.accent, height: 22, marginRight: SPACE.xl }} accessibilityLabel="Blank, choose an answer below" />
                      ) : (
                        <ThemedText variant="callout" tone="text" style={{ flex: 1 }}>{line.text}</ThemedText>
                      )}
                    </View>
                  );
                })}
              </View>
            )}

            <ThemedText variant="title" style={{ marginTop: SPACE.lg }}>
              {qType === 'standard' ? q.question : q.prompt}
            </ThemedText>
          </Block>

          {/* Options as plain rows */}
          <View style={{ marginTop: SPACE.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.divider }}>
            {q.options.map((opt, i) => {
              const isCorrect  = i === q.correct;
              const isSelected = i === currentAnswer;
              const tone = !answered ? 'text' : isCorrect ? 'success' : isSelected ? 'danger' : 'textMuted';
              return (
                <Row
                  key={i}
                  onPress={() => selectAnswer(i)}
                  disabled={answered}
                  last={i === q.options.length - 1}
                  inset={SPACE.gutter + 32}
                  accessibilityLabel={`${LETTERS[i]}, ${opt}${answered && isCorrect ? ', correct answer' : ''}${answered && isSelected && !isCorrect ? ', your answer, incorrect' : ''}`}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                    <ThemedText variant="headline" tone={answered ? tone : 'accent'} style={{ width: 32 }}>{LETTERS[i]}</ThemedText>
                    <ThemedText tone={tone} style={{ flex: 1, fontWeight: answered && (isCorrect || isSelected) ? '600' : '400' }}>{opt}</ThemedText>
                    {answered && (isCorrect || isSelected) ? (
                      <ThemedText variant="subhead" tone={isCorrect ? 'success' : 'danger'} style={{ marginLeft: SPACE.sm }}>
                        {isCorrect ? 'Correct' : 'Your pick'}
                      </ThemedText>
                    ) : null}
                  </View>
                </Row>
              );
            })}
          </View>

          {answered && (
            <Block style={{ marginTop: SPACE.lg }}>
              <ThemedText variant="headline" tone={right ? 'success' : 'danger'}>{right ? 'Correct' : 'Not quite'}</ThemedText>
              <ThemedText variant="callout" style={{ marginTop: 4 }}>
                {q.explanation ?? `The answer is: ${q.options[q.correct]}`}
              </ThemedText>
            </Block>
          )}
        </ScrollView>

        <View style={[S.navRow, { borderTopColor: C.divider, paddingBottom: navPadBottom }]}>
          <Button title="Back" variant="tinted" onPress={prevQuestion} />
          <Button
            title={qIndex < totalQ - 1 ? 'Next question' : 'Start practice'}
            onPress={nextQuestion}
            disabled={!answered}
            style={{ flex: 1 }}
          />
        </View>
      </Animated.View>
    );
  }

  // ── CHALLENGE ──────────────────────────────────────────────────────────────

  function renderChallenge() {
    if (!challenge) {
      return (
        <View style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: SPACE.gutter, paddingBottom: navPadBottom }}>
          <ThemedText variant="display" style={{ marginBottom: SPACE.lg }}>Nice work. That's the lesson.</ThemedText>
          <Button title="Finish lesson" onPress={completeLesson} />
        </View>
      );
    }

    return (
      <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: SPACE.group, paddingBottom: SPACE.lg }} showsVerticalScrollIndicator={false} directionalLockEnabled>
          <View style={S.challengeArt}>
            <ArtBackdrop source={ART.challenges} offsetY={-60} scale={1.2} />
            <ThemedText variant="hero" accessibilityRole="header">Try it for real: {challenge.title}</ThemedText>
            <ThemedText variant="body" tone="onArtSec" style={S.reading}>{challenge.description}</ThemedText>
          </View>

          <View style={{ marginTop: SPACE.lg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.divider }}>
            <ValueRow label="Difficulty" value={challenge.difficulty} />
            <ValueRow label="Reward" value={`${challenge.xp} XP`} />
            <ValueRow label="Skill" value={challenge.tag} last />
          </View>

          {challengeDone && (
            <Block style={{ marginTop: SPACE.lg }}>
              <ThemedText variant="headline" tone="success">You already completed this challenge</ThemedText>
            </Block>
          )}
        </ScrollView>

        <View style={[S.navRow, { borderTopColor: C.divider, paddingBottom: navPadBottom }]}>
          {!challengeDone && (
            <Button title="I did it" variant="tinted" loading={completing} onPress={handleAcceptChallenge} />
          )}
          <Button title="Finish lesson" onPress={completeLesson} style={{ flex: 1 }} />
        </View>
      </Animated.View>
    );
  }

  // ── Root render ────────────────────────────────────────────────────────────

  const stepLabel = step === 0 ? `${cardIndex + 1} of ${totalCards}`
    : step === 1 ? (drillsLaunched ? 'Practice' : `Question ${qIndex + 1} of ${totalQ}`)
    : 'Challenge';

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <View style={[S.lessonHeader, { paddingTop: insets.top + SPACE.sm }]}>
        <Pressable onPress={handleBack} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close lesson">
          <Ionicons name="close" size={26} color={C.textSec} />
        </Pressable>
        <View style={{ flex: 1, height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: C.accentBg }}>
          <Animated.View style={{
            height: '100%', borderRadius: 3, backgroundColor: C.accent,
            width: progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
          }} />
        </View>
        <ThemedText variant="subhead" style={{ textAlign: 'right' }}>{stepLabel}</ThemedText>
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
            <View style={{ width: SCREEN_W, height: pagerHeight }}>{renderLearn()}</View>
            <View style={{ width: SCREEN_W, height: pagerHeight }}>{renderQuiz()}</View>
            <View style={{ width: SCREEN_W, height: pagerHeight }}>{renderChallenge()}</View>
          </ScrollView>
        )}
      </View>
    </View>
  );
}

const S = StyleSheet.create({
  lessonHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACE.gutter, paddingBottom: SPACE.md, gap: SPACE.md },
  stepContent:  { paddingHorizontal: SPACE.gutter, paddingTop: SPACE.group, paddingBottom: SPACE.lg },
  reading:      { marginTop: SPACE.md, lineHeight: 27 },
  // The two art moments in a lesson: the takeaway, and the real-world challenge.
  takeaway:     { marginTop: SPACE.section, padding: SPACE.lg, borderRadius: RADIUS.sheet, borderCurve: 'continuous', overflow: 'hidden' },
  challengeArt: { paddingHorizontal: SPACE.gutter, paddingTop: SPACE.xl, paddingBottom: SPACE.xl, overflow: 'hidden' },
  navRow:       { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm + 2, paddingHorizontal: SPACE.gutter, paddingTop: SPACE.md - 4, borderTopWidth: StyleSheet.hairlineWidth },
});
