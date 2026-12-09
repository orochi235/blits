## Bound cues accept a target predicate that makes the cue throw
- where: src/engine/voice/bind.ts:10 (Binding.cue)
- scenario: Pass `{ patch, target: () => true }` to `bind(mix, subject).cue`. The call typechecks, but injecting the bound subject's `subjects` makes `checkCue` reject the two selectors. The bound cue type should refuse `target`.
- evidence: read
- severity: medium
- fix: src/engine/voice/bind.ts
- size: design
- cause: bound spec omits only one subject selector
- confidence: sure

## A wake listener can drop a binding while its new voice escapes the drop
- where: src/engine/voice/bind.ts:30 (bind's cue)
- scenario: Sync an empty mix, bind a subject, register `mix.onWake(() => binding.drop())`, and cue a looping patch through the binding. The mix dispatches the wake before returning its handle. The listener sees the live voice in `mix.voices()` but the binding has yet to register it, so the listener drops the subject and closes the binding while the voice keeps playing. Probing the subject again can show that voice.
- evidence: read
- severity: medium
- fix: src/engine/voice/bind.ts, src/engine/voice/cue.ts
- size: design
- cause: wake dispatch precedes binding ownership registration
- confidence: sure

## Replaying a blend cue leaves its members out of state sharing
- where: src/engine/voice/cue.ts:306 (recue)
- scenario: Cue a two-member blend with a signal that stores per-subject state. After both members retire, seek to a frame before the blend's cue, then replay through it on the live mix. Retirement emptied the blend's member list. Replay puts both voices back in the mix but leaves that list empty, so the signal's state is not copied to the other member. Changing which member reads first can restart the signal state.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: live cue replay does not rejoin the blend
- confidence: sure

## Replaying a backward owner's cue can strand its zero-start child
- where: src/engine/voice/cue.ts:287 (startsAtCue)
- scenario: With taped history, sync an active mix, cue `owns({ rate: -1 })` and immediately cue its child at start 0 with `seek: 50` on a 100 ms patch. The child starts live and has content to play while the owner runs backward. Seek the mix to before the two cues and replay through them. Parking increments the owner's `seeks` counter, so the replay rejects the same zero-start exception. The child stays pending as its owner's time decreases below 0.
- evidence: read
- severity: low
- fix: src/engine/voice/cue.ts, src/engine/voice/voice.ts
- size: function
- cause: lifetime invalidation counter used to detect a seek since the cue
- confidence: sure

## Seeking a child shifts the rewind boundary of its earlier rate change
- where: src/engine/voice/handle.ts:228 (VoiceHandle.seek)
- scenario: On a running owner, set a long-lived child's rate from 1 to 2 at owner time 20, then seek the child to position 100 at owner time 40. Seek the owner back so the next sync reads around owner time 30. The child rebase moved its anchor to 40 without preserving the clock it ran from 20 to 40. `unfit` now takes the rate-1 clock from before time 20 instead of the rate-2 clock that applied at 30.
- evidence: read
- severity: medium
- fix: src/engine/voice/handle.ts, src/engine/time/spans.ts
- size: function
- cause: seek rebase advances the clock anchor without saving the intervening rate segment
- confidence: sure

## Files read

src/engine/voice/bind.ts
src/engine/voice/cue.ts
src/engine/voice/due.ts
src/engine/voice/handle.ts

<!-- done: 5 findings, files read: 4 -->
