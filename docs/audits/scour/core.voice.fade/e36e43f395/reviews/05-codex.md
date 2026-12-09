## A whole-voice fade blocks new subject fades
- where: src/engine/voice/fade.ts:49 (fadeVoice)
- scenario: Fade a voice on two subjects over 400 ms, then call its handle's fade with `{ subject: a, over: 0 }` during that ramp. Subject a keeps contributing until the whole fade ends. The handle contract says a should disappear immediately while b keeps fading. The test named “ignores a subject fade while the whole voice is fading” explicitly locks in the opposite behavior.
- evidence: read
- severity: medium
- fix: src/types/voice.ts, test/engine/voice/fade.test.ts (depending on intended contract)
- size: line
- cause: whole-voice fading guard on the subject branch
- confidence: sure

## Replacing an owner's last child retires the owner before the new child can join
- where: src/engine/voice/replaces.ts:68 (leave)
- scenario: Start a plain `mix.owns` owner with one tagged spring on a named subject. Cue a fresh spring on that subject with the same owner and `replaces` set to the tag. The cue validates the owner, then replaces its last child before adopting the new one. Retiring the old child recursively retires the now-empty owner, and the new child is subsequently adopted by that done owner. The owner should remain live across the handoff so its handle, lifetime, and future children still work.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/engine/voice/fade.ts
- size: function
- cause: old child removed before replacement adoption
- confidence: sure

## A scheduled fade can retire a pending voice before the mix reaches the fade time
- where: src/engine/voice/fade.ts:440 (fadeAt)
- scenario: Before the first sync, cue a voice with `start: 500` and call `fade({ at: 250, over: 0 })`. `nowFor` returns the pending voice's start, so the fade is treated as already due and the handle becomes done immediately. A mix first synced at 0 should keep the voice pending until mix time 250, when the scheduled fade can take it out before it starts.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pending voice start used as current mix time
- confidence: sure

## A replacement leaves quiet owned voices available to reappear
- where: src/engine/voice/replaces.ts:70 (leave)
- scenario: On a mix with history, let a tagged child with one named subject finish its passes and stay quiet while a sibling keeps its plain owner alive. Cue a fresh spring replacing the tag for that subject. The old child qualifies for replacement and the whole-voice branch calls `beginFade`, which ignores quiet voices. Seek the owner's clock back into the old child's passes and it contributes again. The replacement should remove the old child from the current branch at the replacement cue.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: replacement uses a fade that skips quiet children
- confidence: sure

## A completed backdated fade can still be reversed before the next sync
- where: src/engine/voice/fade.ts:292 (beginFade)
- scenario: At mix time 500, call `fade({ at: 300, over: 100 })` on a voice that started at 0. Its specified fade ended at 400, but the handle stays fading until another sync. An immediate `rise({ over: 100 })` then brings the voice back, even though the completed fade should have left a done handle.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: synchronous retirement tests duration without testing the elapsed ramp
- confidence: sure

## A drop retains the last probed subject's patch state
- where: src/engine/voice/drop.ts:101 (dropIn)
- scenario: With history disabled, probe a stateful long-lived voice and drop that subject after its last probe. Deleting its record from the subject store leaves the voice's `keepOn` pointing at the removed record and its setting still holding the last patch state. That state stays reachable through the idle voice until it is read again. A drop should release the discarded state even when nothing else is probed.
- evidence: read
- severity: low
- fix: src/engine/voice/fade.ts
- size: function
- cause: record deletion leaves the last setting references intact
- confidence: sure

## Fade options accept a deadline that cannot take effect
- where: src/engine/voice/fade.ts:51 (fadeVoice)
- scenario: `handle.fade({ over: 500, deadline: 100 })` typechecks and quietly runs the full 500 ms fade. The deadline is consulted only for fades at rest, so the option type should require `at: 'rest'` when accepting a deadline.
- evidence: read
- severity: low
- fix: src/types/voice.ts
- size: design
- cause: deadline is optional on every whole-voice fade variant
- confidence: sure

## Projecting through a replacement cue drops later pushes on the replacement patch
- where: src/engine/voice/replaces.ts:59 (replace)
- scenario: With taped history, cue a replacement spring for a moving subject, probe it, then push it at a later frame. Seek to before the replacement cue and project to after the push. Replay files the push in the projection's pending motion changes, but the installed loan sends the fold through `sampleThen` with a fresh run that has no pending changes. The projected subject follows the original stretch while live replay follows the pushed one.
- evidence: read
- severity: medium
- fix: src/engine/history/then.ts, src/engine/lanes/keys/moved.ts
- size: function
- cause: loan-based sampling bypasses replayed motion changes
- confidence: sure

## Files read

src/engine/voice/drop.ts
src/engine/voice/fade.ts
src/engine/voice/replaces.ts

<!-- done: 8 findings, files read: 3 -->
