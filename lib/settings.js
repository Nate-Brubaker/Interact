import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = '@interact_settings';

export const INPUT_MODES = { AUTO_VAD: 1, AUTO_COUNTDOWN: 2, PUSH_TO_SPEAK: 3 };
export const LANGUAGES = { ENGLISH: 'english', SPANISH: 'spanish', FRENCH: 'french' };
export const INTENSITIES = {
  RELAXED:     'relaxed',      // Easy + Encouraging
  STANDARD:    'standard',     // Medium + Blunt (default)
  CHALLENGING: 'challenging',  // Hard + Blunt
  REALISTIC:   'realistic',    // Hard + Neutral (no coaching hints)
};
export const SESSION_LENGTHS = { SHORT: 5, MEDIUM: 10, UNLIMITED: 0 };
export const FOCUS_AREAS = [
  { id: 'confidence',     label: 'Confidence' },
  { id: 'clarity',        label: 'Clarity' },
  { id: 'energy',         label: 'Energy' },
  { id: 'specificity',    label: 'Specificity' },
  { id: 'activeListening',label: 'Active Listening' },
];

const DEFAULTS = {
  inputMode:        INPUT_MODES.AUTO_VAD,
  intensity:        INTENSITIES.STANDARD,
  sessionLength:    SESSION_LENGTHS.UNLIMITED,
  language:         LANGUAGES.ENGLISH,
  postTurnFeedback: false,
  showFillerCounter:true,
  hapticFeedback:   true,
  focusArea:        null,
  darkMode:         false,
  useSystemTheme:   true,
  practiceReminders:true,
};

export async function getSettings() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : { ...DEFAULTS };
  } catch {
    return { ...DEFAULTS };
  }
}

export async function saveSettings(patch) {
  const current = await getSettings();
  await AsyncStorage.setItem(KEY, JSON.stringify({ ...current, ...patch }));
}
