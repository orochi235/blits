## A grouped replay sets the read phase on a detached predecessor mix
- where: src/engine/history/tape/tape.ts:164 (record)
- scenario: On a taped transport, use one Mix.call to create B and save its latest instance, then in a later frame probe B before a second Mix.call on A cues a voice on B. Seek back before both calls and replay them through sync. B is remade in the first call, but the second call applies its saved late phase to the old B object, so the cue on the new B is marked early and a read of the replayed frame can show a voice that was absent in the original frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replay uses captured mix identities for read phase
- confidence: sure

## A grouped replay loses the recorded wake time of a mix remade by an earlier call
- where: src/engine/history/tape/tape.ts:256 (inSleep)
- scenario: Make B on a shared taped transport in a Mix.call. In a later rested frame read B.inert, then use A.call to cue a timed voice on the latest B. Sync later to wake it. Seek back before B was made and replay both calls. The sleep wrapper looks up the original B, which the live stage skips, so the cue on the new B starts counting from the recorded call instead of the sync that woke it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: wake wrapper cannot resolve remade mix identities
- confidence: sure

## A grouped cue asks for an already recorded stagger answer again on replay
- where: src/engine/history/tape/onseek.ts:115 (recordCall)
- scenario: Cue a general voice with a stagger callback inside Mix.call, then probe a subject while the voice is playing. Change the value the stagger closure would return, seek back before the call, and replay past it. The callback creates a fresh voice with the same number and an empty journal, so the next probe asks for the new delay instead of using the original voice's recorded delay.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/engine/voice/stagger/delay.ts
- size: design
- cause: grouped replay restores voice numbers without restoring their stagger journals
- confidence: sure

## Replacing futures on a bounded tape without eviction notices leaks stamps
- where: src/engine/history/tape/tape.ts:203 (record)
- scenario: Use the bounded tape setup from test/taperate.test.ts's "releases evicted future stamps" test with a TapeMaker that does not support or forward onEvict. Repeatedly seek to the frame after the root call and replace the future. Each abandoned entry leaves a stamp in Stamps even though the tape holds only the root and latest entry. The oldest timestamp never moves and time stays within the history window, so the fallback pruning never runs.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/stamps.ts, src/types/history.ts
- size: design
- cause: fallback checks only for front eviction
- confidence: sure

## Files read

src/engine/history/tape/onseek.ts
src/engine/history/tape/stagger-branches.ts
src/engine/history/tape/tape.ts

<!-- done: 4 findings, files read: 3 -->
