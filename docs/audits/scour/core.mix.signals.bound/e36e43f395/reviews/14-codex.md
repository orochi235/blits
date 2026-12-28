## A blend selected by around loses its first member outside the ball
- where: src/engine/mix/signals/bound.ts:102 (confine)
- scenario: Plot a subject outside a ball and blend two constant poses with `mix.around(ball)` as the selector. The selector returns 0 there, which gives the first member its full share. Both members inherit the ball as a bound and are instead skipped. Wrapping the same selector in an equivalent callback yields the first pose.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: automatic confinement treats a blend selector as a member's weight
- confidence: sure

## The within checker supplies empty state to signals that read patch state
- where: src/engine/mix/signals/bound-check.ts:38 (check)
- scenario: Cue a bounded patch whose state initializes a subject's enabled flag, and use a weight signal that returns 1 when that flag is true and 0 otherwise. Even when the flag initializes to true for a subject just outside the bound, the development check supplies undefined and misses the cutoff. Signal settings are documented to carry the voice's patch state.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: the diagnostic setting never gets the patch's state
- confidence: sure

## The within checker always gives a zero sampling gap under reduced motion
- where: src/engine/mix/signals/bound-check.ts:38 (check)
- scenario: With reduced motion enabled, cue a bounded voice whose signal chooses a static weight of 1 when `dt` is Infinity and weighs 0 otherwise. The checker misses outside subjects that would have positive weight because its setting keeps the default `dt` of 0, while ordinary sampling gives Infinity.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: the diagnostic setting bypasses the mix's sampling-gap rules
- confidence: sure

## A projected blend can lose selector state when a member ends
- where: src/engine/mix/signals/blend.ts:230 (blended)
- scenario: Use a stateful counter selector and two members with different durations. Project past the shorter first member's end, with an intervening mark while both were active. The earlier projected sample advances the first member's counter. The surviving member later reads its own clone of the old counter, or initializes a new one, because projected selector reads skip sharing. Its share should continue from the counter reached at the intervening sample.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts
- size: design
- cause: projected member records copy selector state independently
- confidence: likely

## A zero-radius around signal gives the center zero weight
- where: src/engine/mix/signals/around.ts:143 (around)
- scenario: Shrink a documented mutable ball to radius 0 around a plotted subject exactly at its center. The inclusive bound still admits the subject, but the signal returns 0 before reading its position against the center. The documented center weight should still apply at the collapsed center.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: zero radius is rejected before checking the center
- confidence: sure

## Files read

src/engine/mix/signals/around.ts
src/engine/mix/signals/blend.ts
src/engine/mix/signals/bound-check.ts
src/engine/mix/signals/bound.ts

<!-- done: 5 findings, files read: 4 -->
