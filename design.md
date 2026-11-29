<!-- Hallmark review: philosophy 5, hierarchy 4, execution 4, specificity 4, restraint 5, consistency 5. -->
# Woordenboom mobile design

A minimal, typography-led system for the existing Expo app. The current direction is black and white, with color reserved for knowledge-map progress and the completion check. Keep large Dutch words, generous space and simple pill controls from the reference. Study cards are black on both sides; all other screens are white.

## Shared foundation

Native tokens live in `apps/mobile/src/lib/theme.ts`. This React Native project uses `StyleSheet` tokens rather than CSS or a new font dependency. System typography keeps native text scaling and familiar letterforms. Use the same system on every route.

| Role | Value | Usage |
| --- | --- | --- |
| Canvas | `#FFFFFF` | Dashboard, categories, map, sign-in, profile, licenses |
| Ink | `#111111` | Headings, body emphasis, primary actions |
| Body | `#383838` | Paragraphs and examples |
| Muted | `#686868` | Secondary labels on white |
| Rule | `#E5E5E5` | List separators, fields and map cells |
| Study | `#111111` | Both sides of the word card, with white text |
| Complete | `#FFFFFF` | A successfully finished stack or range |
| Known | `#C9E89B` | Map progress only |
| Learning | `#FFE047` | Map progress only |
| Success | `#1B7A4B` | Completion check only |
| Secondary on black | `#BDBDBD` | Card metadata and original Dutch |

Use neutral grays for hierarchy. The green completion check is the only color outside the knowledge map. Both sides of a study card share the same black background and white controls.

## Typography and spacing

- Display: 48/54, weight 600. Study words: up to 46/52, sized down to 28 for long words on narrow screens. Dashboard count: 88/96.
- Screen title: 36/41, weight 600. Section title: 22/28, weight 600.
- Body: 16/24, regular. Caption: 14/20, regular. Button: 16, weight 500.
- Preserve native font scaling. Do not truncate words, examples or primary instructions.
- Use 4, 8, 12, 16, 24, 32 and 40-point spacing tokens. Screen gutters are 24 points, with a 600-point content maximum on tablets.
- Structure sections with space and occasional hairline rules. Avoid wrapping ordinary content in bordered cards.

## Controls

Primary actions use dark filled pills. Secondary actions use a one-point outline. Tertiary navigation uses text. Standard buttons are at least 56 points tall; icon and interactive map targets are at least 44 points; age choices are at least 48 points. Height can grow with larger text.

Category rows show a checkbox only when selecting. Navigation rows show an arrow. Map cells include rank ranges and status in their accessibility labels. On black cards, primary buttons invert to white with black labels. Secondary controls use white outlines. Card metadata uses a readable neutral gray.

Do not add simulated audio buttons, noninteractive tabs, confetti, or spatial movement between words. A successful rating advances immediately. Haptics are optional, and failure to play them must not block progress.

## Screen rules

| Route | Structure |
| --- | --- |
| `/login` | Open white page, welcome heading, labeled email/code input, one primary action and recovery links |
| `/onboarding` | Same form system, name, age choices, Continue |
| `/home` | Greeting, daily count, compact metrics and week, then a knowledge-map preview from 100 to 3000 with View more opening the full map. A fixed bottom bar holds Start practice for General Vocabulary and an icon-only category selector. No other category entry points. |
| `/topics` | Heading, available-level information, selectable rows, word preview, persistent Start practice action |
| `/knowledge-map` | Short explanation, unboxed totals, responsive map grid and legend |
| `/review` | Black card, Dutch first, English on reveal, labeled Not yet / Know decisions |
| `/knowledge-range` | Same card and decisions, with available example translation |
| Completion | White canvas, green drawn check beside the completion title and saved-progress message, large practiced count, recalled / to revisit totals, genuine goal or mastery moment, primary return action and secondary Keep practicing action |
| `/disclaimer` | Same header and spacing, readable original attribution and license text |
| Loading / error / empty | Shared open layout, plain explanation, retry or exit where applicable |

## Word position and transitions

