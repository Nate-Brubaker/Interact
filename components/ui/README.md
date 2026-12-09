# Component library

Import everything from one place:

```js
import { ArtScreen, Portrait, ThemedText, Line, SectionHeader, Row, Button } from '../components/ui';
```

Tokens (colors, `TYPE`, `SPACE`, `RADIUS`) live in `lib/theme.js`. These components are where they get applied, so screens rarely need raw sizes or colors. Design rules are in [DESIGN.md](../../DESIGN.md).

Every component takes a `style` prop for **layout only** (margins, flex, alignment). If you find yourself overriding colors or font sizes, the component is missing a variant: add it here instead.

## Art (`Art.js`)

Artwork sources come from `constants/art.js`: `ART.trainer | learn | challenges | profile` and `PORTRAITS[scenarioId]`.

### `ArtScreen`
A tab root: an art hero on top with the sheet scrolling over it. `hero` is what sits on the art; children go on the sheet. Scroll props pass through.

```jsx
<ArtScreen
  art={ART.learn}
  heroHeight={310}
  hero={<ThemedText variant="hero">Opening lines</ThemedText>}
>
  <SectionHeader first>Unit 1</SectionHeader>
  ...
</ArtScreen>
```

| Prop | Use |
|---|---|
| `heroHeight` | Band height below the status bar (default 300) |
| `offsetY`, `scale` | Pick the crop: slide the square art up or down, scale it past the edges (default 1.2) |
| `dim` | Lay the night scrim over the art when text sits on bright ribbons |
| `overlap`, `sheetStyle` | How far the sheet rises over the art (default 40), sheet layout overrides |

### `ArtHero` and `Sheet`
The two halves of `ArtScreen`, for screens that need their own scroll (the conversation). `ArtHero` draws the art, sets a light status bar, and pads its content clear of the notch. `Sheet` is the one rounded surface; never nest or stack them.

```jsx
<ArtHero art={ART.trainer} height={104} offsetY={-170} dim>...</ArtHero>
<Sheet overlap={32}>...</Sheet>
```

### `ArtBackdrop`
Art behind any view with `overflow: 'hidden'`: the analyzing screen, the lesson takeaway, the drill's mic panel.

```jsx
<View style={{ overflow: 'hidden', borderRadius: RADIUS.sheet }}>
  <ArtBackdrop source={ART.learn} offsetY={-120} dim />
  ...
</View>
```

### `Portrait`
A conversation partner's artwork in a circle. `ring` cuts it out of what it overlaps (the featured partner straddling the sheet's edge).

```jsx
<Portrait scenarioId="job_interview" size={104} ring={4} />
<Portrait scenarioId={s.scenario} size={40} />
```

### `IconButton`
A round icon control. `tone="glass"` on art (default), `tone="plain"` on the sheet. Always pass `accessibilityLabel`.

```jsx
<IconButton icon="options-outline" onPress={openSettings} accessibilityLabel="Conversation settings" />
```

### `Steps`
Segmented progress, one segment per step. `onArt` sets it in white.

```jsx
<Steps total={5} done={2} onArt width={200} />
```

## Layout

### `Screen`
The scrolling page under a native stack header, for screens pushed on top of a tab. Handles background color, iOS large-title collapse, and bottom padding.

```jsx
<Screen>...</Screen>
<Screen scroll={false}>...</Screen>   // fixed layout, no scrolling
```

### `Block`
A content block aligned to the screen gutter (24). `spaced` adds section spacing above.

```jsx
<Block spaced><LevelProgress levelInfo={levelInfo} totalXP={totalXP} /></Block>
```

## Text

### `ThemedText`
All UI text. `variant` picks a step from the type ramp; `tone` overrides its default color with any palette key.

```jsx
<ThemedText variant="hero">Today: Ask a follow-up question</ThemedText>
<ThemedText variant="footnote">3 min</ThemedText>
<ThemedText variant="subhead" tone="success">Done</ThemedText>
<ThemedText variant="callout" tone="onArtSec">On the art</ThemedText>
```

Display face (Bricolage Grotesque): `grade`, `hero`, `display`, `title`, `quote`, `heading`, `numeral`. System face: `headline`, `body`, `callout`, `subhead`, `footnote`, `caption`. `grade` and `hero` default to white, for art. Never add `fontWeight` to a display variant: the font file is the bold cut.

