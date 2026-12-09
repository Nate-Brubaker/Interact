# Interact: design system

**Direction: "Voiced Current."** Every screen opens on artwork: glossy cobalt ribbons of light on a night-blue ground, a voice given a body. Content lives on one white sheet that rises over the art with a single rounded edge. Each conversation partner has a portrait in the same style. Headlines, names and spoken lines are set in Bricolage Grotesque; everything you read or tap is in the platform face.

Chosen 2026-12-09. It replaces "The rehearsal script" (plain white, hairlines, system font), which read as unstyled. The approved mockup is on the design canvas at https://claude.ai/artifact/MXdmUxuUskg3wCATru8AwL. Product context lives in `PRODUCT.md`; the art's philosophy lives in `assets/art/ART.md`.

## Principles

1. **Art opens every screen.** Each tab root, sign-in, results and the lesson's big moments sit on a piece from `assets/art`. The art is never decoration on top of content; content sits on the art or on the sheet.
2. **One sheet, not boxes.** Below the art, content sits on a single sheet (`Sheet`) with a 28pt top radius. Inside it, lists are edge-to-edge rows with hairlines, grouped by `SectionHeader` and spacing. Never stack rounded cards. The only framed panel is a lesson's takeaway.
3. **Faces, not icons.** Conversation partners appear as their portraits (`Portrait`). Icons are kept for controls (mic, close, settings, tab bar), never as row decoration.
4. **One tint.** Cobalt marks actions, selection, scores and the quote mark. Amber marks a low score. Green and red appear only where they carry meaning.
5. **One signature.** The hanging quote (`Line`) is for words a person says: openers, greetings, replies, "try this instead". Never for headings or labels.
6. **Type does the hierarchy.** No all-caps labels, no small label above a heading, no gradient text.
7. **Motion answers actions.** Buttons dim when pressed, rows expand in place, the mic pulses while recording. No entrance animations.

## Art (`assets/art`, `constants/art.js`)

Rendered by `python scripts/generate-art.py` (numpy, scipy, pillow). Same seeds, same pixels.

| Piece | Where |
|---|---|
| `hero-trainer.jpg` (two voices crossing) | Trainer home, conversation header, analyzing, results, sign-in |
| `hero-learn.jpg` (a rising current) | Learn, lesson takeaway, practice drill |
| `hero-challenges.jpg` (a steep climb) | Challenges, lesson challenge step, a passed drill |
| `hero-profile.jpg` (a loop) | Profile |
| `speaker-*.png` | Marcus, Dana, Alex, Sam, Chris. Keyed by scenario id in `PORTRAITS` |

Each portrait is cobalt with one foreign note in its shadows: Dana violet, Alex sky, Sam coral, Chris amber. Marcus stays pure navy and steel.

Place art with `ArtHero`/`ArtScreen` (a hero band), or `ArtBackdrop` inside any view with `overflow: 'hidden'`. `offsetY` picks the crop. `dim` adds the night scrim where text must sit on the ribbons.

## Color tokens (`lib/theme.js`)

Read colors with `const { colors: C } = useTheme()`. Never hardcode hex in screens.

| Token | Light | Dark | Use |
|---|---|---|---|
| `bg` | `#FFFFFF` | `#080C1A` | The sheet and every plain screen |
| `bgAlt` | `#F2F4F8` | `#151B31` | Text field fill, pressed row |
| `accentTint` | `#F0F4FF` | `#111A3A` | The "you are here" row band (next lesson) |
| `card` | `#FFFFFF` | `#10152A` | Bottom sheets and dialogs only |
| `text` | `#0A1330` | `#EEF1FA` | Primary text |
| `textSec` | `#4E5873` | `#A3ABC2` | Supporting text |
| `textMuted` | `#8890A6` | `#6B7390` | Captions, inactive icons, future lesson numbers |
| `divider` | `#E3E6EE` | `#1C2338` | Hairlines |
| `accent` | `#1450F5` | `#5B8CFF` | Actions, selection, scores, quote mark |
| `accentBg` | `#E8EEFF` | `#17254D` | Tinted buttons, score bar track |
| `success` / `warning` / `danger` | `#16A34A` / `#B45309` / `#DC2626` | `#22C55E` / `#F59E0B` / `#F87171` | Good grade / low score / failing, destructive |
| `night` | `#020822` | same | Art ground, overscroll above the art |
| `onArt` / `onArtSec` | white / ice 86% | same | Text on art |
| `glass` | white 16% | same | Quiet buttons on art |
| `scrim` | night 42% | same | Dims art under text |

