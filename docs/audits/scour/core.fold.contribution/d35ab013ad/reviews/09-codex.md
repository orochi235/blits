## A nested probe can cancel the outer step's replay suppression
- where: src/engine/fold/contribution.ts:556 (tick)
- scenario: Seek back to a recorded frame that reconstructs fixed steps whose events were already sent. In one of those steps, probe a different subject that also needs to step, then call setting.send. The inner step restores heldTo to sentTo, replacing the outer step's Infinity cutoff. If the restored step's newly mapped timestamp is after sentTo, its already-delivered event is queued again. Likewise, an outer fresh catch-up step with a timestamp at or before sentTo can lose its first event when the inner step replaces its negative-Infinity cutoff. The outer cutoff should survive either nested read. The variable-step finally block at line 237 has the same problem.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: nested steps restore the global cutoff instead of the enclosing cutoff
- confidence: sure

## A failed state initializer can leave a rebuild marked complete
- where: src/engine/fold/contribution.ts:41 (rebuild)
- scenario: Probe a stateful patch, seek its handle in rebuild mode, and probe while the patch's state initializer temporarily throws. After the initializer can succeed again, retry the probe. The rebuild generation was already copied onto the record before the throw. For a seek that leaves the subject's origin unchanged, neither rebuild condition now holds, so the retry advances the old state instead of initializing fresh state for the seek.
- evidence: read
- severity: medium
- fix: same file
- size: line
- cause: rebuild generation published before initialization
- confidence: sure

## A bounded member can move its role ahead of an intervening voice before its stagger ends
- where: src/engine/fold/contribution.ts:97 (contribution)
- scenario: Cue a bounded stateless member of a role with a subject stagger and no backwards fill, then a non-role voice, then a second member of the role. While the first member is still waiting for that subject, put the subject outside its bound. The early return supplies an empty contribution, so the fold places the role at the waiting member's position, ahead of the non-role voice. Inside the bound, the waiting member returns null and the role folds at the second member's position. Channels whose layering depends on order can show different poses even though the waiting member contributes nothing in either case.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: bound shortcut bypasses the visibility check for role membership
- confidence: sure

## Files read

src/engine/fold/contribution.ts
src/engine/fold/step-sends.ts

<!-- done: 3 findings, files read: 2 -->
