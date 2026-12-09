## A subject fade is silently ignored during a whole-voice fade
- where: src/engine/voice/fade.ts:49 (fadeVoice)
- scenario: Start a 100 ms whole-voice fade on a looping voice, then call `fade({ subject: a, over: 0 })`. At 50 ms the voice still contributes to `a` at half weight. The public Handle.fade contract says subject fades can start during a whole-voice fade, so `a` should already be out while the other subjects continue the whole-voice ramp. The existing test explicitly asserts the implementation's opposite behavior.
- evidence: read
- severity: medium
- fix: src/types/voice.ts, test/engine/voice/fade.test.ts
- size: line
- cause: whole-voice fading state gates the subject branch
- confidence: sure

## Fading individual subjects leaves their records in the bound's read map
- where: src/engine/voice/fade.ts:230 (letGo)
- scenario: Use a general voice with a spatially bounded signal, lanes enabled, and no history, alongside a general off-lane voice with no bound. Probe indexed subjects inside the bound, fade each subject out, then drop it. Parting removes the record from the voice's store before drop can delete it from the bound's read map. The other off-lane voice keeps `offWide` set, so `markBounds` returns before its opportunistic cleanup. The bounded voice retains old records as subjects cycle through it.
- evidence: read
- severity: medium
- size: line
- cause: subject teardown omits the bound's secondary record index
- confidence: sure

## Dropping or parting the last-read subject leaves its record and state attached to the voice
- where: src/engine/voice/fade.ts:185 (unrecord)
- scenario: On a long-lived stateful voice without history, probe a subject so the reused setting points to its record and state, then drop it or fade it out instantly. If the voice receives no more probes, it still retains that record through `keepOn` and that state through `setting.state` indefinitely. The subject's record and state should be released when the voice forgets it.
- evidence: read
- severity: low
- size: line
- cause: subject teardown leaves the setting's last-read references intact
- confidence: sure

## Scheduling a fade before the first sync can retire a pending voice immediately
- where: src/engine/voice/fade.ts:440 (fadeAt)
- scenario: Before the first sync, cue a voice with `start: 500` and call `fade({ at: 100, over: 0 })`. `nowFor` substitutes the voice's start for the absent current frame, so the voice is already done at host sync 0 and a subsequent `rise()` cannot cancel the fade. The timed fade should stay scheduled until mix time 100, with the same cancellation behavior as an identical fade scheduled just after sync 0.
- evidence: read
- severity: medium
- size: function
- cause: timed fade compares its timestamp with a pending voice's start before the clock has a frame
- confidence: sure

## Successive replacements during sleep lose the first motion's initial velocity
- where: src/engine/voice/replaces.ts:49 (replace)
- scenario: Read `mix.inert` as true on a synced idle mix. Before syncing again, cue a tagged glide with an explicit nonzero velocity and then a second glide that replaces its tag on the same subject. Both cues start on the wake frame, but the first glide still has an infinite pending start while `replace` asks for its velocity. The first glide is taken out and the second starts without its velocity, unlike two cues made for the same frame on an awake mix.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/values/motion/easing/velocity.ts
- size: function
- cause: replacement evaluates the waking voice before its start is placed
- confidence: sure

## Reversing a backdated fade can jump in weight during fade-in
- where: src/engine/voice/fade.ts:417 (beginRise)
- scenario: Use a linear 1000 ms fade-in. Start fading out at 100 ms and reverse at 200 ms, creating a 100–200 ms pause in the fade-in. At 300 ms start a second fade with `fade({ at: 50, over: 1000 })` and reverse it at the same frame with a nonzero rise duration. Before the second rise the fade-in is held at 0.05. `stalled` merges the new pause into the old one by taking its later start, 100 ms, so immediately after the rise the fade-in factor doubles to 0.10 while the fade-out factor is unchanged.
- evidence: read
- severity: medium
- fix: src/engine/time/clock.ts
- size: function
- cause: the pause merge assumes fade starts arrive in time order
- confidence: sure

## A projected replacement inherits velocity from a subject whose fade already ended
- where: src/engine/voice/replaces.ts:49 (replace)
- scenario: On a taped mix, cue a tagged moving voice for two subjects, fade the first subject out over 100 ms, then cue a replacement glide for that subject after the ramp completes. Live playback has parted the subject, so the new glide inherits zero. Seek to before the ramp ends and project forward through the recorded replacement cue. The projected voice keeps the expired ramp in `parts` and never adds the subject to `parted`, so the velocity lookup still sees the former contributor as aiming at the subject and can lend its velocity to the replacement.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/values/motion/easing/velocity.ts
- size: function
- cause: replacement eligibility uses reach without checking projected ramp completion
- confidence: likely

## Dropping a subject can reset a motion now playing on a different mix
- where: src/engine/voice/drop.ts:124 (releaseIn)
- scenario: Cue a glide on a history-enabled mix, retire its voice, and sync so the old voice moves to the retained gone list. Reuse that glide on a second mix with the same channel and push the same subject there. Dropping the subject on the first mix walks the retained voice and releases the glide's current run. The second mix then loses the push and starts the subject again from the patch's initial state.
- evidence: read
- severity: medium
- size: line
- cause: release from a retained voice ignores the motion's current mix owner
- confidence: sure

## Files read

src/engine/voice/drop.ts
src/engine/voice/fade.ts
src/engine/voice/replaces.ts

<!-- done: 8 findings, files read: 3 -->
