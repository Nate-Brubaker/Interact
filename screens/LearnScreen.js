import { useState, useCallback } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useTheme, SPACE } from '../lib/theme';
import { UNITS } from '../constants/lessons';
import { ART } from '../constants/art';
import { ArtScreen, ThemedText, SectionHeader, Row, Button, Steps } from '../components/ui';

const STORAGE_KEY = 'learn_completed';
const NUM_COL = 44; // width of the lesson-number column; hairlines inset to match

export default function LearnScreen() {
  const navigation = useNavigation();
  const { colors: C } = useTheme();
  const [completed, setCompleted] = useState(new Set());

  useFocusEffect(useCallback(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(v => { if (v) setCompleted(new Set(JSON.parse(v))); });
  }, []));

  function openLesson(lesson, unit) {
    navigation.navigate('LessonDetail', { lessonId: lesson.id, unitId: unit.id });
  }

  let nextLesson = null;
  let nextUnit   = null;
  outer: for (const unit of UNITS) {
    if (unit.locked) continue;
    for (const lesson of unit.lessons) {
      if (!completed.has(lesson.id)) { nextLesson = lesson; nextUnit = unit; break outer; }
    }
  }

  const openUnits   = UNITS.filter(u => !u.locked);
  const lockedUnits = UNITS.filter(u => u.locked);
  const allLessons  = openUnits.flatMap(u => u.lessons);
  const totalDone   = allLessons.filter(l => completed.has(l.id)).length;
  const nextIndex   = nextUnit ? nextUnit.lessons.indexOf(nextLesson) + 1 : 0;

  const unitDone = nextUnit ? nextUnit.lessons.filter(l => completed.has(l.id)).length : 0;

  return (
    <ArtScreen
      art={ART.learn}
      heroHeight={310}
      offsetY={10}
      scale={1.2}
      hero={nextLesson ? (
        <View style={{ marginTop: SPACE.lg }}>
          <ThemedText variant="hero" accessibilityRole="header" style={{ maxWidth: 320 }}>{nextLesson.title}</ThemedText>
          <ThemedText variant="subhead" tone="onArtSec" style={{ marginTop: SPACE.sm }}>
            Lesson {nextIndex} of {nextUnit.lessons.length} in {nextUnit.title}, {nextLesson.duration}
          </ThemedText>
          <View style={{ marginTop: 18 }}>
            <Steps total={nextUnit.lessons.length} done={unitDone} onArt width={200} label={`${unitDone} of ${nextUnit.lessons.length} lessons done in ${nextUnit.title}`} />
          </View>
          <Button title="Start lesson" variant="onArt" onPress={() => openLesson(nextLesson, nextUnit)} style={{ marginTop: 22, alignSelf: 'flex-start' }} />
        </View>
      ) : (
        <View style={{ marginTop: SPACE.lg }}>
          <ThemedText variant="hero" accessibilityRole="header">You finished every open lesson</ThemedText>
          <ThemedText variant="callout" tone="onArtSec" style={{ marginTop: SPACE.sm }}>
            {totalDone} of {allLessons.length} done. New units are on the way, so keep practicing in the Trainer.
          </ThemedText>
        </View>
      )}
    >
      {/* ── Units, each a numbered sequence ──────────────────────────────── */}
      {openUnits.map(unit => {
        const doneCt = unit.lessons.filter(l => completed.has(l.id)).length;
        return (
          <View key={unit.id}>
            <SectionHeader first={unit === openUnits[0]} detail={`${doneCt} of ${unit.lessons.length}`}>{unit.title}</SectionHeader>
            {unit.lessons.map((lesson, idx) => {
              const done     = completed.has(lesson.id);
              const isNext   = lesson === nextLesson;
              const isLocked = idx > 0 && !completed.has(unit.lessons[idx - 1].id);
              return (
                <Row
                  key={lesson.id}
                  onPress={() => openLesson(lesson, unit)}
                  disabled={isLocked}
                  last={idx === unit.lessons.length - 1}
                  inset={SPACE.gutter + NUM_COL}
                  style={isNext ? { backgroundColor: C.accentTint } : undefined}
                  accessibilityLabel={`Lesson ${idx + 1}, ${lesson.title}${done ? ', done' : isLocked ? ', locked' : ''}`}
                  accessibilityState={{ disabled: isLocked }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', opacity: isLocked ? 0.45 : 1 }}>
                    <View style={{ width: NUM_COL }}>
                      {done ? (
                        <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' }}>
                          <Ionicons name="checkmark" size={18} color={C.onAccent} />
                        </View>
                      ) : (
                        <ThemedText variant="numeral" tone={isNext ? 'accent' : 'textMuted'} style={{ width: 30, textAlign: 'center' }}>{idx + 1}</ThemedText>
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <ThemedText variant={isNext ? 'headline' : 'body'} tone={done ? 'textSec' : 'text'}>{lesson.title}</ThemedText>
                      <ThemedText variant="footnote" style={{ marginTop: 2 }}>
                        {isLocked ? `Opens after lesson ${idx}` : lesson.duration}
                      </ThemedText>
                    </View>
                    <ThemedText variant="subhead" tone={isNext ? 'accent' : 'textMuted'} style={{ marginLeft: 12, fontWeight: isNext ? '600' : '500' }}>
                      {done ? 'Done' : isNext ? 'Next' : ''}
                    </ThemedText>
                  </View>
                </Row>
              );
            })}
          </View>
        );
      })}

      {/* ── Coming soon ──────────────────────────────────────────────────── */}
      {lockedUnits.length > 0 && (
        <>
          <SectionHeader>Coming soon</SectionHeader>
          {lockedUnits.map((unit, i) => (
            <Row key={unit.id} last={i === lockedUnits.length - 1}>
              <ThemedText tone="textSec">{unit.title}</ThemedText>
              <ThemedText variant="footnote" tone="textMuted" style={{ marginTop: 2 }}>{unit.lessons.length} lessons</ThemedText>
            </Row>
          ))}
        </>
      )}
    </ArtScreen>
  );
}
