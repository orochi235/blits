## Hit ticks appear before a voice cued partway starts
- where: apps/playground/src/blits/clip.ts:178 (clipOf)
- scenario: Cue a 1000 ms pass at score time 2000 with seek 500 and hits at 250 and 750. The tick origin becomes 1500 and ScoreLanes uses that origin as its lower bound, drawing the 250 hit at 1750 even though the voice is still pending. Only the 750 hit should appear, at 2250.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/Marks.tsx
- size: line
- cause: phase origin reused as visibility bound
- confidence: sure

## A backward clip shows a full pass when no staggered subject can enter it
- where: apps/playground/src/blits/clip.ts:171 (clipOf)
- scenario: Give an unowned 1000 ms, one-pass voice rate -1 and a constant 1200 ms stagger. It starts at local time 1000, so all subjects are below local zero after applying the delay and run farther away from the pass. The empty staggered window falls back to the unstaggered 1000 ms clip. The clip should show no active pass.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: empty staggered window treated as absent stagger
- confidence: sure

## A paused staggered voice draws an open clip before any subject can play
- where: apps/playground/src/blits/clip.ts:160 (clipOf)
- scenario: Set a 1000 ms voice to rate 0 with seek 100 and a constant 200 ms stagger, leaving freeze unset. Every subject stays at local time -100 and contributes nothing. The score draws a clip open to the end because playOf tests the cue position before subtracting any subject delay.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: paused playback ignores subject-local time
- confidence: sure

## A reverse owner's child loses its own anchored cutoff in the score
- where: apps/playground/src/blits/clip.ts:342 (placeFrom)
- scenario: Put a forward child with a positive seek under a backward owner, and give the child an end anchor that lands after its cue but before the reverse pass window ends. The engine places the anchored end, but the score draws through the child's computed pass window because the reverse-owner branch skips end reconciliation. The child's score bar should end at its resolved cutoff.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reverse placement bypasses resolved end handling
- confidence: likely

## Group accepts span settings that owners silently discard
- where: apps/playground/src/blits/composition.ts:148 (Group)
- scenario: Build a typed Group with kind 'owner' and span set to { duration: 1000 }, for example by changing the kind on a typed span. The compiler silently drops the settings and the loader rejects the same group on round-trip. The type should reject span settings on an owner.
- evidence: read
- severity: low
- fix:
- size: design
- cause: group kind does not discriminate span settings
- confidence: sure

## Inline easing exhausts the pointer-circle budget at a fixed radius
- where: apps/playground/src/blits/pointer.ts:56 (Pointer.aroundIn)
- scenario: Use the weight expression `s => around(5, { ease: u => u * u })(s)`. Each evaluation creates a fresh easing function even though its curve and radius stay fixed. The first 128 evaluations add circles, then the expression throws and its wrapper returns zero, making the voice disappear. Fixed radius and curve should keep working across subject reads and frames.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: fresh easing callbacks consume persistent cache entries
- confidence: sure

## Reverse-owner placement shifts the phase origin of a child's hit ticks
- where: apps/playground/src/blits/clip.ts:337 (placeFrom)
- scenario: Start an owner at score 0 with seek 2000 and rate -1. Give its child a cue at owner time 1000, rate -1, seek 500 and a 1000 ms pass. The child's clock runs forward on the score and reaches local 750 at score 1250. Placement shifts the clip start from the cue at 1000 to the entry at 500 but leaves tickStart at -500, making the local-750 tick land at score 750.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cue-relative tick offset retained after moving the clip start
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
