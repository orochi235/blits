## Solo tracks can start stateful voices later than playback does
- where: apps/playground/src/blits/course.ts:125 (tracing)
- scenario: In a 10-second composition, start a stateful function voice with catchUp 'fresh' just after 16 ms. The player pulls its solo every frame and first meets the subject at about 17 ms. The score course first probes that subject at its next sample around 50 ms, skipping the intervening steps. A patch that increments state in step plots a different value at the same score time.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: solo reads gated by the sampling grid
- confidence: sure

## Score weights can reuse a previous frame's readings after a failed pull
- where: apps/playground/src/blits/course.ts:85 (weighing)
- scenario: Let a weight expression on the first subject return a Symbol after a time threshold, causing the mixer to throw when it multiplies the signal result. A later subject can still hold its weight from the previous frame. The course ignores the failed pull and draws that stale weight as a fresh sample.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: discarded pull failure
- confidence: sure

## Blend solos read the control signal with the wrong member's setting
- where: apps/playground/src/blits/cueBlend.ts:38 (cueBlend)
- scenario: Blend two looping patches of 100 ms and 1000 ms with by set to '(s, set) => set.pass > 0 ? 1 : 0'. At 150 ms with both members active, the full blend reads the first member's pass 1 and gives the second member full weight. The second member's solo reads its own pass 0, so its weight is zero and the solo stays at rest.
- evidence: read
- severity: medium
- fix: —
- size: design
- cause: per-member signal evaluation in solos
- confidence: sure

## Selecting a named Penner ease can make the composition fail to reopen
- where: apps/playground/src/blits/easing.ts:36 (toBlits)
- scenario: Select a named easing such as easeOutQuad in a key or patch ease picker. The adapter writes the string into the composition, and export and autosave serialize it as-is. The loader only accepts CSS names, linear, Bézier data and supported steps, so the saved composition is rejected on import or reload.
- evidence: read
- severity: high
- fix: apps/playground/src/blits/load.ts
- size: function
- cause: picker and loader disagree on easing names
- confidence: sure

## Moving a key drops an easing the timeline cannot represent
- where: apps/playground/src/blits/keys.ts:63 (stopsOf)
- scenario: Drag a stop at phase 0.5 with a steps easing to phase 0.6. The track emitted by tracksOf has no easing for that key, and stopsOf only attempts to restore the previous easing at the destination phase. The edited stop uses the patch or channel default instead of keeping its steps.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/PatchPanel.tsx
- size: design
- cause: previous easing matched by phase instead of key identity
- confidence: sure

## Editing one channel's easing changes other channels at the same time
- where: apps/playground/src/blits/keys.ts:57 (stopsOf)
- scenario: Give scale and opacity keys at 0 and 1 with ease-in on their shared end stop. In the timeline, change only scale's end-key curve. Both tracks still have keys at 1, and the last track visited supplies the single stored easing. The edit either vanishes or changes both channels depending on track order.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/PatchPanel.tsx
- size: design
- cause: independently editable track keys collapse to one easing
- confidence: sure

## Editing the timeline erases coincident keys that form a jump
- where: apps/playground/src/blits/keys.ts:53 (stopsOf)
- scenario: Load scale keys at phases 0, 0.5, 0.5 and 1 with values 1, 2, 4 and 5. Blits approaches 2 from the left and leaves from 4 on the right. After an edit anywhere in the timeline, conversion back keeps only the last of the coincident scale keys and the first half now ramps up to 4.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: one stop per phase overwrites repeated channel keys
- confidence: sure

## A fully transparent multiply voice can show an opaque color track
- where: apps/playground/src/blits/course.ts:143 (tracing)
- scenario: Use the multiply color rule and give a delayed function voice a constant color of [0, 0, 0, 0]. It has no visible effect on the stage. Before it starts the solo yields a clear color. Once it starts the tagged multiply pose is serialized as opaque white, so the course sees two distinct colors and displays a color track for an invisible contribution.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: blend-layer CSS sampled without its compositing semantics
- confidence: sure

## Keyframe colors silently wrap outside the authored RGB range
- where: apps/playground/src/blits/spec.ts:187 (mixedStop)
- scenario: Import a keyframe with color 16711680.5 or -1. The loader accepts the finite number and mixedStop passes it to oklab, which truncates the former and reads the latter as white. A function patch returning the same numeric color records a fault for failing the 24-bit RGB check.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/load.ts
- size: function
- cause: RGB validation applied only to function patches
- confidence: sure

## A motion can accept an option that its constructor silently ignores
- where: apps/playground/src/blits/spec.ts:277 (patchOf)
- scenario: Import a glide for offset with from [0, 0] and to [100, 0] and no velocity. The compiler explicitly validates and accepts to, but glide only reads its initial position and velocity, leaving the subject at [0, 0] with no indication that to was ignored. A tween's velocity is accepted by the same path and also ignored.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: per-subject option names shared across motion kinds
- confidence: sure

## Vector glide bounds compile but cannot round-trip through composition files
- where: apps/playground/src/blits/spec.ts:281 (patchOf)
- scenario: An offset glide with bounds [[0, 0], [100, 100]] passes the compiler's pair-of-vectors check and plays with those bounds. Saving and reopening the same composition fails because the load option validator allows only flat arrays of numbers. Scalar glide bounds survive the same workflow.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/composition.ts, apps/playground/src/blits/load.ts
- size: function
- cause: motion bounds shapes differ between compiler and file schema
- confidence: sure

## Reversed glide bounds pass validation
- where: apps/playground/src/blits/spec.ts:163 (boundsRefusalOf)
- scenario: Load a scalar glide starting at 50 with zero velocity and bounds [100, 0]. The compiler accepts both endpoints and the glide treats 50 as below the alleged minimum, springing toward 100 despite the incompatible maximum. The bounds should be rejected as an inverted interval.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: bound shape checked without endpoint ordering
- confidence: sure

## Files read

apps/playground/src/blits/course.ts
apps/playground/src/blits/cueBlend.ts
apps/playground/src/blits/easing.ts
apps/playground/src/blits/frame.ts
apps/playground/src/blits/keys.ts
apps/playground/src/blits/kit.ts
apps/playground/src/blits/spec.ts

<!-- done: 12 findings, files read: 7 -->
