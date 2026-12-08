## A nested span's child priority overwrites its own fit priority

- where: apps/playground/src/blits/cueGroups.ts:191 (cueAll)
- scenario: Give a nested span a 500 ms budget, strong fit priority, weak child priority, and an empty custom fit. Put a 1,000 ms weak voice in it. The child hint overwrites the fit priority before calling mix.span, so the inner span lets the voice run over budget where its strong priority should make it spill the voice.
- evidence: read
- severity: medium
- fix: src/types/voice.ts, src/engine/time/spans.ts
- size: design
- cause: one spec field serves two independently editable priorities
- confidence: sure

## Unblending can introduce an anchor cycle by changing cue order

- where: apps/playground/src/blits/blend.ts:139 (setBlend), apps/playground/src/blits/blend.ts:153 (withVoice)
- scenario: Store voices in order A, C, B, D. A and B are blended and both start with D. Tag B and C alike, and make D start with the last voice with that tag. The blended cue order is A, B, C, D, so D starts with C. Clear the blend or move B out of its role to restore A, C, B, D. D now waits on B, which waits on D. These edit paths bypass the cycle check when removing the blend or leaving it for an ordinary role.
- evidence: read
- severity: medium
- size: function
- cause: cycle validation only runs when the destination is blended
- confidence: sure

## A member-specific mixer rejection leaves the other omitted blend members unmarked

- where: apps/playground/src/blits/cueGroups.ts:257 (cueAll)
- scenario: Load a blend whose members A and B share a start anchor naming B. The mixer's preflight rejects B's self-wait with a member index and cues neither member. The catch reports only B, so the timing graph still treats A as an available target for a third voice anchored to A. Report the dropped companions as well, as the earlier validation branch does.
- evidence: read
- severity: medium
- size: line
- cause: indexed rejection reports only the member that triggered it
- confidence: sure

## Activating a blend can silence every member under a default span

- where: apps/playground/src/blits/blend.ts:112 (blendActivationFault), apps/playground/src/blits/blend.ts:129 (setBlend)
- scenario: Put two finite voices of one role under a new span with its default queue order, then click the role's blend button. Both voices play before the edit. Activation succeeds, but mix.blend refuses the span's order and both voices disappear. The button should report the incompatible order and leave the playing role intact.
- evidence: read
- severity: medium
- size: function
- cause: activation omits the owning span's required together order
- confidence: sure

## Moving members into a shared owner can strand other voices' anchors

- where: apps/playground/src/blits/blend.ts:138 (setBlend), apps/playground/src/blits/blend.ts:151 (withVoice)
- scenario: Give A and B the same role under different plain owners. Under B's owner, give C a shorthand start anchor naming B. Activating the blend from the role with A first copies A's owner to B. C stays under the old owner and no longer finds B. The same loss occurs when B joins A's existing blend. Ordinary group moves check for this loss before accepting the edit.
- evidence: read
- severity: medium
- size: function
- cause: shared owner changes skip lost-anchor validation
- confidence: sure

## An omitted voice can block a wire to the last announcement

- where: apps/playground/src/blits/wire.ts:79 (queryForMark)
- scenario: Announce beat at 100 and 500 ms. Give a voice named beat a patch expression with a compile error, and expose the last announcement through an existing explicit last-resolver timing query. Drag that mark to another voice's start. The mixer has no cued voice named beat, so a default name query can select the 500 ms announcement. The wire rejects the drop because matchingItems still includes the omitted voice.
- evidence: read
- severity: low
- fix: apps/playground/src/app/BothPanel.tsx
- size: function
- cause: mark queries count authored items missing from the mix
- confidence: sure

## Files read

apps/playground/src/blits/blend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/fit.ts
apps/playground/src/blits/same.ts
apps/playground/src/blits/wire.ts

<!-- done: 6 findings, files read: 5 -->
