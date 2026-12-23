## A replacement is refused at a backward owner's zero-time cue even when the child starts there
- where: src/engine/voice/cue.ts:70 (cue)
- scenario: After a sync, cue a backward owner at zero without an explicit seek, then cue a fresh glide on its clock at zero in the same frame. The ordinary glide starts immediately via the special case in startsAtCue. Give the same glide subjects and replaces and the earlier check rejects it because startsOn rejects equality on a backward clock. The replacement's documented start-at-cue condition is satisfied on this path.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replacement validation uses a different start predicate
- confidence: sure

## A span fit that throws on the second blend member leaves the first member playing
- where: src/engine/voice/cue.ts:111 (cue)
- scenario: Call mix.blend with two finite patches under a together span whose custom fit succeeds for one child and throws for two. The blend's preflight accepts both patches. The first cue commits its voice before the second cue reaches trialFit and throws. The failed blend call returns no handles, but its first member stays in the span and continues affecting the mix.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts, src/engine/time/span-plan.ts
- size: design
- cause: per-member commit precedes the full blend fit
- confidence: sure

## The every-frame queue retains retired owned voices after their final frame
- where: src/engine/voice/due.ts:36 (DueQueue.push)
- scenario: Let a finite child of an owner finish with a zero-length fade in a mix without history. During its final visit, beginFade schedules the child into the next every-frame batch before immediately retiring it. Frame cleanup releases the child's Ref and clears the batch just visited, but the next batch holds the child directly. If the host stops syncing after completion, the mix still retains the voice and its subject records until another queue visit or clear.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: every-frame entries bypass releasable references
- confidence: sure

## Files read

src/engine/voice/cue.ts
src/engine/voice/due.ts
src/engine/voice/ref.ts

<!-- done: 3 findings, files read: 3 -->
