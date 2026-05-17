import { useState, useCallback, useRef, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Dimensions, Modal, Animated, PanResponder } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../lib/theme';
import { UNITS } from '../constants/lessons';

const { width: SCREEN_W } = Dimensions.get('window');
const STORAGE_KEY = 'learn_completed';
const LESSON_CARD_W = (SCREEN_W - 32 - 10) / 2;

export default function LearnScreen() {
  const { dark, colors: C } = useTheme();
  const navigation = useNavigation();
  const [completed,      setCompleted]      = useState(new Set());
  const [selectedUnitId, setSelectedUnitId] = useState(UNITS.find(u => !u.locked)?.id ?? UNITS[0].id);
  const [sheetOpen,      setSheetOpen]      = useState(false);

  const sheetY      = useRef(new Animated.Value(600)).current;
  const dismissRef  = useRef(null);
  const closeSheet  = useRef(null);

  const panResponder = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder:  () => true,
    onPanResponderMove: (_, g) => { if (g.dy > 0) sheetY.setValue(g.dy); },
    onPanResponderRelease: (_, g) => {
      if (g.dy > 80 || g.vy > 0.5) {
        Animated.timing(sheetY, { toValue: 700, duration: 220, useNativeDriver: true })
          .start(() => dismissRef.current?.());
      } else {
        Animated.spring(sheetY, { toValue: 0, tension: 65, friction: 11, useNativeDriver: true }).start();
      }
    },
  })).current;

  useEffect(() => {
    if (sheetOpen) {
      dismissRef.current = () => { setSheetOpen(false); sheetY.setValue(600); };
      closeSheet.current = () => {
        Animated.timing(sheetY, { toValue: 700, duration: 220, useNativeDriver: true })
          .start(() => dismissRef.current?.());
      };
      sheetY.setValue(600);
      Animated.spring(sheetY, { toValue: 0, tension: 65, friction: 11, useNativeDriver: true }).start();
    }
  }, [sheetOpen]);

  useFocusEffect(useCallback(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(v => {
      if (v) setCompleted(new Set(JSON.parse(v)));
    });
  }, []));

  function openLesson(lesson, unit) {
    navigation.navigate('LessonDetail', { lessonId: lesson.id, unitId: unit.id });
  }

  function selectUnit(unitId) {
    setSelectedUnitId(unitId);
    closeSheet.current?.();
  }

  let nextLesson = null;
  let nextUnit   = null;
  outer: for (const unit of UNITS) {
    if (unit.locked) continue;
    for (const lesson of unit.lessons) {
      if (!completed.has(lesson.id)) { nextLesson = lesson; nextUnit = unit; break outer; }
    }
  }

  const unlockedLessons = UNITS.filter(u => !u.locked).flatMap(u => u.lessons);
  const totalDone       = unlockedLessons.filter(l => completed.has(l.id)).length;
  const totalLessons    = unlockedLessons.length;
  const overallPct      = totalLessons > 0 ? Math.round((totalDone / totalLessons) * 100) : 0;

  const selectedUnit = UNITS.find(u => u.id === selectedUnitId) ?? UNITS[0];
  const selectedDone = selectedUnit.lessons.filter(l => completed.has(l.id)).length;
  const selectedPct  = selectedUnit.lessons.length > 0 ? selectedDone / selectedUnit.lessons.length : 0;

  return (
    <>
      <ScrollView
        style={{ flex: 1, backgroundColor: C.bg }}
        contentContainerStyle={{ paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Overall progress */}
        <View style={[S.progressCard, { backgroundColor: C.card }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: C.text }}>
              {totalDone} of {totalLessons} lessons complete
            </Text>
            <View style={{ height: 5, borderRadius: 3, backgroundColor: dark ? '#1E293B' : '#F1F5F9', marginTop: 10, overflow: 'hidden' }}>
              <View style={{ height: '100%', width: `${overallPct}%`, backgroundColor: C.accent, borderRadius: 3 }} />
            </View>
          </View>
          <Text style={{ fontSize: 22, fontWeight: '900', color: C.accent, marginLeft: 18 }}>{overallPct}%</Text>
        </View>

        {/* Up next */}
        {nextLesson && (
          <>
            <Text style={[S.section, { color: C.textMuted, paddingHorizontal: 16 }]}>UP NEXT</Text>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => openLesson(nextLesson, nextUnit)}
              style={[S.continueCard, { backgroundColor: nextUnit.color, marginHorizontal: 16 }]}
            >
              <View style={S.continueRow}>
                <View style={[S.continueIconWrap, { backgroundColor: 'rgba(255,255,255,0.18)' }]}>
                  <Ionicons name={nextUnit.icon} size={22} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={S.continueUnitLabel}>{nextUnit.title}</Text>
                  <Text style={S.continueLessonTitle} numberOfLines={1}>{nextLesson.title}</Text>
                </View>
                <View style={[S.playBtn, { backgroundColor: 'rgba(255,255,255,0.22)' }]}>
                  <Ionicons name="play" size={14} color="#fff" />
                </View>
              </View>
              <Text style={S.continueMeta}>{nextLesson.duration} · Tap to start</Text>
            </TouchableOpacity>
          </>
        )}

        {/* Unit selector row */}
        <Text style={[S.section, { color: C.textMuted, marginTop: 24, paddingHorizontal: 16 }]}>UNIT</Text>
        <TouchableOpacity
          onPress={() => setSheetOpen(true)}
          activeOpacity={0.75}
          style={[S.unitSelectorRow, {
            backgroundColor: selectedUnit.color + '12',
            borderColor: selectedUnit.color + '35',
            marginHorizontal: 16,
          }]}
        >
          <View style={[S.unitSelectorIcon, { backgroundColor: selectedUnit.color + '22' }]}>
            <Ionicons name={selectedUnit.icon} size={20} color={selectedUnit.color} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[S.unitSelectorTitle, { color: C.text }]}>{selectedUnit.title}</Text>
            <Text style={{ fontSize: 11, color: C.textMuted }}>{selectedDone} of {selectedUnit.lessons.length} complete</Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 4 }}>
            <Text style={{ fontSize: 16, fontWeight: '900', color: selectedUnit.color }}>{Math.round(selectedPct * 100)}%</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
              <Text style={{ fontSize: 10, fontWeight: '600', color: C.textMuted }}>Change</Text>
              <Ionicons name="chevron-down" size={12} color={C.textMuted} />
            </View>
          </View>
        </TouchableOpacity>

        {/* Lesson grid */}
        {!selectedUnit.locked && (
          <View style={[S.lessonGrid, { marginTop: 12, paddingHorizontal: 16 }]}>
            {selectedUnit.lessons.map((lesson, idx) => {
              const done     = completed.has(lesson.id);
              const isNext   = lesson === nextLesson;
              const isLocked = idx > 0 && !completed.has(selectedUnit.lessons[idx - 1].id);
              return (
                <TouchableOpacity
                  key={lesson.id}
                  onPress={() => !isLocked && openLesson(lesson, selectedUnit)}
                  activeOpacity={isLocked ? 1 : 0.75}
                  style={[S.lessonCard, {
                    backgroundColor: done ? selectedUnit.color + '12' : C.card,
                    borderColor: done
                      ? selectedUnit.color + '30'
                      : (isNext && !isLocked ? selectedUnit.color + '60' : C.border),
                    opacity: isLocked ? 0.45 : 1,
                  }]}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <View style={[S.lessonCardIcon, {
                      backgroundColor: done
                        ? selectedUnit.color + '22'
                        : (isNext && !isLocked ? selectedUnit.color + '15' : (dark ? '#1E293B' : '#F1F5F9')),
                    }]}>
                      {done
                        ? <Ionicons name="checkmark" size={14} color={selectedUnit.color} />
                        : isLocked
                          ? <Ionicons name="lock-closed" size={12} color={C.textMuted} />
                          : <Ionicons name={selectedUnit.icon} size={14} color={selectedUnit.color} />
                      }
                    </View>
                    {isNext && !done && !isLocked && (
                      <View style={[S.nextBadge, { backgroundColor: selectedUnit.color }]}>
                        <Text style={S.nextBadgeText}>NEXT</Text>
                      </View>
                    )}
                    {done && (
                      <View style={[S.doneBadge, { backgroundColor: selectedUnit.color + '20' }]}>
                        <Text style={[S.doneBadgeText, { color: selectedUnit.color }]}>DONE</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[S.lessonCardTitle, { color: done ? C.textMuted : C.text }]} numberOfLines={2}>
                    {lesson.title}
                  </Text>
                  <Text style={{ fontSize: 10, color: C.textMuted, marginTop: 5 }}>{lesson.duration}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Unit picker sheet */}
      <Modal visible={sheetOpen} transparent animationType="none" onRequestClose={() => closeSheet.current?.()}>
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Animated.View
            style={[StyleSheet.absoluteFill, {
              backgroundColor: '#000',
              opacity: sheetY.interpolate({ inputRange: [0, 600], outputRange: [0.45, 0], extrapolate: 'clamp' }),
            }]}
            pointerEvents="none"
          />
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={() => closeSheet.current?.()} />
          <Animated.View
            style={[S.sheet, { backgroundColor: C.card, transform: [{ translateY: sheetY }] }]}
          >
            <View style={S.sheetHandleArea} {...panResponder.panHandlers}>
              <View style={[S.sheetHandle, { backgroundColor: C.border }]} />
            </View>
            <Text style={[S.sheetTitle, { color: C.text }]}>Choose a Unit</Text>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
              {UNITS.map(unit => {
                const doneCt = unit.lessons.filter(l => completed.has(l.id)).length;
                const pct    = unit.lessons.length > 0 ? doneCt / unit.lessons.length : 0;
                const sel    = unit.id === selectedUnitId;
                return (
                  <TouchableOpacity
                    key={unit.id}
                    onPress={() => !unit.locked && selectUnit(unit.id)}
                    activeOpacity={unit.locked ? 1 : 0.75}
                    style={[S.sheetRow, {
                      backgroundColor: sel ? unit.color + '12' : 'transparent',
                      borderColor: sel ? unit.color + '35' : C.divider,
                      opacity: unit.locked ? 0.45 : 1,
                    }]}
                  >
                    <View style={[S.sheetRowIcon, { backgroundColor: unit.locked ? (dark ? '#1E293B' : '#F1F5F9') : unit.color + '20' }]}>
                      <Ionicons
                        name={unit.locked ? 'lock-closed-outline' : unit.icon}
                        size={20}
                        color={unit.locked ? C.textMuted : unit.color}
                      />
                    </View>
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text style={[S.sheetRowTitle, { color: unit.locked ? C.textMuted : C.text }]}>{unit.title}</Text>
                      {unit.locked ? (
                        <Text style={{ fontSize: 11, color: C.textMuted }}>Coming soon</Text>
                      ) : (
                        <View style={{ gap: 4 }}>
                          <Text style={{ fontSize: 11, color: C.textMuted }}>{doneCt}/{unit.lessons.length} lessons</Text>
                          <View style={{ height: 3, borderRadius: 2, backgroundColor: dark ? '#1E293B' : '#F1F5F9', overflow: 'hidden', width: 80 }}>
                            <View style={{ height: '100%', width: `${Math.round(pct * 100)}%`, backgroundColor: unit.color, borderRadius: 2 }} />
                          </View>
                        </View>
                      )}
                    </View>
                    {sel && !unit.locked && (
                      <Ionicons name="checkmark-circle" size={22} color={unit.color} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    </>
  );
}

const S = StyleSheet.create({
  section: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, marginBottom: 10 },

  progressCard: {
    flexDirection: 'row', alignItems: 'center', borderRadius: 16, padding: 16, margin: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },

  continueCard: {
    borderRadius: 18, padding: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.18, shadowRadius: 12, elevation: 5,
  },
  continueRow:         { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 },
  continueIconWrap:    { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  continueUnitLabel:   { fontSize: 11, color: 'rgba(255,255,255,0.65)', fontWeight: '600', marginBottom: 2 },
  continueLessonTitle: { fontSize: 15, fontWeight: '800', color: '#fff' },
  continueMeta:        { fontSize: 11, color: 'rgba(255,255,255,0.55)' },
  playBtn:             { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },

  unitSelectorRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 14, borderRadius: 16, borderWidth: 1.5,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
  },
  unitSelectorIcon:  { width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  unitSelectorTitle: { fontSize: 15, fontWeight: '700', marginBottom: 2 },

  lessonGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  lessonCard: {
    width: LESSON_CARD_W, borderRadius: 14, padding: 12, borderWidth: 1.5,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  lessonCardIcon:  { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  lessonCardTitle: { fontSize: 13, fontWeight: '700', lineHeight: 18 },

  nextBadge:     { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  nextBadgeText: { fontSize: 8, fontWeight: '800', color: '#fff', letterSpacing: 0.5 },
  doneBadge:     { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  doneBadgeText: { fontSize: 8, fontWeight: '800', letterSpacing: 0.5 },

  sheet: {
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingHorizontal: 20,
    maxHeight: '75%',
    shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.12, shadowRadius: 16, elevation: 12,
  },
  sheetHandleArea: { alignItems: 'center', paddingTop: 12, paddingBottom: 4 },
  sheetHandle:     { width: 36, height: 4, borderRadius: 2 },
  sheetTitle:      { fontSize: 17, fontWeight: '800', marginBottom: 16, marginTop: 8 },

  sheetRow: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingVertical: 14, paddingHorizontal: 12,
    borderRadius: 14, borderWidth: 1, marginBottom: 8,
  },
  sheetRowIcon:  { width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  sheetRowTitle: { fontSize: 15, fontWeight: '700' },
});
