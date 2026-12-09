## A subject fade that empties a fade at rest loses the pending retirement on seek
- where: src/engine/voice/fade.ts:245 (letGo)
- scenario: In a history-enabled mix, probe the sole subject of a looping voice, start a fade at rest while the subject is still contributing, and immediately fade that subject with `over: 0`. The voice has no records left and retires on the next sync. Seek to the frame after the subject was removed but before retirement and branch there. The fade-at-rest control is restored without `restEmptied` and, with nobody left to rest, the voice can stay fading indefinitely.
- evidence: read
- severity: medium
- size: line
- cause: last-record removal changes the fade control without logging it
- confidence: sure

## A partial replacement using the donor’s patch erases its velocity loan
- where: src/engine/voice/replaces.ts:60 (replace)
- scenario: Cue a tagged spring with initial velocity 100 for subjects A and B, then immediately cue that same spring for A with `replaces`, before either subject is probed. The handoff reads 100 and lends it to A, then parts A from the donor because B still plays. The donor still owns the spring at that point, so `part` releases A and clears the just-installed loan. A starts at 100 instead of 200.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: the loan is installed before the donor releases the subject
- confidence: sure

## Rising a pending child at its start while the owner runs backward starts it early
- where: src/engine/voice/fade.ts:387 (beginRise)
- scenario: Cue a future child under an owner, fade the child before it starts with a long ramp, then seek the owner past the child’s start while the child is still fading. Run the owner backward to exactly the child’s start and call `rise()`. The child has never begun. At this boundary `startsOn` still says it must wait, but the strict less-than check treats it as live and calls `begin`.
- evidence: read
- severity: low
- size: function
- cause: rise uses a different start condition from normal playback
- confidence: sure

## Fade at rest accepts a ramp length that never affects the fade
- where: src/engine/voice/fade.ts:279 (beginFade)
- scenario: Call `fade({ at: 'rest', over: 200, deadline: 500 })` on a voice still contributing to its subject. The public type describes `over` as a ramp length, but changing it never affects the envelope, the removal at rest, or retirement at the deadline. The option is meaningful for timed fades and should be excluded from the rest variant.
- evidence: read
- severity: low
- fix: src/types/voice.ts
- size: design
- cause: the rest variant accepts the timed fade’s ramp option
- confidence: sure

## Files read

src/engine/voice/drop.ts
src/engine/voice/fade.ts
src/engine/voice/replaces.ts

<!-- done: 4 findings, files read: 3 -->
