## A stagger shifts voice hit notches even though the booker ignores subject delays
- where: apps/playground/src/blits/clip.ts:140 (clipOf)
- scenario: Give a forward 1000 ms voice a constant 200 ms stagger and a hit at 100 ms. The clip uses its delayed body as the tick origin and draws the hit at cue + 300 ms. The booker resolves the hit on the voice clock at cue + 100 ms, even though the subjects have yet to enter.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/Marks.tsx
- size: function
- cause: hit positions default to the subject pass window
- confidence: sure

## A negative-rate motion with a negative seek is drawn indefinitely although it remains before its start
- where: apps/playground/src/blits/clip.ts:39 (playOf)
- scenario: Ask clipsOf for the authored score without a placement build, with a tween at seek -100 ms and rate -1. Its clip draws an infinite body, while its local time keeps decreasing from -100 ms and never reaches the motion's start. Adding a stagger expression that returns zero for every subject makes the same clip empty.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: durationless playback checks for a negative seek only when stationary
- confidence: sure

## A zero-period backward function loses its clip when stagger is enabled
- where: apps/playground/src/blits/clip.ts:189 (staggeredWindow)
- scenario: Set a function patch's period to 0 and its rate to -1, then add the valid stagger expression `() => 0`. Blits treats the non-motion voice as beginless and keeps evaluating its function. The score takes the finite-window path, computes an exit at the cue and no visible entry, and marks its clip empty. The same voice without the zero stagger draws indefinitely.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the beginless window is conditional on a positive period
- confidence: sure

## A span's settings can be assigned to an owner and silently discarded
- where: apps/playground/src/blits/composition.ts:148 (Group)
- scenario: Pass compile a typechecked group with kind 'owner' and span { duration: 1000 }. The direct compile path cues an unbudgeted owner and silently drops the span settings. Serializing that same composition and passing it through load rejects it. The group kind can encode which branch accepts span settings.
- evidence: read
- severity: low
- fix: apps/playground/src/app/GroupPanel.tsx, apps/playground/src/blits/groupEdits.ts
- size: design
- cause: span settings are optional on a shared group interface
- confidence: sure

## A group track drops a recorded positive weight when its only child is at zero weight
- where: apps/playground/src/blits/course.ts:117 (weighing)
- scenario: Turn lanes off, give an owner a constant weight of 0.75, and give its active child a fade-in. At the child's initial sample the engine records the owner weight before applying the child's fade, so the owner's handle reads 0.75 and the child's reads 0. The score samples a group weight of 0 and shows a late start once the child fades in.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: positive child contribution is used as a proxy for a fresh owner record
- confidence: sure

## Color tracks parse valid CSS backdrops as the wrong underlay
- where: apps/playground/src/blits/course.ts:154 (tracing)
- scenario: Give the stage and track the same CSS accent `rgb(0, 128, 255)` in a composition with multiply color folding. The stage resolves that accent through packedColor. The track slices off the first character and parses the remaining string as hex, yielding NaN and compositing against a different base. A short hex accent such as `#08f` similarly becomes 0x00008f instead of 0x0088ff.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: track color conversion assumes six-digit hex
- confidence: sure

## Child hit notches disappear when a stationary owner starts partway through the child
- where: apps/playground/src/blits/clip.ts:137 (clipOf)
- scenario: Cue an owner at rate 0 and seek 500 ms, with a child at start 0, rate 1, period 1000 ms and a hit at 100 ms. The child clock reads 500 ms when the owner opens. The booker scans through that reading and resolves the hit to the owner's opening. The score compares 100 ms to the child's authored seek of 0 and omits the notch.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: zero effective rate is treated as a zero local rate
- confidence: sure

## Building a flow preview broadcasts a spurious mix lifecycle to the debug panel
- where: apps/playground/src/blits/stamps.ts:63 (previewScopeOf)
- scenario: Open the flow for a composition that uses around, such as the pointer-glow preset, while a debug registry subscriber is active. Creating and immediately closing each preview mix sends synchronous add and gone notifications for a mix whose positions have yet to be plotted. Rebuilding the preview repeats both notifications even though no playable mix was added or removed.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the temporary preview mix is created with debug listing enabled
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

<!-- done: 8 findings, files read: 8 -->
