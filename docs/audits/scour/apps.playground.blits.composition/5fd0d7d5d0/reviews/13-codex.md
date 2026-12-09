## Color-blend tracks parse CSS accents as if they were six-digit hex
- where: apps/playground/src/blits/course.ts:154 (tracing)
- scenario: Open tracks for a multiply-color voice with the stage accent set to a CSS color such as rgb(100 150 200) or #abc. The stage resolves the accent to packed sRGB, while the track parses a substring as hex and blends against a different underlay.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: hex-only parsing of a CSS color
- confidence: sure

## A positive stagger shifts voice-level hit ticks later than the booked events
- where: apps/playground/src/blits/clip.ts:139 (clipOf)
- scenario: Give a forward one-shot at score time 0 a constant 100 ms stagger and a hit at voice time 200 ms. The score's default hit phase starts at the staggered body at 100 ms, so the tick appears at 300 ms. The booker uses the voice clock and books the hit at 200 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: hit phase derived from the subject playback window
- confidence: sure

## The score erases a backward endless child when its forward owner starts ahead
- where: apps/playground/src/blits/clip.ts:226 (entryOf)
- scenario: A forward owner starts with seek 500 ms and holds a child at owner time 100 ms with rate -1, a 400 ms period and loop true. On owner entry the child is already 400 ms into its backward run and keeps looping. The score recomputes the window because the owner's entry is after the child's cue, applies a lower limit of zero to the child's clock, and marks it empty.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: beginless playback recognized only under a reverse owner
- confidence: sure

## A zero stagger makes a backward durationless voice disappear from the score
- where: apps/playground/src/blits/clip.ts:189 (staggeredWindow)
- scenario: Give a period-zero function patch rate -1 and stagger `() => 0`. The engine treats the durationless backward voice as beginless and keeps sampling it below zero. The score passes the window through a zero boundary, finds no interval, and marks it empty. Removing the no-op stagger makes the score draw it indefinitely.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: backward endless special case excludes durationless patches
- confidence: sure

## A held looping voice omits hit ticks from passes already reached by its seek
- where: apps/playground/src/blits/clip.ts:138 (clipOf)
- scenario: Cue a 400 ms voice with two passes, rate 0, seek 550 ms and one hit at 100 ms. The booker takes the 100 ms and 500 ms occurrences at the cue. The clip produces one tick entry because it filters the hit definitions once without walking the reached passes.
- evidence: read
- severity: low
- fix:
- size: function
- cause: stationary hit filtering ignores pass index
- confidence: sure

## The score drops late hit ticks when a forward voice starts at a positive seek
- where: apps/playground/src/blits/clip.ts:141 (clipOf)
- scenario: Start a 400 ms voice at score time 0 with seek 200 ms and a hit at 100 ms. The playground booker accepts the hit 100 ms late on its opening sync. The score drops the hit because its calculated time is before the visible score, so there is no tick for the event taken on opening.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/Marks.tsx
- size: function
- cause: tick phase shifts past hits behind the visible cue
- confidence: sure

## Group accepts span settings on an owner that cannot round-trip through the loader
- where: apps/playground/src/blits/composition.ts:148 (Group)
- scenario: A caller changes a typed span with `span: { duration: 1000 }` to an owner by spreading it and replacing `kind`, as the kind editor's write path does before its normalization. The resulting object still typechecks as a Group. If passed directly to the typed composition serializer, the resulting file or share link is rejected on load because an owner may not carry `span`.
- evidence: read
- severity: low
- fix: apps/playground/src/app/GroupPanel.tsx, apps/playground/src/blits/groupEdits.ts
- size: design
- cause: span settings are shared across both group kinds in the type
- confidence: sure

## Files read

apps/playground/src/blits/clip.ts
apps/playground/src/blits/color.ts
apps/playground/src/blits/composition.ts
apps/playground/src/blits/course.ts
apps/playground/src/blits/pointer.ts
apps/playground/src/blits/stagger.ts
apps/playground/src/blits/stamps.ts
apps/playground/src/blits/weight.ts

<!-- done: 7 findings, files read: 8 -->
