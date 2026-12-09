## A partial replacement erases the borrowed velocity when it reuses the donor's spring
- where: src/engine/voice/replaces.ts:60 (replace)
- scenario: Cue a tagged spring with initial velocity 100 on subjects A and B, then in the same synced frame, before any probe, cue that same spring with `replaces` on A alone. The old voice still owns the spring when its partial removal releases A. That release clears the new loan, so A starts at 100 instead of 200. Reusing a spring before its first probe is covered for whole-voice replacement in test/engine/voice/replaces.test.ts.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: loan installed before donor subject release
- confidence: sure

## A subject fade loses the last-subject retirement flag on seek
- where: src/engine/voice/fade.ts:245 (letGo)
- scenario: With history and a tape, probe A on a voice, call `fade({ at: 'rest' })` while A is still contributing, then call `fade({ subject: A, over: 0 })`. Seek back to a recorded frame after both calls but before the next sync retires the voice. The removal recorded A's departure but skipped logging the changed `out`. Restoring controls therefore clears `restEmptied` while A remains parted and `seen` is zero. With no deadline, the voice can stay fading indefinitely. Dropping A via `mix.drop(A)` takes the other removal path and logs the flag.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: control change omitted from history
- confidence: sure

## Fading a cue made during sleep can prevent it from ever starting
- where: src/engine/voice/fade.ts:289 (beginFade)
- scenario: Sync an idle mix, read `inert` as true, cue a nonzero patch with no explicit start, and call `fade({ over: 200 })` on that handle before the next sync. The cue is due to start on the waking sync. Its start is still Infinity when the fade changes its state from pending to fading, and the wake path only places pending voices. The fade runs without the patch ever contributing. With `at: 'rest'` and no deadline, the same sequence can leave the voice fading forever because it never contributes or settles a subject.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: fading state bypasses deferred start placement
- confidence: sure

## Projecting through a replacement cue ignores later retargets of its patch
- where: src/engine/voice/replaces.ts:59 (replace)
- scenario: With a tape, cue a spring that replaces a tagged donor, probe it, retarget it with `spring.to`, and advance. Seek back before the replacement cue and project to a frame after the retarget. Replaying the cue installs a motion loan, which makes the contribution use `sampleThen` on a fresh run. That path never reads the replayed motion changes in `reading.ahead`. The projected pose follows the initial spring target after live playback has turned toward the new one.
- evidence: read
- severity: medium
- fix: src/engine/history/then.ts, src/engine/lanes/keys/moved.ts
- size: function
- cause: loan sampling bypasses replayed changes
- confidence: sure

## Files read
src/engine/voice/drop.ts
src/engine/voice/fade.ts
src/engine/voice/replaces.ts

<!-- done: 4 findings, files read: 3 -->
