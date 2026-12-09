import { useState, useCallback, useMemo } from 'react';
import { View, ScrollView, StyleSheet, Modal, Alert, Dimensions } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';
import { getSettings, saveSettings } from '../lib/settings';
import { BADGES } from '../constants/badges';
import { useTheme, SPACE } from '../lib/theme';
import SegmentedControl from '@react-native-segmented-control/segmented-control';
import { ArtScreen, Block, ThemedText, SectionHeader, Row, ValueRow, SwitchRow, Button, LevelProgress, LoadingState, Avatar, TextField } from '../components/ui';
import { ART } from '../constants/art';
import { STATS, prepareChartData } from '../lib/chartHelpers';
import { useData } from '../lib/DataContext';
import { getBadgeStats } from '../lib/badgeStats';
import StreakCard from '../components/StreakCard';
import ActivityCalendar from '../components/ActivityCalendar';
import SkillRadar from '../components/SkillRadar';

const { width: SCREEN_W } = Dimensions.get('window');
const CHART_W = SCREEN_W - 28;

// ─── Main component ───────────────────────────────────────────────────────────
export default function ProfileScreen() {
  const { dark, setDark, useSystem, setUseSystem, colors: C } = useTheme();
  const { sessions, completedIds, totalXP, levelInfo, currentStreak, loading: dataLoading } = useData();

  const [profileLoading, setProfileLoading] = useState(true);
  const [displayName,    setDisplayName]    = useState('');
  const [email,          setEmail]          = useState('');
  const [avatarUri,      setAvatarUri]      = useState(null);
  const [editingName,    setEditingName]    = useState(false);
  const [nameInput,      setNameInput]      = useState('');
  const [currentStatIdx, setCurrentStatIdx] = useState(0);
  const [settings,       setSettings]       = useState({ practiceReminders: false, hapticFeedback: true });

  useFocusEffect(useCallback(() => { loadProfile(); }, []));

  async function loadProfile() {
    setProfileLoading(true);
    const [{ data: { user } }, storedName, storedAvatar, settingsData] = await Promise.all([
      supabase.auth.getUser(),
      AsyncStorage.getItem('profile_display_name'),
      AsyncStorage.getItem('profile_avatar_uri'),
      getSettings(),
    ]);

    setEmail(user?.email ?? '');
    if (storedAvatar) setAvatarUri(storedAvatar);
    if (settingsData) setSettings(settingsData);

    const name = storedName
      || user?.user_metadata?.full_name
      || user?.email?.split('@')[0]
      || 'You';
    setDisplayName(name);
    setProfileLoading(false);
  }

  async function pickAvatar() {
    let { status } = await ImagePicker.getMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      ({ status } = await ImagePicker.requestMediaLibraryPermissionsAsync());
    }
    if (status !== 'granted') return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!result.canceled) {
      const uri = result.assets[0].uri;
      setAvatarUri(uri);
      await AsyncStorage.setItem('profile_avatar_uri', uri);
    }
  }

  async function saveName() {
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    await AsyncStorage.setItem('profile_display_name', trimmed);
    setDisplayName(trimmed);
    setEditingName(false);
  }

  async function updateSetting(key, value) {
    const next = { ...settings, [key]: value };
    setSettings(next);
    await saveSettings({ [key]: value });
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) Alert.alert('Sign out failed', error.message);
  }

  function chartConfigForStat(stat) {
    const hex = stat?.color ?? C.accent;
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return {
      backgroundColor: C.bg, backgroundGradientFrom: C.bg, backgroundGradientTo: C.bg,
      decimalPlaces: 1,
      color:      (o = 1) => `rgba(${r},${g},${b},${o})`,
      labelColor: ()      => C.textMuted,
      strokeWidth: 2.5,
      propsForDots: { r: '4', strokeWidth: '2', stroke: hex },
      propsForBackgroundLines: { stroke: C.divider, strokeDasharray: '' },
    };
  }

  const badgeStats = useMemo(() => getBadgeStats({
    sessions, completedIds, streak: currentStreak, levelIndex: levelInfo.index,
  }), [sessions, completedIds, currentStreak, levelInfo.index]);


  if (profileLoading || dataLoading) return <LoadingState />;

  return (
    <ArtScreen
      art={ART.profile}
      heroHeight={300}
      offsetY={-30}
      scale={1.25}
      hero={
        <View style={{ marginTop: SPACE.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md }}>
            <View style={{ borderRadius: 45, borderWidth: 3, borderColor: C.onArt }}>
              <Avatar uri={avatarUri} name={displayName} size={84} onPress={pickAvatar} accessibilityLabel="Change profile photo" />
            </View>
            <View style={{ flex: 1 }}>
              <ThemedText variant="hero" numberOfLines={1} accessibilityRole="header">{displayName}</ThemedText>
              <ThemedText variant="footnote" tone="onArtSec" numberOfLines={1} style={{ marginTop: 2 }}>{email}</ThemedText>
            </View>
          </View>
          <Button title="Edit name" variant="glass" size="sm" onPress={() => { setNameInput(displayName); setEditingName(true); }} style={{ alignSelf: 'flex-start', marginTop: 14 }} />
          <View style={{ marginTop: 22 }}>
            <LevelProgress levelInfo={levelInfo} totalXP={totalXP} onArt />
          </View>
        </View>
      }
    >
      {/* ── Totals as plain rows ──────────────────────────────────────────── */}
      <SectionHeader first>Your practice</SectionHeader>
      {[
        { label: 'Conversations', value: sessions.length },
        { label: 'Challenges done', value: completedIds.size },
        { label: 'Current streak', value: `${currentStreak} ${currentStreak === 1 ? 'day' : 'days'}` },
      ].map(({ label, value }, i, arr) => (
        <ValueRow key={label} label={label} value={value} last={i === arr.length - 1} />
      ))}

      {/* ── Activity ──────────────────────────────────────────────────────── */}
      <SectionHeader>Activity this month</SectionHeader>
      <View style={{ flexDirection: 'row', gap: 16, paddingHorizontal: SPACE.gutter, alignItems: 'flex-start' }}>
        <ActivityCalendar sessions={sessions} />
        <StreakCard currentStreak={currentStreak} sessions={sessions} />
      </View>

      {/* ── Skills ────────────────────────────────────────────────────────── */}
      {sessions.length > 0 && (
        <>
          <SectionHeader>Skill snapshot</SectionHeader>
          <Block><SkillRadar sessions={sessions} /></Block>
        </>
      )}

      {sessions.length > 0 && (
        <>
          <SectionHeader>Over time</SectionHeader>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={e => setCurrentStatIdx(Math.round(e.nativeEvent.contentOffset.x / SCREEN_W))}
            scrollEventThrottle={16}
          >
            {STATS.map(stat => {
              const data = prepareChartData(sessions, stat.key);
              return (
                <View key={stat.key} style={{ width: SCREEN_W, paddingHorizontal: SPACE.gutter }}>
                  <ThemedText variant="headline" style={{ marginBottom: SPACE.sm }}>{stat.label}</ThemedText>
                  {data ? (
                    <>
                      <LineChart
                        data={data}
                        width={CHART_W}
                        height={180}
                        chartConfig={chartConfigForStat(stat)}
                        bezier
                        withInnerLines
                        withOuterLines={false}
                        withVerticalLines={false}
                        style={{ marginLeft: -12 }}
                      />
                      {stat.key === 'grade' && (
                        <ThemedText variant="caption">A+ is 10, A is 9.5, B is 8, C is 6.5, D is 5, F is 3</ThemedText>
                      )}
                    </>
                  ) : (
                    <ThemedText variant="footnote">Finish two more conversations to see a trend.</ThemedText>
                  )}
                </View>
              );
            })}
          </ScrollView>
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 12 }}>
            {STATS.map((stat, i) => (
              <View key={stat.key} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: currentStatIdx === i ? C.accent : C.borderMid }} />
            ))}
          </View>
        </>
      )}

      {/* ── Badges ────────────────────────────────────────────────────────── */}
      <SectionHeader detail={`${BADGES.filter(b => b.check(badgeStats)).length} of ${BADGES.length}`}>Badges</SectionHeader>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: SPACE.gutter - 4 }}>
        {BADGES.map(badge => {
          const earned = badge.check(badgeStats);
          return (
            <View key={badge.id} style={[S.badge, { opacity: earned ? 1 : 0.35 }]} accessibilityLabel={`${badge.title}${earned ? ', earned' : ', not earned yet'}`}>
              <Ionicons name={badge.icon} size={28} color={earned ? badge.color : C.textMuted} />
              <ThemedText variant="caption" tone={earned ? 'text' : 'textSec'} style={{ textAlign: 'center', marginTop: 6 }} numberOfLines={2}>
                {badge.title}
              </ThemedText>
            </View>
          );
        })}
      </View>

      {/* ── Settings ──────────────────────────────────────────────────────── */}
      <SectionHeader>Settings</SectionHeader>
      <SwitchRow
        title="Match system appearance"
        description="Follow your phone's light or dark setting."
        value={useSystem}
        onValueChange={setUseSystem}
      />
      {!useSystem && (
        <Row>
          <SegmentedControl
            values={['Light', 'Dark']}
            selectedIndex={dark ? 1 : 0}
            onChange={e => setDark(e.nativeEvent.selectedSegmentIndex === 1)}
            appearance={dark ? 'dark' : 'light'}
          />
        </Row>
      )}
      <SwitchRow
        title="Haptic feedback"
        description="Vibrate when recording starts and stops."
        value={settings.hapticFeedback}
        onValueChange={v => updateSetting('hapticFeedback', v)}
      />
      <SwitchRow
        title="Practice reminders"
        description="A daily nudge to keep your skills sharp."
        value={settings.practiceReminders}
        onValueChange={v => updateSetting('practiceReminders', v)}
        last
      />

      <View style={{ marginTop: SPACE.section }}>
        <Row onPress={signOut} last accessibilityLabel="Sign out">
          <ThemedText tone="danger">Sign out</ThemedText>
        </Row>
      </View>

      {/* ── Edit name ─────────────────────────────────────────────────────── */}
      <Modal visible={editingName} transparent animationType="fade" onRequestClose={() => setEditingName(false)}>
        <View style={S.modalOverlay}>
          <View style={[S.modalBox, { backgroundColor: C.card }]}>
            <ThemedText variant="headline" style={{ marginBottom: 14 }}>Display name</ThemedText>
            <TextField
              value={nameInput}
              onChangeText={setNameInput}
              autoFocus
              placeholder="Your name"
              maxLength={30}
              onSubmitEditing={saveName}
            />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
              <Button title="Cancel" variant="tinted" onPress={() => setEditingName(false)} style={{ flex: 1 }} />
              <Button title="Save" onPress={saveName} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>
    </ArtScreen>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const S = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  badge:  { width: '33.33%', alignItems: 'center', paddingHorizontal: 4, paddingVertical: 14 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(10,19,48,0.45)', alignItems: 'center', justifyContent: 'center', padding: 28 },
  modalBox:     { width: '100%', borderRadius: 20, padding: 22 },
});