## Type ramp (`TYPE` in `lib/theme.js`)

Apply through `<ThemedText variant="...">`. The display face is bundled at `assets/fonts` (OFL) and loaded in `App.js`. **Never set `fontWeight` on a display variant**: the file is the bold cut, and a weight makes the platform fall back to another font.

| Variant | Face | Size / line | Default color | Use |
|---|---|---|---|---|
| `grade` | Bricolage | 128 / 128 | onArt | The grade on the results screen |
| `hero` | Bricolage | 34 / 38 | onArt | A screen's title on its art |
| `display` | Bricolage | 30 / 34 | text | A partner's name, a lesson card's heading |
| `title` | Bricolage | 22 / 26 | text | Sheet titles, grades in rows, the wordmark |
| `quote` | Bricolage | 22 / 28 | text | (via `Line size="title"`) |
| `heading` | Bricolage | 20 / 24 | text | Section headers, score values |
| `numeral` | Bricolage | 22 / 26 | textMuted | Lesson numbers |
| `headline` | system | 17 / 22, 600 | text | Emphasized row text |
| `body` | system | 17 / 23 | text | Row titles, reading text |
| `callout` | system | 16 / 23 | textSec | Descriptions |
| `subhead` | system | 15 / 20, 500 | textSec | Supporting lines, trailing values |
| `footnote` | system | 14 / 19 | textSec | Second line in a row |
| `caption` | system | 13 / 17 | textMuted | Names under portraits, score captions |

## Spacing (`SPACE`)

4-point scale: `xs 4`, `sm 8`, `md 16`, `lg 24`, `xl 32`, `xxl 48`. Semantic steps: `gutter` **24** (screen edge and sheet padding), `row` 14, `group` 20, `section` 36. Row gap < group gap < section gap.

## Radius (`RADIUS`)

`sheet 28` for the sheet and bottom sheets, `control 12` for fields. Buttons are pills (height / 2). Portraits and avatars are circles.

## Components

All shared UI lives in `components/ui/`. See [components/ui/README.md](components/ui/README.md).

## Navigation

- Native bottom tabs: **Trainer** (default), Learn, Challenges, Profile.
- Tab roots hide the native header and draw their title on their art (`ArtScreen`). Anything pushed on top uses the native header.
- The tab bar hides inside a lesson. The status bar is light over art and follows the theme on plain screens (`LessonDetail`, a drill's ready state).

## Screen patterns

- **Trainer home:** "Who do you want to talk to?" on the art. The featured partner's portrait straddles the sheet's edge, then their name, role, opener as a `Line`, and "Talk to {name}". Below, the rest of the cast as portraits; tapping one makes them featured. Recent sessions follow as rows with portraits.
- **Conversation:** the partner's portrait and name on a short art band with settings and End as glass controls. The transcript is a script on the sheet: the partner's lines as `Line`, yours as plain text, per-turn scores as one caption row. The mic or "I'm done" lives in a footer.
- **Results:** grade, partner and summary on the art. The sheet holds scores (tappable rows with a rounded `Meter`, amber when under 6), delivery, best moment, what to work on, and the overall note. A bottom bar holds "Talk to {name} again".
- **Learn:** next lesson, `Steps` progress and a white "Start lesson" on the art. Units below as numbered rows; done lessons get a cobalt check, the next one sits on the `accentTint` band.
- **Challenges:** today's challenge and "I did it" on the art; level, filter and the list on the sheet.
- **Profile:** photo, name, email and level on the art; practice totals, activity, skills, badges and settings on the sheet.
- **Lesson:** plain screen for reading, with two art moments: the takeaway panel and the "Try it for real" band. A drill puts the mic on an art panel; pass and fail go full-screen on the art.
- **Bottom sheets:** `C.card`, `RADIUS.sheet`, a grabber, a title (with the partner's portrait for a past session) and a close button.

## Don'ts

- Stacks of rounded white cards with shadows
- Gradient washes or CSS-style gradient heroes (the art is rendered artwork, not a gradient)
- Icons beside every row as decoration
- A colored bar down one side of a container
- All-caps labels, and small labels above headings
- `fontWeight` on a display-face variant
- Staggered entrance animations
- The plain white "rehearsal script" look: it read as unstyled

## Not yet migrated

- `screens/HistoryScreen.js`, `screens/SettingsScreen.js` (not in navigation; still use `TouchableOpacity` and old layouts)
