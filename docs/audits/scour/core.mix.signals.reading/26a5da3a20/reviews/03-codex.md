## A bounded lane can make around read another subject's position for the undefined subject
- where: src/engine/mix/signals/around.ts:148 (around)
- scenario: In a mix keyed by strings and the unit subject `undefined`, plot a string subject at the center of a ball and `undefined` outside it. A laned patch for the string subject uses a numeric weight and an explicit finder, and calls the mix's around signal for `undefined` from its sampler. The bounded fill sets `places.cur` to the string subject's index and leaves `curSubject` undefined because the voice has a numeric weight. The signal takes the cached index and reads 1 for the string subject instead of 0 for `undefined`. The repository already exercises undefined as a plotted subject in test/engine/mix/signals/bound.test.ts.
- evidence: read
- severity: low
- fix: src/engine/mix/signals/bound.ts
- size: line
- cause: the unset cached subject and a valid subject use the same value
- confidence: sure

## A current-time projection can reset the selector after a rebuilt blend member takes over
- where: src/engine/mix/signals/blend.ts:227 (blended)
- scenario: Extend the blend test that seeks both members and then fades out the first. With lanes off, blend constant poses 0 and 10 with a selector that increments a kept counter and returns the count divided by ten. After the seeks, the first member reads 0.2 and shares the counter. The second member rebuilds, clears its kept entries, then takes the cached share without getting those entries back. Fade out the first member and sync to the next frame. Before probing live, project that current time and probe the subject. The surviving member's copied record has no counter, and the projection cannot import the previous frame's selector cell. The projection selects 0.1, while a live probe restores the state from that cell and selects 0.3.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cache hits reuse the selector value without restoring its kept state to the reading member
- confidence: likely

## A projected slew or lag counts time that the live follower spends asleep
- where: src/engine/mix/signals/follow.ts:34 (gapOf)
- scenario: Use the frozen 10-unit patch in test/engine/mix/inert-signals.test.ts with a level initially at 0 and a slew with riseMs 100. Sync and probe at 200, read inert to let the mix sleep, then set the level to 1. Project to 60000 and probe before waking the live mix. The projection advances the slew to 1 because it uses the last live wake timestamp and has no cutoff for the upcoming wake. Syncing and probing live at 60000 yields weight 0 because the wake is stamped at that frame. Lag follows the same path.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts, src/engine/mix/signals/signals.ts
- size: design
- cause: projected followers share live wake notes and omit the projected wake boundary
- confidence: likely

## Signed zero can advance a spatial blend selector without any change in position
- where: src/engine/mix/signals/around.ts:73 (watchBalls)
- scenario: Use a blend selector that wraps an around signal with `input(read, [near])`, as in test/engine/mix/signals/around.test.ts. Set the ball's x coordinate from a pointer offset rounded with Math.round. A move from -0.2 to 0.2 pixels changes the rounded coordinate from -0 to +0. The ball remains at the same position, but another probe in the same frame reruns the selector. A selector with kept state can advance twice without a change in the ball's geometry or a reported input.
- evidence: read
- severity: low
- fix:
- size: function
- cause: signed-zero-sensitive equality for geometric coordinates
- confidence: sure

## Files read

src/engine/mix/signals/around.ts
src/engine/mix/signals/blend.ts
src/engine/mix/signals/follow.ts
src/engine/mix/signals/reading.ts

<!-- done: 4 findings, files read: 4 -->
