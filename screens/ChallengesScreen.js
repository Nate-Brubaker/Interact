import { useState, useMemo } from 'react';
import { View, LayoutAnimation, UIManager, Platform } from 'react-native';
import SegmentedControl from '@react-native-segmented-control/segmented-control';
import { CHALLENGES } from '../constants/challenges';
import { useTheme, SPACE } from '../lib/theme';
import { markChallengeComplete } from '../lib/api';
import { useData } from '../lib/DataContext';
import { ArtScreen, Block, ThemedText, SectionHeader, Row, Button, LevelProgress, LoadingState } from '../components/ui';
import { ART } from '../constants/art';
import { Ionicons } from '@expo/vector-icons';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// ─── Daily challenge (deterministic by date) ──────────────────────────────────
function getDailyChallenge() {
  const now  = new Date();
  const seed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  return CHALLENGES[seed % CHALLENGES.length];
}

const FILTERS = ['All', 'Easy', 'Medium', 'Hard'];

export default function ChallengesScreen() {
  const { dark, colors: C } = useTheme();
  const { completedIds, totalXP, levelInfo, loading, reload } = useData();

  const [completing, setCompleting] = useState(null);
  const [filterIdx,  setFilterIdx]  = useState(0);
  const [expanded,   setExpanded]   = useState(null);

  const daily  = useMemo(() => getDailyChallenge(), []);
  const filter = FILTERS[filterIdx];

  async function handleComplete(challengeId) {
    setCompleting(challengeId);
    try {
      await markChallengeComplete(challengeId);
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      await reload();
    } catch (_) {}
    setCompleting(null);
  }

  function toggleExpand(id) {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded(prev => (prev === id ? null : id));
  }

  const groups = useMemo(() => {
    const diffs = filter === 'All' ? ['Easy', 'Medium', 'Hard'] : [filter];
    return diffs.map(d => ({ difficulty: d, items: CHALLENGES.filter(c => c.difficulty === d) }));
  }, [filter]);

  if (loading) return <LoadingState />;

  const dailyDone = completedIds.has(daily.id);

  return (
    <ArtScreen
      art={ART.challenges}
      heroHeight={300}
      offsetY={-40}
      scale={1.25}
      hero={
        <View style={{ marginTop: SPACE.lg }}>
          <ThemedText variant="hero" accessibilityRole="header">Today: {daily.title}</ThemedText>
          <ThemedText variant="callout" tone="onArtSec" style={{ marginTop: SPACE.sm }}>{daily.description}</ThemedText>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 22, gap: 14 }}>
            {dailyDone
              ? <Button title="Done for today" variant="glass" icon="checkmark" disabled onPress={() => {}} style={{ opacity: 1 }} />
              : <Button title="I did it" variant="onArt" loading={completing === daily.id} onPress={() => handleComplete(daily.id)} />}
            <ThemedText variant="subhead" tone="onArtSec">+{daily.xp} XP</ThemedText>
          </View>
        </View>
      }
    >
      <Block>
        <LevelProgress levelInfo={levelInfo} totalXP={totalXP} />
      </Block>

      <Block spaced>
        <SegmentedControl
          values={FILTERS}
          selectedIndex={filterIdx}
          onChange={e => setFilterIdx(e.nativeEvent.selectedSegmentIndex)}
          appearance={dark ? 'dark' : 'light'}
        />
      </Block>

      {/* ── List ─────────────────────────────────────────────────────────── */}
      {groups.map(({ difficulty, items }) => {
        const done = items.filter(c => completedIds.has(c.id)).length;
        return (
          <View key={difficulty}>
            <SectionHeader detail={`${done} of ${items.length} done`}>{difficulty}</SectionHeader>
            {items.map((item, i) => {
              const isDone = completedIds.has(item.id);
              const isOpen = expanded === item.id;
              return (
                <Row
                  key={item.id}
                  onPress={() => toggleExpand(item.id)}
                  last={i === items.length - 1}
                  accessibilityLabel={`${item.title}, ${item.xp} XP${isDone ? ', done' : ''}`}
                  accessibilityState={{ expanded: isOpen }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                    <ThemedText tone={isDone ? 'textSec' : 'text'} style={{ flex: 1 }} numberOfLines={isOpen ? undefined : 1}>
                      {item.title}
                    </ThemedText>
                    {isDone ? (
                      <Ionicons name="checkmark-circle" size={22} color={C.accent} style={{ marginLeft: 12 }} accessibilityLabel="Done" />
                    ) : (
                      <ThemedText variant="subhead" tone="accent" style={{ marginLeft: 12, fontVariant: ['tabular-nums'] }}>+{item.xp} XP</ThemedText>
                    )}
                  </View>
                  {isOpen ? (
                    <View style={{ marginTop: SPACE.sm }}>
                      <ThemedText variant="callout">{item.description}</ThemedText>
                      {!isDone && (
                        <Button
                          title="Mark complete"
                          size="sm"
                          loading={completing === item.id}
                          onPress={() => handleComplete(item.id)}
                          style={{ alignSelf: 'flex-start', marginTop: 14 }}
                        />
                      )}
                    </View>
                  ) : (
                    <ThemedText variant="footnote" style={{ marginTop: 2 }}>{item.tag}</ThemedText>
                  )}
                </Row>
              );
            })}
          </View>
        );
      })}
    </ArtScreen>
  );
}
