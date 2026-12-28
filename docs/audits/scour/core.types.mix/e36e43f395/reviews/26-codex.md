## An open hold repeats a finite active patch by default

- where: src/types/arc.ts:86 (ArcSpec.hold)
- scenario: Give an arc a 100 ms active patch that maps phase to opacity, set hold to 'open', and omit loop. At 150 ms the opacity is halfway through another pass. The option docs attribute implicit looping to a numeric hold and only say that an open hold plays until release, leaving a reader to apply VoiceSpec.loop's default of one pass and expect the final opacity to hold. cueArc enables looping for either explicit hold form. The hold documentation should cover both.
- evidence: read
- severity: low
- fix:
- size: line
- cause: implicit looping is documented for only one hold form
- confidence: sure

## A mix with only nullable channels still accepts their pull columns

- where: src/types/mix.ts:221 (Columns)
- scenario: Take the nullable replacement mix in test/engine/fold/channels.test.ts, whose sole channel is x?: number | null and whose patch returns x: null. After sync(0), call pull(['a'], { x: new Float64Array(1) }). Removing x leaves Columns as {}, so the object literal typechecks. The general pull path attempts to write null and throws. The decision that nullable channels have no pull column should be enforced at the call site even when the mix has no eligible keys.
- evidence: read
- severity: medium
- fix: test/strict-types.test.ts
- size: design
- cause: filtering out every key leaves an unrestricted empty object type
- confidence: sure

## The next-frame docs promise Infinity for an ordinary ungridded pause

- where: src/types/mix.ts:420 (Mix.next)
- scenario: Create a mix without a grid, sync it, set rate to 0, and ask next(100). The docs promise Infinity during a pause with or without a grid. nextStepAt returns 100 as soon as it sees neither grid line, before consulting the clock. A host using this method as documented to schedule its next frame requests an immediate frame instead of waiting. Document the ungridded scheduling behavior or make the implementation honor the stated pause behavior.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the pause guarantee includes the ungridded fast path
- confidence: sure

## Role-tag documentation also promises grouping that blend members bypass

- where: src/types/mix.ts:50 (MixOptions.roles)
- scenario: Set roles to ['locomotion'], tag a regular cue and the members of a blend 'locomotion', and use the same channel for both. The role-tag docs say the tagged voices fold together as alternatives. Blend cues bypass the tag-to-role conversion and fold under their private blend key, so the regular cue and the blend can both contribute at full weight. A probe of role 'locomotion' also excludes the blend. Document the blend exception so callers can choose the correct cues.
- evidence: read
- severity: low
- fix:
- size: line
- cause: public tag-to-role rule omits private blend roles
- confidence: sure

## The arc rate docs omit the history needed to reverse into a completed part

- where: src/types/arc.ts:58 (ArcSpec.rate)
- scenario: On a mix with no history, play a 100 ms enter into a long active hold with blend 0. After syncing to 200 ms, set the arc handle's rate to -1 as directed, and sync another 150 ms. The arc clock has returned to 50 ms, but settleArcs retired the enter after crossing 100 ms and it cannot show again. The documented way to reverse an arc needs to disclose that history is required to replay parts it has already left.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: reversal guidance omits the part retention condition
- confidence: sure

## Files read

src/types/arc.ts
src/types/mix.ts

<!-- done: 5 findings, files read: 2 -->
