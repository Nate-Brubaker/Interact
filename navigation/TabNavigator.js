import { Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../lib/theme';
import LearnScreen from '../screens/LearnScreen';
import LessonDetailScreen from '../screens/LessonDetailScreen';
import LessonTrainerScreen from '../screens/LessonTrainerScreen';
import TrainerScreen from '../screens/TrainerScreen';
import ChallengesScreen from '../screens/ChallengesScreen';
import ProfileScreen from '../screens/ProfileScreen';

const Tab = createBottomTabNavigator();

// Outline when idle, filled when selected: the platform convention.
const ICONS = {
  Trainer:    ['mic-outline',    'mic'],
  Learn:      ['book-outline',   'book'],
  Challenges: ['flag-outline',   'flag'],
  Profile:    ['person-outline', 'person'],
};

// Tab roots open on artwork (components/ui/Art.js) and draw their own title
// there, so their headers are hidden. Anything pushed on top gets the native
// header: large titles on iOS, standard app bars on Android.
function stackScreenOptions(C) {
  return {
    headerLargeTitle:            Platform.OS === 'ios',
    headerLargeTitleShadowVisible: false,
    headerShadowVisible:         false,
    headerStyle:                 { backgroundColor: C.bg },
    headerLargeStyle:            { backgroundColor: C.bg },
    headerTintColor:             C.accent,
    headerTitleStyle:            { color: C.text },
    headerLargeTitleStyle:       { color: C.text },
    contentStyle:                { backgroundColor: C.bg },
  };
}

const TrainerStack    = createNativeStackNavigator();
const LearnStack      = createNativeStackNavigator();
const ChallengesStack = createNativeStackNavigator();
const ProfileStack    = createNativeStackNavigator();

function TrainerNavigator() {
  const { colors: C } = useTheme();
  return (
    <TrainerStack.Navigator screenOptions={stackScreenOptions(C)}>
      <TrainerStack.Screen name="TrainerHome" component={TrainerScreen} options={{ title: 'Trainer', headerShown: false }} />
    </TrainerStack.Navigator>
  );
}

function LearnNavigator() {
  const { colors: C } = useTheme();
  return (
    <LearnStack.Navigator screenOptions={stackScreenOptions(C)}>
      <LearnStack.Screen name="LearnHome" component={LearnScreen} options={{ title: 'Learn', headerShown: false }} />
      <LearnStack.Screen name="LessonDetail" component={LessonDetailScreen} options={{ headerShown: false }} />
      <LearnStack.Screen name="LessonTrainer" component={LessonTrainerScreen} options={{ headerShown: false }} />
    </LearnStack.Navigator>
  );
}

function ChallengesNavigator() {
  const { colors: C } = useTheme();
  return (
    <ChallengesStack.Navigator screenOptions={stackScreenOptions(C)}>
      <ChallengesStack.Screen name="ChallengesHome" component={ChallengesScreen} options={{ title: 'Challenges', headerShown: false }} />
    </ChallengesStack.Navigator>
  );
}

function ProfileNavigator() {
  const { colors: C } = useTheme();
  return (
    <ProfileStack.Navigator screenOptions={stackScreenOptions(C)}>
      <ProfileStack.Screen name="ProfileHome" component={ProfileScreen} options={{ title: 'Profile', headerShown: false }} />
    </ProfileStack.Navigator>
  );
}

// Lessons are a focused flow: the tab bar steps aside while one is open.
const FULLSCREEN = new Set(['LessonDetail', 'LessonTrainer']);

export default function TabNavigator() {
  const { colors: C } = useTheme();
  return (
    <Tab.Navigator
      initialRouteName="Trainer"
      screenOptions={({ route }) => {
        const nested = getFocusedRouteNameFromRoute(route);
        return {
          headerShown: false,
          tabBarActiveTintColor:   C.accent,
          tabBarInactiveTintColor: C.textMuted,
          tabBarStyle: FULLSCREEN.has(nested)
            ? { display: 'none' }
            : { backgroundColor: C.bg, borderTopColor: C.divider },
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={ICONS[route.name][focused ? 1 : 0]} size={size} color={color} />
          ),
        };
      }}
    >
      <Tab.Screen name="Trainer"    component={TrainerNavigator} />
      <Tab.Screen name="Learn"      component={LearnNavigator} />
      <Tab.Screen name="Challenges" component={ChallengesNavigator} />
      <Tab.Screen name="Profile"    component={ProfileNavigator} />
    </Tab.Navigator>
  );
}
