## A reverse owner's child can draw past its explicit end anchor
- where: apps/playground/src/blits/clip.ts:342 (placeFrom)
- scenario: Give an owner rate -1 and seek 1000. Give its 400 ms child start 500, seek 200, and an end anchor of 400 on the owner's clock, and keep the owner alive with another child. The child's pass window spans score times 300 to 700, but its explicit end is at 600. The reverse-owner branch returns before applying the end cut, so the score draws another 100 ms.
- evidence: read
- severity: medium
- size: function
- cause: reverse placement skips reconciliation with the engine's end mark
- confidence: sure

## A reverse clip shows a full run when every staggered subject is still before its start
- where: apps/playground/src/blits/clip.ts:172 (clipOf)
- scenario: Set a 400 ms one-pass voice to rate -1 with a stagger of `() => 500` and no freeze. Every subject starts at local time -100 and runs farther negative. The score draws an ordinary 400 ms clip because the empty staggered window falls back to the unstaggered play. No subject plays that interval.
- evidence: read
- severity: medium
- size: function
- cause: an empty window is treated as no stagger
- confidence: sure

## A negative stagger introduces a phantom lead into a backward clip
- where: apps/playground/src/blits/clip.ts:203 (passWindow)
- scenario: Run a 400 ms one-pass voice backward from its default seek, with a stagger returning 400 for one subject and -100 for another. The first is already at its exit and only the second can play, from 100 to 500 ms after the cue. The expired subject is included as an entry at the cue, so the score draws a 500 ms body starting immediately.
- evidence: read
- severity: medium
- size: line
- cause: zero-length intersections count as visible playback
- confidence: sure

## A paused clip ignores the stagger when deciding whether anything plays
- where: apps/playground/src/blits/clip.ts:159 (clipOf)
- scenario: Pause a 400 ms voice at its default seek with a stagger of `() => 100` and no freeze. Every subject is at local time -100 and stays hidden, but the score draws an open-ended playing clip. Conversely, a seek of 500 with a delay of 200 holds every subject at local time 300 but the score shows zero passes.
- evidence: read
- severity: medium
- size: function
- cause: the zero-rate decision uses cue time instead of subject-local time
- confidence: sure

## A forward clip draws its pass before any staggered subject can play
- where: apps/playground/src/blits/clip.ts:159 (clipOf)
- scenario: Use a 400 ms one-pass voice at rate 1, seek 200, stagger `() => 300`, and no freeze. The only subject-local interval starts 100 ms after the cue and lasts 400 ms. The clip starts its body at the cue, shows a half-pass starting at phase 200, and ends it 200 ms after the cue. The computed spread offset never moves the body or its pass dividers.
- evidence: read
- severity: medium
- size: function
- cause: playback windows account for subject delays only in reverse
- confidence: sure

## An inline easing callback exhausts the pointer circle limit for a fixed radius
- where: apps/playground/src/blits/pointer.ts:56 (aroundIn)
- scenario: Author a weight as `s => around(6, { ease: u => u * u })(s)`. Every evaluation makes a fresh function object, so evaluating the weight across a 16 by 16 stage uses all 128 circle slots before finishing the first frame. Subsequent evaluations throw and the weight falls back to zero, although every evaluation asks for the same circle and curve.
- evidence: read
- severity: medium
- size: design
- cause: transient easing function identity consumes permanent circle slots
- confidence: sure

## An owner can carry span settings that disappear from playback and break reload
- where: apps/playground/src/blits/composition.ts:129 (Group)
- scenario: Define a composition preset with a group of kind `owner` and `span: { duration: 1000 }`. It typechecks, and cueing silently ignores the duration. The same group's JSON fails the load check because an owner may not carry span settings.
- evidence: read
- severity: low
- size: design
- cause: the group type does not tie span settings to the span kind
- confidence: sure

## A fast forward spin is graphed as a backward spin
- where: apps/playground/src/blits/course.ts:193 (advanceTurn)
- scenario: Use the function patch editor's default `phase * 360` rotation with the angle fold, a 50 ms period, rate 2, and looping. Successive 60 Hz course frames advance 240 degrees, but the unwrapping step interprets every advance as -120 degrees. The course reports a falling rotation even at samples spanning complete forward turns.
- evidence: read
- severity: low
- size: design
- cause: shortest-arc unwrapping assumes less than half a turn between frame reads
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
