## Waking one mix can stop a shared follower in another mix
- where: src/engine/mix/signals/signals.ts:60 (wokenAt)
- scenario: Reuse one slew over a level in two independent mixes, one at 200 ms and one waking at 60,000 ms. After the level changes, syncing the latter writes 60,000 into the shared follower's wake time. The former's next sample clamps its step to zero and can stay stuck until its own clock reaches 60,000. Each mix should count only its own sleep.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/follow.ts, src/engine/mix/mixer.ts
- size: design
- cause: wake timestamp shared across independent mix clocks
- confidence: sure

## A read in one mix can put another mix to sleep with its follower still moving
- where: src/engine/mix/signals/signals.ts:49 (steadyAt)
- scenario: Two mixes share one slew over a level and sync to the same timestamp after a level change. Probe only the first mix at that time, when its follower lands. The second mix has a frozen voice whose subject is still at the old weight. Reading its inert flag can return true and stop its ticker before that weight is updated, since the first mix's landed read satisfies the second's check.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/follow.ts, src/engine/mix/signals/rests.ts
- size: design
- cause: follower readiness keyed solely by signal and timestamp
- confidence: sure

## Scale can turn NaN into a visible weight when easing is enabled
- where: src/engine/mix/signals/signals.ts:267 (scale)
- scenario: Scale a missing input represented by NaN with the built-in ease-in curve. Normalization produces NaN, but the bezier solver bisects toward zero and returns a finite result, so the output ceases to be NaN despite the documented contract.
- evidence: read
- severity: medium
- size: line
- cause: normalized NaN passed to easing
- confidence: sure

## A jump-at-start curve changes the documented lower endpoint of scale
- where: src/engine/mix/signals/signals.ts:267 (scale)
- scenario: Use scale over 0 to 100 with a two-step jump-start curve. An input of 0 or below reads 0.5 because the curve is applied after clamping to 0. The documented lower endpoint and values past it should read 0.
- evidence: read
- severity: medium
- size: function
- cause: easing applied to clamped endpoint values
- confidence: sure

## Scale loses finite ranges whose width overflows
- where: src/engine/mix/signals/signals.ts:263 (scale)
- scenario: Scale from -Number.MAX_VALUE to Number.MAX_VALUE. Input 0 maps to 0 rather than 0.5 because the denominator overflows to Infinity. The upper endpoint also reads NaN because both numerator and denominator overflow.
- evidence: read
- severity: low
- size: function
- cause: overflowing subtraction of finite endpoints
- confidence: sure

## A sleeping mix that is collected leaves a waiter behind
- where: src/engine/mix/signals/signals.ts:71 (sleepers)
- scenario: Repeatedly create a temporary mix with a frozen voice weighted by a level, let it become inert, and release it without a later input change. Each mix can be collected, but its WeakRef remains in the module-level Set until some signal reports a change. The Set grows with each discarded mix.
- evidence: read
- severity: low
- size: design
- cause: dead weak references are only swept by input changes
- confidence: sure

## Lane refills reuse a blend weight after its level changes
- where: src/engine/mix/signals/blend.ts:101 (laneRead)
- scenario: Probe enough subjects for a blend of lane-eligible patches to run on lanes. After the frame's lane fill, change its level and probe again without syncing. The input notification requests a refill, but the old blend values still carry the same mix-frame stamp. The refill uses the old blend position even though ordinary laned weights read the new level.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts
- size: function
- cause: lane cache ignores input invalidation
- confidence: sure

## A NaN blend read runs once per laned alternative
- where: src/engine/mix/signals/blend.ts:99 (laneRead)
- scenario: An input used by a two-member blend returns NaN for a subject whose value is temporarily unavailable. The first lane stores the read, but the second gets NaN from laneRead, which the caller treats as a cache miss. Both alternatives invoke the input even though the blend promises a shared read.
- evidence: read
- severity: low
- fix: src/engine/mix/hosts.ts
- size: function
- cause: NaN doubles as cache miss and signal result
- confidence: sure

## A stateful blend can make its patches share private keep state
- where: src/engine/mix/signals/blend.ts:119 (shareKept)
- scenario: Use two alternatives made from the same patch factory, whose step calls setting.keep with a common owner key and initializes from that patch's own options. Use a slew as the blend signal. The first signal read gives both members the same entire keep map, so the second patch's keep returns the first patch's object and the patches update each other's state.
- evidence: read
- severity: medium
- size: design
- cause: sharing the complete record map to share signal state
- confidence: sure

## Changing the first eligible blend member can reset a stateful signal
- where: src/engine/mix/signals/blend.ts:118 (shareKept)
- scenario: Both blend alternatives create private keep state on the first frame, while the blend signal returns a constant. On a later frame the signal starts using setting.keep and increments a counter. The second alternative already has a keep map, so it never receives the counter. Fade the first alternative out and the signal restarts its counter on the second.
- evidence: read
- severity: medium
- size: design
- cause: existing member maps excluded from signal-state transfer
- confidence: sure

