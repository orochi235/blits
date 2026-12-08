## Hit notches shift when a reverse owner moves the clip's visible start
- where: apps/playground/src/blits/clip.ts:334 (placeFrom)
- scenario: Use an owner at rate -1 starting at local time 1000 ms and a child cued at owner time 500 ms, with rate -1, a 1000 ms pass, explicit seek 100 ms, and a hit at 50 ms. The child's effective rate is +1, its cue is at score time 500 ms, and its visible entry is at 400 ms. The hit is due at 450 ms. placeFrom moves clip.start to 400 ms and keeps tickStart at -100 ms, so the notch is drawn at 350 ms.
- evidence: read
- severity: medium
- size: function
- cause: hit origin remains cue-relative after changing clip origin
- confidence: sure

## A reverse stagger with no reachable subjects falls back to a full clip
- where: apps/playground/src/blits/clip.ts:171 (clipOf)
- scenario: Set a 1000 ms voice to rate -1 and give all its subjects a stagger of 1200 ms. At the default reverse start of 1000 ms every subject is short of its delay and will remain so as the clock falls. passWindow finds no interval, but clipOf keeps the unstaggered full pass from playOf. passesLeft makes the same fallback when calculating the loop drag stops.
- evidence: read
- severity: medium
- size: function
- cause: missing window conflates absent stagger with a stagger that reaches nobody
- confidence: sure

## A paused staggered clip can show a hold when every subject is still waiting
- where: apps/playground/src/blits/clip.ts:160 (clipOf)
- scenario: Cue a 1000 ms voice with rate 0, seek 100 ms, and stagger `() => 200`. Each subject is held at local time -100 ms and contributes nothing without freeze. clipOf discards that fact and calls playOf with the unshifted seek, which draws an indefinite hold from the cue.
- evidence: read
- severity: medium
- size: function
- cause: paused playback checks the voice seek without subject delays
- confidence: sure

## A durationless child under a reverse owner draws past its local zero
- where: apps/playground/src/blits/clip.ts:244 (entryOf)
- scenario: Give a durationless function voice rate 1, seek 300 ms, and a reverse owner. As it runs backward through the child, the owner takes the child's local clock below zero, where the child no longer contributes without freeze. The child was authored at a positive rate, so it is not beginless. entryOf skips this patch because its period is zero, and playOf supplies an indefinite clip that can extend to the owner's cut even where the child is silent.
- evidence: read
- severity: medium
- size: function
- cause: reverse owner windows require a finite pass period even for a voice with a local lower bound
- confidence: sure

## Inline pointer eases exhaust the circle limit during ordinary playback
- where: apps/playground/src/blits/pointer.ts:56 (Pointer.aroundIn)
- scenario: Use the documented around helper in a weight expression such as `(s) => around(5, { ease: u => u * u })(s)`. Each subject read constructs a new function key, so the cache retains a new signal and circle for the same radius and curve. From the 129th read the helper throws and the checked weight falls back to zero. The circles from the previous reads remain in the pointer's move list for the life of the build.
- evidence: read
- severity: medium
- size: design
- cause: transient easing function identities consume permanent circle entries
- confidence: sure

## A reverse-owned clip ignores its own resolved early end
- where: apps/playground/src/blits/clip.ts:342 (placeFrom)
- scenario: A finite child under a reverse owner has a pass window from score time 300 to 700 ms and a resolved anchored end at 600 ms. placeFrom reconstructs the full pass window and returns before applying the child's p.end. The marks object retains the end, but shownEnd uses the clip's cut and pass extent, so the bar continues to 700 ms.
- evidence: read
- severity: medium
- size: function
- cause: reverse window branch bypasses the placed end adjustment
- confidence: likely

## The Group type accepts span settings on an owner that cannot use or reload them
- where: apps/playground/src/blits/composition.ts:148 (Group)
- scenario: Author a composition with an owner whose group includes span: { duration: 1500 }, for example by copying a span preset into a TypeScript composition and changing its kind. It typechecks, but groupSpecOf ignores those settings when compiling, and load rejects the same group if the composition is serialized and reloaded. The owner variant can exclude span at the type boundary.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/groupEdits.ts, apps/playground/src/app/GroupPanel.tsx
- size: design
- cause: group kind and span-only settings are independently typed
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
