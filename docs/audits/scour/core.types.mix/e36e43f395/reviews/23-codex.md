## The arc fade documentation puts the exit handoff at the wrong boundary
- where: src/types/arc.ts:70 (ArcSpec.exit), src/types/arc.ts:88 (ArcHandle), src/types/mix.ts:315 (Mix.arc)
- scenario: Fade an arc at 260 ms while its exit is already blending in but is scheduled to start at 300 ms. The exit keeps playing and the arc's out mark moves to 260 ms. The docs say a fade before the exit skips it, or that an exit already in progress keeps its out boundary. A caller placing an exit cue by that rule gets a different mark and pose. The existing "keeps an exit it began to blend in" test exercises this sequence.
- evidence: read
- severity: medium
- fix: none outside the cited files
- size: function
- cause: exit blend onset and nominal exit start treated as one boundary
- confidence: sure

## An arc can run a narrow patch on the wrong subject type
- where: src/types/arc.ts:23 (ArcVoice)
- scenario: In a mix over Cat | Dog, give an arc part a Cat patch whose at reads subject.whiskers.length and subjects: [dog]. ArcVoice's Limited branch combines the bivariant Patch method with an independent readonly (Cat | Dog)[] so the call typechecks. Probing the dog runs the cat patch and throws. The ordinary cue overload ties the narrow patch to the subject list or a guard.
- evidence: read
- severity: medium
- fix: src/types/voice.ts, src/types/mix.ts
- size: design
- cause: bivariant patch and uncorrelated subject restriction
- confidence: sure

## Columns advertises nullable channels that pull cannot write
- where: src/types/mix.ts:203 (Columns)
- scenario: Declare a pose field x?: number | null, use last<number | null>(), and let a patch return { x: null } to explicitly clear the value. probe returns null. Columns accepts { x: new Float64Array(1) } because NonNullable removes null. pull then throws in writeValue on the same pose. Undefined is the missing-channel value that pull encodes as NaN. The type should preserve the distinction and exclude channels whose present values can be null.
- evidence: read
- severity: medium
- fix: none outside the cited file
- size: design
- cause: NonNullable erases a present channel value
- confidence: sure

## An arc part accepts a paging descriptor it cannot use
- where: src/types/arc.ts:30 (ArcFields)
- scenario: Move an ordinary stateless voice with an as descriptor into an arc's enter part on a mix with stored history. With a reviver, the part still stays in memory because it is an owner's child. Without a reviver, checkCue throws for the descriptor even though the part would never be revived. ArcFields should exclude as up front, as BlendSpec does for members that cannot page.
- evidence: read
- severity: low
- fix: src/engine/marks/arc-cue.ts
- size: design
- cause: arc inherits a standalone voice's paging descriptor
- confidence: sure

## Mix.next omits the detached-mix result
- where: src/types/mix.ts:388 (Mix.next)
- scenario: Drop a mix with no sampling grid from its transport and ask the still-held mix for next(t). The docs say it returns t without a grid, while nextFrameAt returns Infinity immediately for a dropped mix. A scheduler following the documented no-grid rule would expect another sample for a mix that receives no frames.
- evidence: read
- severity: low
- fix: none outside the cited file
- size: line
- cause: missing dropped state in the return contract
- confidence: sure

## Files read

src/types/arc.ts
src/types/mix.ts

<!-- done: 5 findings, files read: 2 -->
