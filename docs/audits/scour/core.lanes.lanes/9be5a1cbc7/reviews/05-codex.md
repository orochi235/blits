## A nested first fold can change the outer patch's weight
- where: src/engine/lanes/meet.ts:192 (foldNow)
- scenario: Cue a trailing fn voice with a fade-in and stagger that lets subject A play earlier than B. Keep both subjects on busy lanes by reading them each frame, then start the trailing voice so they meet it during the same fill. In its first call for A, probe B, which is numbered and recently read. When B folds the trailing voice immediately, its `one` overwrites `Arg.WEIGHT` with B's lower fade weight. When A's callback returns, `call` uses its captured positive weight to decide to fold, but `foldDelta` scales A's delta by B's weight. The same nesting can replace the folding lane and record used by rest-less channels.
- evidence: read
- severity: medium
- fix: src/engine/lanes/meet.ts, src/engine/lanes/keys/fill.ts
- size: function
- cause: mutable lane fold context survives a user callback without restoration
- confidence: sure

## A nested probe can lose the outer subject's last lane-read stamp when the slot arrays grow
- where: src/engine/lanes/lanes.ts:321 (prepare)
- scenario: Fill a mix whose subject slots are at capacity, then cue a trailing staggered fn voice as in the first-fold path in `test/engine/lanes/fill-edges.test.ts`. Have its first patch call for an existing subject probe one new subject. The new subject grows `per` while `meet` is running. The outer probe returns a pose from the lanes, but records its lane probe and fill in the discarded `per` array. `handle.weightOf` can consequently report the previous read or the new voice's default record weight instead of the weight used in the returned pose.
- evidence: read
- severity: medium
- size: function
- cause: subject-stamp array captured across a callback that can grow it
- confidence: sure

## A nested probe can fold the outer subject's first contribution twice
- where: src/engine/lanes/lanes.ts:375 (begin)
- scenario: Add a trailing staggered fn lane to an already filled mix with two regularly probed subjects and an earlier lane weighted by `level(1)`. On the first call for A, use a one-shot guard, set the level to 0, then probe B. The nested read detects the input change and starts a refill while `foldNow` still has `meeting = true`. A already has a position in the trailing lane, so the refill calls its patch for A and folds its delta even though A's outer call is still in progress. The outer call then folds the same delta into the refilled values a second time. A summed contribution of 2 is returned as 4.
- evidence: read
- severity: medium
- fix: src/engine/lanes/lanes.ts, src/engine/lanes/meet.ts
- size: function
- cause: first fold permits a reentrant refill of its unfinished position
- confidence: sure

## A fill that throws can change the reported weight of a lane it never reached
- where: src/engine/lanes/lanevoices.ts:52 (reported)
- scenario: Probe regularly with an early fn lane and a later keys lane. Change the keys handle's weight and probe again, so its current row weight differs from the saved previous weight. On the next frame, have the early patch throw before the keys lane runs, catch the error, and ask the keys handle for its weight on the previously probed subject. `fillAll` already advanced `fills`, so `reported` picks the older `Row.PROBED` even though the keys lane never ran `keepProbed` and its `Row.WEIGHT` still holds the last successful read. Retrying the fill can also skip saving that weight because `keepProbed` only checks the immediately preceding fill number.
- evidence: read
- severity: medium
- fix: src/engine/lanes/lanevoices.ts, src/engine/lanes/lane.ts, src/engine/lanes/keys/fill.ts, src/engine/lanes/crowd/rows.ts
- size: design
- cause: global fill counter substitutes for each row's weight snapshot state
- confidence: sure

## Lane rest checks reject a full quaternion turn in a vector that also has an angle
- where: src/engine/lanes/lanes.ts:449 (rests)
- scenario: Use `vec([angle(), quat()])` and three full-weight keys voices, each contributing angle 0 and the same 120-degree quaternion rotation about one axis. The composed pose has angle 0 and quaternion approximately `[0, 0, 0, -1]`, the rest rotation. After warming the lanes, call `atRest` as the first read of the subject in a frame. `turnsOf` supplied a turn for the scalar angle, so `rests` uses its axiswise branch and rejects the quaternion's negative sign. The general `restsAt` path uses `restsIn` for this wide vector and accepts either sign of the rest quaternion.
- evidence: read
- severity: medium
- size: function
- cause: axiswise angle check bypasses member-wise quaternion equality
- confidence: sure

## Files read

src/engine/lanes/lanehost.ts
src/engine/lanes/lanes.ts
src/engine/lanes/lanevoices.ts
src/engine/lanes/meet.ts

<!-- done: 5 findings, files read: 4 -->
