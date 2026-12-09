# Interact

A social skills training app built with React Native and Expo. Learn through short lessons, practice conversations with an AI trainer, and build confidence with real-world challenges.

<img width="646" height="1150" alt="InteractScreenshot" src="https://github.com/user-attachments/assets/a8ccd41d-64aa-4d85-9400-706f3e62757f" />
## Features

- **Learn:** Bite-sized lessons. Each one moves through content cards, a quiz, AI practice, and a real-world challenge.
- **Trainer:** Practice conversations with an AI character. Scenarios include job interviews, networking, small talk, making new friends, and difficult conversations. Every session is graded on confidence, clarity, energy, specificity, and active listening.
- **Challenges:** Real-world tasks that earn XP, sorted by difficulty.
- **Profile:** Track your level, streaks, activity calendar, skill radar, and badges.

## Tech stack

- React Native + Expo SDK 54
- React Navigation (bottom tabs with nested native stacks)
- Supabase for auth and data storage
- AsyncStorage for local settings and profile data
- Anthropic and OpenAI APIs for the AI trainer

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) (LTS)
- The **Expo Go** app on your phone ([iOS](https://apps.apple.com/app/expo-go/id982107779) or [Android](https://play.google.com/store/apps/details?id=host.exp.exponent))

### Install

```bash
git clone https://github.com/Nate-Brubaker/Interact.git
cd Interact
npm install
```

### Environment variables

Create a `.env` file in the project root:

```
EXPO_PUBLIC_ANTHROPIC_API_KEY=your_anthropic_key
EXPO_PUBLIC_OPENAI_API_KEY=your_openai_key
```

### Run

```bash
npx expo start
```

Then pick a target:

| Target | How |
| --- | --- |
| Your phone | Scan the QR code with Expo Go (same Wi-Fi network). Use `npx expo start --tunnel` if it won't connect. |
| Android emulator | Press `a` (requires Android Studio) |
| Web browser | Press `w` |
| iOS simulator | Press `i` (macOS only) |

If something breaks after pulling changes, clear the cache with `npx expo start -c`.

## Project structure

```
App.js            App entry and auth flow
navigation/       Tab and stack navigators
screens/          One file per screen
components/       Shared UI (StreakCard, ActivityCalendar, SkillRadar)
constants/        Lesson, challenge, and badge definitions
lib/              Supabase client, API calls, global data context, theme, helpers
assets/           Icons and splash images
```