### `Line`
**The signature.** A spoken line with a cobalt quote mark hanging in the margin. Use it only for words a person says.

```jsx
<Line size="title">So, walk me through your background.</Line>
```

Sizes: `display`, `title` (both in the display face), `body`. `onArt` sets the line and its mark in white. To align other text with the line's text column, indent by `Line.HANG[size]`:

```jsx
<ThemedText style={{ marginLeft: Line.HANG.title }}>Job interview with Marcus</ThemedText>
```

## Lists

### `SectionHeader`
Groups rows by heading and spacing. `detail` shows on the right. Pass `first` for the first header on a screen.

```jsx
<SectionHeader detail="2 of 5 done">Easy</SectionHeader>
```

### `Row`
Edge-to-edge row with an inset hairline separator. Becomes pressable when given `onPress` (highlight on iOS, ripple on Android). Pass `last` on the final row of a group to drop its separator. `inset` sets where the hairline starts. Accessibility props pass through.

```jsx
<Row onPress={open} last={i === items.length - 1} accessibilityLabel="Lesson 1, Opening lines">
  ...
</Row>
```

### `ValueRow`
Label left, value right. For totals and read-only facts.

```jsx
<ValueRow label="Conversations" value={12} />
```

### `SwitchRow`
A setting with a title, optional description, and the native `Switch`.

```jsx
<SwitchRow title="Haptic feedback" description="Vibrate when recording starts and stops." value={on} onValueChange={setOn} />
```

## Controls

### `Button`
| Prop | Values |
|---|---|
| `variant` | `filled` (default, primary action), `tinted` (secondary), `plain` (text only), `destructive`, `onArt` (white pill on artwork), `glass` (quiet, on artwork) |
| `size` | `sm` 36, `md` 44, `lg` 54 (default). All are pills |
| `icon` | An Ionicons name shown before the title |
| `loading` | shows a spinner and blocks presses |
| `disabled` | dims and blocks presses |

```jsx
<Button title="Start lesson" onPress={start} />
<Button title="Cancel" variant="tinted" onPress={close} />
<Button title="Mark complete" size="sm" loading={busy} onPress={complete} />
<Button title="Talk to Marcus" icon="mic" onPress={begin} />
<Button title="I did it" variant="onArt" onPress={complete} />
```

### `TextField`
Filled field with no outline. `error` shows an inline message below instead of an alert. All `TextInput` props pass through.

```jsx
<TextField placeholder="Email" value={email} onChangeText={setEmail} error={emailError} />
```

For filters, use the native `SegmentedControl` from `@react-native-segmented-control/segmented-control` directly. For toggles, `Switch` (or `SwitchRow`). Native controls are not wrapped.

## Progress

### `Meter`
A rounded progress bar on the `accentBg` track. `value` is 0 to 1; `color`, `height` (default 5) and `track` adjust it.

```jsx
<Meter value={done / total} label="Lessons completed" />
```

### `LevelProgress`
Level name, XP total, a meter, and the XP left to the next level. Used on Challenges and Profile. `onArt` sets it in white for the Profile hero.

```jsx
<LevelProgress levelInfo={levelInfo} totalXP={totalXP} />
<LevelProgress levelInfo={levelInfo} totalXP={totalXP} onArt />
```

## States

### `LoadingState`
Centered spinner for a screen's first load only.

### `EmptyState`
Says what belongs here and offers the action that fills it.

```jsx
<EmptyState title="No sessions yet" message="Your conversations show up here." actionTitle="Start one" onAction={go} />
```

### `Avatar`
Photo, or initials (display face) on the accent tint when there's no photo. Pressable with `onPress`.

```jsx
<Avatar uri={avatarUri} name={displayName} size={72} onPress={pickAvatar} accessibilityLabel="Change profile photo" />
```

## Also shared (outside this folder)

- `components/AuthShell.js`: frame for Login and Sign up (art hero with the greeting as a `Line`, form on a `Sheet`)
- `components/StreakCard.js`, `components/ActivityCalendar.js`, `components/SkillRadar.js`: Profile visuals
- `components/AppText.js`: base `Text` and `TextInput` (tighter tracking at display sizes, capped font scaling)

## Adding a component

Add one here only when two or more screens need it and it has a clear name ("EmptyState", not "the thing on Profile"). Until then, keep it inside the screen file. Export it from `index.js` and document it in this file.
