# Interact: product

## What it is

A mobile app for building social confidence by practicing real conversations out loud. An AI plays a realistic person, listens to what you say, answers back, and grades you honestly at the end.

## Who it's for

Anyone building confidence in conversation. Use is short and frequent: a few minutes on a phone, often on the go, often right before a real event (an interview, a party, a hard talk with a coworker).

## The main job

**Practice a conversation in the Trainer.** That's why people open the app, so the Trainer is the first tab and the screen the app opens to. Lessons, challenges, and progress support it.

## Surfaces

| Tab | Job | Mode |
|---|---|---|
| Trainer | Pick a person, talk out loud, get graded feedback | Operate |
| Learn | Short lessons: read, quiz, practice, real-world challenge | Operate / Read |
| Challenges | Real-world tasks for XP, one featured each day | Operate |
| Profile | Level, streak, activity, skill trends, badges, settings | Operate |

## Trainer scenarios

Each scenario is one character the AI plays (prompts live in `screens/TrainerScreen.js`):

| Scenario | Character | Typical opener shown in the list |
|---|---|---|
| Job interview | Marcus, hiring manager | So, walk me through your background. Keep it short. |
| Networking event | Dana, product director | I've got a few minutes. What brings you here tonight? |
| Small talk | Alex, stranger in line | This line is not moving at all, is it? |
| Making friends | Sam, guest at a party | Hey, I don't think we've met. How do you know everyone? |
| Difficult conversation | Chris, coworker | Got a minute? We need to talk about the deadline. |

The openers in the list are examples of how each character might start. The AI writes its own first line in the actual session.

Each character has a portrait (`assets/art/speaker-*.png`), so the app shows a person to talk to, not a scenario icon. The Trainer home features one character at a time; the others sit below as a cast to pick from.

Sessions are graded on confidence, clarity, energy, specificity, active listening, and an overall letter grade.

## Progress system

- **XP** comes from completed challenges. Levels are defined in `lib/levels.js`: Wallflower, Ice Breaker, Explorer, Connector, Champion, Social Master.
- **Streak** counts consecutive days with at least one training session (`lib/streaks.js`).
- **Badges** are defined in `constants/badges.js`.

## Voice

Plain, direct, encouraging without hype. Short sentences, active voice. Controls name their action ("Start lesson", "Mark complete"). Errors say what went wrong and how to fix it. Follow the writing rules in `CLAUDE.md`: no em dashes, no hyphens used as pauses.

## Constraints

- React Native + Expo SDK 54, managed workflow. iOS and Android, phone first.
- Supabase for auth and data. All calls go through `lib/api.js`.
- Must work in light and dark mode.