## A gate ignores an input change while mix time is paused
- where: src/engine/mix/signals/follow.ts:181 (gate)
- scenario: Probe gate(level(0), 0.5), pause with rate 0, set the level to 1, then sync at a later host timestamp and probe again. The gate sees the old mix timestamp and stays off even though the paused frame rereads input signals and the input crossed the threshold.
- evidence: read
- severity: medium
- size: line
- cause: threshold updates keyed to mix time instead of input reads
- confidence: sure

## A zero-time follower can ignore changes and reduced motion at a paused timestamp
- where: src/engine/mix/signals/follow.ts:92 (slew)
- scenario: Pause a mix after probing a voice weighted by slew(level(0)) or lag(level(0)), set the level to 1 and sync again. Both default to following immediately, but the timestamp guard returns the old zero. The same guard can retain an intermediate value when a later read at the same timestamp has infinite dt and should snap.
- evidence: read
- severity: medium
- size: function
- cause: timestamp shortcut runs before immediate-follow conditions
- confidence: sure

## A missing input can permanently poison a smoothed weight
- where: src/engine/mix/signals/follow.ts:94 (slew)
- scenario: Smooth a scale that briefly returns NaN for unavailable data, with positive rise and fall times. Once a sample stores NaN, the next finite input still yields NaN because both slew and lag step arithmetically from the held NaN. Even sustained valid data never restores the weight in normal finite-dt frames.
- evidence: read
- severity: medium
- size: function
- cause: missing input stored as the initial value of the next step
- confidence: sure

## Lag with floor zero can hit zero while the exponential still has a representable tail
- where: src/engine/mix/signals/follow.ts:150 (lag)
- scenario: Start at 1, set the input to 0, and take a 4,000 ms step with fallMs 100 and floor 0. One minus exp(-40) rounds to exactly 1, so the result is zero and the follower appears landed. The documented exact curve is still about 4.25e-18, and smaller frame steps retain the tail.
- evidence: read
- severity: low
- size: line
- cause: cancellation near the exponential target
- confidence: sure

## The first atRest call can disagree with the pose already probed that frame
- where: src/engine/mix/signals/rests.ts:13 (atRest)
- scenario: With lanes disabled, probe a subject whose weight is an initially zero level, then set the level to 1 and call atRest for the first time without syncing. Probe had no rest-stamp store to save its answer in. atRest folds using the new weight and returns false even though the documented answer is for the rest pose already returned by probe.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: function
- cause: rest-stamp storage enabled only by the first query
- confidence: sure

## A nested atRest can overwrite an outer subject's partial pose
- where: src/engine/mix/signals/rests.ts:25 (atRest)
- scenario: With lanes disabled, a first patch contributes a non-rest channel for subject A only. A later patch for A calls atRest(B) to choose its own contribution, and contributes nothing. Both folds use restScratch, so the nested fold resets A's already-folded channel to B's rest value. The outer query can then return true although a normal probe of A is non-rest.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: function
- cause: one scratch pose shared by reentrant rest folds
- confidence: sure

## A nested projection clears the outer projection's read context
- where: src/engine/mix/signals/reading.ts:6 (reading)
- scenario: A patch in a historical projection probes a separately created projection, then the outer fold goes on to a motion voice. The inner probe resets live to true and clears back, ahead and retimed on exit. The outer motion can see live changes and commit state while it is still being projected.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts
- size: function
- cause: global projection flags overwritten without restoring the enclosing read
- confidence: sure

## An unrelated level change wakes every sleeping mix with a signal weight
- where: src/engine/mix/signals/signals.ts:153 (touch)
- scenario: Let a frozen mix sleep on level A, then animate level B in a different mix. Each B change drains the global sleeper set and wakes the A mix, even though none of its inputs changed. The A mix runs a new frame and subscribes again, so a continuously changing B can keep it running indefinitely.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: design
- cause: global wake registration without signal dependencies
- confidence: sure

## A live blend retains retired alternatives and their subject records
- where: src/engine/mix/signals/blend.ts:16 (Blend.members)
- scenario: Probe many string-keyed subjects through a blend without history, fade one alternative out, then drop those subjects while another alternative keeps playing. The retired alternative is no longer in the mix's indexes, so drop does not visit its records, but the surviving blend still holds the retired voice and its per-subject state.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/history/seek/seek.ts
- size: design
- cause: blend membership never releases retired voices
- confidence: sure

## Dropping the last subject read leaves it strongly referenced by the blend
- where: src/engine/mix/signals/blend.ts:84 (blended)
- scenario: A long-lived off-lane blend probes an object that owns a large data graph. Drop the subject and release it on the host. Drop deletes the per-subject cache entry and moves the frame, but the last-read shortcut still holds the object until another subject is read or the blend goes away.
- evidence: read
- severity: low
- fix: src/engine/voice/drop.ts
- size: line
- cause: drop clears the per-subject store but leaves the last-read key
- confidence: sure

## Files read

src/engine/mix/signals/blend.ts
src/engine/mix/signals/follow.ts
src/engine/mix/signals/reading.ts
src/engine/mix/signals/rests.ts
src/engine/mix/signals/signals.ts

<!-- done: 20 findings, files read: 5 -->
