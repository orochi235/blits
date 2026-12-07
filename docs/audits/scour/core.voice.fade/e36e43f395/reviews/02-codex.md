## Turning a second fade into a rise makes the weight jump
- where: src/engine/voice/fade.ts:322 (beginRise)
- scenario: With a linear envelope and no fade-in, fade a fully visible voice halfway out, then rise over 100 ms. After 25 ms its weight is 0.75. Fade it again over 100 ms and rise again 10 ms later while both ramps are active. The weight immediately before the second rise is 0.85 × 0.9 = 0.765, but the second rise starts at 0.9. It should climb from the weight the fade had reached.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rise replaces the existing recovery ramp using only the fade-out fraction
- confidence: sure

## Rising from a scheduled fade leaves the anchor override set permanently
- where: src/engine/voice/fade.ts:327 (beginRise)
- scenario: Give a voice an out anchor, override it with a future fade, then let that fade start and call rise. The active-fade path clears the time but leaves outSet true, so place() skips the anchor on every subsequent sync. Cancelling that same override before it starts clears outSet and lets the anchor drive the fade again.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: stale host override flag
- confidence: sure

## A future fade before a pending voice's start begins late
- where: src/engine/voice/fade.ts:367 (fadeAt)
- scenario: At mix time 0, cue an indefinite named voice starting at 100, then schedule a zero-length fade at 50. At time 50 the voice remains pending and its done promise is still pending. It retires with an out time of 100. A fade requested at the same mix time once the clock reaches 50 takes effect immediately through the pending-voice branch. The scheduled fade should take effect at 50 as its API promises.
- evidence: read
- severity: medium
- fix: src/engine/voice/due.ts, src/engine/mix/move.ts
- size: function
- cause: the due queue and the fade trigger defer an explicit out until after the voice starts
- confidence: sure

## A NaN fade time silently disables the fade and blocks its anchor
- where: src/engine/voice/fade.ts:367 (fadeAt)
- scenario: Pass a mix time calculated from an unset timestamp to an anchored voice, with the calculation yielding NaN. The call installs NaN as the out time and sets the host override. No sync can reach that time, and placement stops updating the previous anchor. Rejecting the bad time would preserve the previous schedule.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the numeric time is stored without validating NaN
- confidence: sure

## A replacement with a future start is accepted before the first sync
- where: src/engine/voice/replaces.ts:25 (checkReplaces)
- scenario: Before the mix's first sync, cue a tagged spring with a starting velocity, then cue its replacement with the same subject and start 500. The check accepts it because the caller compares 500 against the mix's NaN time. Replacement immediately removes the tagged voice while the new one waits until 500. The same cue after sync at 0 is refused, as the API specifies for future-start replacements.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: line
- cause: the starts flag treats an unordered comparison as permission
- confidence: sure

## A projection replaying a replacement writes into the live motion patch
- where: src/engine/voice/replaces.ts:59 (replace)
- scenario: With a tape, cue a replacement with staggered subjects, seek back before its cue, and project across the cue. The projected voice shares the parked voice's motion patch. Its replacement replay calls lend on that shared patch, changing the initial velocities for subjects whose stretches have yet to be built. A projected velocity read can also call slot on a shared source patch for an earlier same-moment cue. These writes should be local to the projection.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/values/motion/easing/velocity.ts, src/values/motion/motions.ts
- size: design
- cause: replacement replay uses live motion storage for both sides of the handoff
- confidence: sure

## Dropping a replaced subject leaves its borrowed velocity on the motion patch
- where: src/engine/voice/drop.ts:105 (releaseIn)
- scenario: Cue a spring that replaces a tagged moving voice on an object subject, then drop the subject. Even after drop releases the spring's run, the spring's strong lent map still retains the object and velocity. Probing that object again builds a fresh run using the old cue's inherited velocity, even though drop was meant to forget the subject's motion state.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/lives.ts, src/values/motion/motions.ts
- size: function
- cause: motion release clears runs and firsts but leaves replacement velocities keyed by subject
- confidence: sure

## A cancelled fade at rest leaves stale rested flags for the next fade
- where: src/engine/voice/fade.ts:326 (beginRise)
- scenario: Probe two subjects of a voice during a fade at rest. Let A reach rest while B is still moving, cancel with rise, and let A start moving again. Start a second fade at rest. A is immediately skipped even though it is moving, and its old rested count can make the second handover finish prematurely when B rests.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/mix/move.ts, src/engine/subject/subject.ts
- size: design
- cause: rested markers and the settled count are carried from one fade at rest to the next
- confidence: sure

## A later projected drop can hide a pose from an earlier projection stage
- where: src/engine/voice/drop.ts:26 (drop)
- scenario: Project across two recorded drops with an intermediate stage that carries state. The first drop wraps lastPoses in a Masked store. The next stage inherits the same store, so dropping another subject there hides that subject's pose in the earlier stage too. An earlier carried read of a voice using from: 'current' can then miss the pose that was available before the second drop.
- evidence: read
- severity: low
- fix: src/engine/history/tape/ahead.ts
- size: function
- cause: the instanceof check identifies a masked store without checking which stage owns it
- confidence: likely

## Files read

src/engine/voice/drop.ts
src/engine/voice/fade.ts
src/engine/voice/replaces.ts

<!-- done: 9 findings, files read: 3 -->