Keep words left-aligned at a stable vertical anchor slightly above the midpoint. Never vertically center the whole word/example group: revealing examples changes its height and moves the word. Reserve a metadata region based on usable screen height, independent of the footer and examples. Large accessibility text can expand it rather than clip.

Use the same display size for Dutch and English within each pair and a consistent 54-point line height. Examples flow below the word. The card scrolls when content is long. The secondary-action row reserves space even before reveal, and controls stay in their bottom area.

Fade the new word and supporting content in over 160 ms using opacity only. The word, its content region and card layout do not morph, slide or scale. Stop animation on unmount; skip it with Reduce Motion, including preference changes while the screen is open. Changing side or card resets the reading scroll position.

This anchor is a product-specific recommendation for repeated recall. The reduced-motion behavior follows [W3C guidance on interaction-triggered animation](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html). It is implemented with [React Native Animated](https://reactnative.dev/docs/animated).

## State and navigation

A zero-word response is empty, never complete. Saving locks the answer controls immediately. Failed saves keep the current word and allow retry. Outstanding requests cannot advance a reloaded or unmounted stack. Returning from completion dismisses to the existing dashboard/map; both refresh on focus. Authentication restoration must not discard the requested route.

The practice counter and line mean answers saved, so they begin at `0 / total` and advance only after the API confirms an answer. Never show an optimistic fill for a pending save. Press feedback acknowledges the tap immediately. Routine saves need no loading copy; after 700 ms, a separate two-point indeterminate line appears at the top. A failed save removes that line, preserves the word and count, and shows a readable retry message beside the answer controls.

Safe-area insets come from `react-native-safe-area-context`. Scrollable content owns its padding; bottom controls sit inside the safe area. No fixed-height completion screens or absolutely positioned answer docks.

## Verification boundaries

Expo web at mobile widths verifies shared layouts and interactions. An iOS bundle export verifies compilation, not native device behavior. VoiceOver, TalkBack, the software keyboard, Dynamic Type and real device safe areas still require device testing.

Knowledge-map pills use a 32-point minimum visual height. Dashboard rows have 4-point gaps; interactive map rows retain separate 44-point minimum touch targets around each pill. Labels and rows may grow with larger text.

## Icons and feedback

Use Iconoir regular icons at 20 points in text controls and category rows, 24
points for navigation, with a 1.5-point stroke. All icons inherit monochrome
foreground colors. Keep icons decorative to screen readers; label the containing
control. The learning icon identifies Start practice, ListSelect identifies
Choose categories, Map identifies the map heading, and Clock identifies timing.
Only knowledge-map progress and the completion check use color.

The semantic registry lives in `LineIcon.tsx`. Explicit imports in
`src/lib/iconoir.js` select only the used icons from pinned version 7.12.1; avoid
the package barrel, which adds the entire catalog to Metro builds.

Motion tokens live in `useMotion.ts`: primary, outlined and circular buttons
compress immediately to 94%, 96% and 93% respectively, then rebound with a
short spring clamped to 102%. Text controls use opacity over 110 ms. Category
checks fade and spring over 180 ms. The word reveal stays at 160 ms and the
review sheet entry at 180 ms. Saved progress moves over 280 ms; successful
recall briefly pulses the counter and uses a light haptic, while "Not yet" stays
neutral. Initial progress renders at its actual value. The completion check
draws over about 380 ms and bounces with descending amplitude for about three seconds while the result fades and rises 10 points. Actions
remain available throughout. No points, streaks, confetti or audio are added.
Mastery and daily-goal moments appear only when a before-and-after summary
proves that the stack crossed the threshold on the same local day.
There is no staggered map entrance. Sheet dismissal and actions remain immediate.
One shared native preference subscription disables motion when Reduce Motion
is enabled, including changes while the app is open. Reanimated powers the
button, selection, progress and completion feedback; the anchored word still
uses an opacity-only React Native Animated reveal.

General Vocabulary is the all-words collection. In the selector it appears
separately above specific categories. Choosing it clears a custom mix; choosing
a specific category clears General. Allow up to three specific categories.
Preview counts use unique word IDs from the API rather than adding category
totals. Missing previews never prevent starting an otherwise valid practice.
