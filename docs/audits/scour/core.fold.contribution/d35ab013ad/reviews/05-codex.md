## Probing the same subject twice can change a stepped voice's weight within one frame
- where: src/engine/fold/contribution.ts:138 (contribution)
- scenario: With lanes off, cue a patch that has a per-frame step and returns a constant non-rest delta. Give it a weight signal that returns 1 when setting.dt is positive and 0 otherwise. After an initial probe and a 16 ms advance, the first probe weighs it at 1 and advances held.stepped. A second probe at the same time weighs the cached delta at 0 because prime now subtracts the updated held.stepped. Both probes should use the frame's catch-up gap for this subject.
- evidence: read
- severity: medium
- fix: src/engine/fold/weigh.ts, src/engine/subject/subject.ts
- size: design
- cause: frame weight is recomputed from a step cursor already advanced by the first probe
- confidence: sure

## An out-of-bound role member can reorder other voices before its stagger expires
- where: src/engine/fold/contribution.ts:92 (contribution)
- scenario: Cue a bounded keys voice with a 100 ms subject stagger and no freeze before, then a standalone voice, then another voice in the first voice's role. Probe at 50 ms. Inside the bound the first voice returns null while waiting, so the role folds after the standalone voice. Outside the bound it returns the empty role member before checking elapsed, putting the role before the standalone voice. Noncommuting contributions such as fractional replacements give different poses even though the first voice has yet to start in both cases.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: bound fast path registers the role before checking clock visibility
- confidence: sure

## A keys delta loses a numeric __proto__ channel
- where: src/engine/fold/contribution.ts:265 (keyed)
- scenario: Extend the supported kit({ ['__proto__']: sum() }) case in test/probes.test.ts with a keys voice whose stop gives that channel a numeric delta. The first keyed read passes an empty ordinary object to readKeys. Its numeric write invokes the inherited __proto__ setter, which ignores the value, so the fold reads an inherited object instead of the numeric delta. The channel should contribute the stop's value.
- evidence: read
- severity: low
- fix: src/values/motion/patch.ts
- size: function
- cause: keys output uses inherited properties for channel storage
- confidence: sure

## A from-current base loses the previous numeric __proto__ value
- where: src/engine/fold/contribution.ts:517 (baseFor)
- scenario: Use the supported kit({ ['__proto__']: sum() }) with a function patch returning an own numeric __proto__ field, probe it, then cue a from-current keys voice for that channel. baseFor reads the previous number but assignment to its ordinary object invokes the inherited setter and drops the number. Even with keys output storage fixed, the takeover would read Object.prototype as its starting value instead of the previous number.
- evidence: read
- severity: low
- fix: src/engine/fold/contribution.ts
- size: line
- cause: retarget bases write channel keys through inherited setters
- confidence: sure

## Turning reduced motion off can run fixed steps for time already stepped
- where: src/engine/fold/contribution.ts:177 (contribution)
- scenario: Set stepMs to 16 and use a live reduce callback. Probe a stepped voice at 0 and 16 ms, enable reduced motion and probe at 32 and 48 ms, then disable it and probe at 64 ms. The reduced-motion calls advance held.stepped to 48 but leave held.ticks at 1. The final probe invokes fixed steps stamped 32, 48 and 64, so a patch that sends an event on each step sends twice at 32 and 48. Only the interval since the last advance should be due.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: per-frame stepping does not advance the fixed-step cursor
- confidence: sure

## The Setting.elapsed documentation describes a different time from what fixed steps receive
- where: src/engine/fold/contribution.ts:414 (tick)
- scenario: Catch up a looping 100 ms patch with stepMs 25 at 125 ms. The first fixed callback sees elapsed 25, while Setting.elapsed's documentation says it sees the sample's elapsed 125. test/catchup.test.ts explicitly requires the interval-end behavior, so a callback author following the type documentation gets the wrong behavior model.
- evidence: read
- severity: low
- fix: src/types/patch.ts
- size: line
- cause: the elapsed contract still describes frame-wide timing
- confidence: sure

## Blank poses move a __proto__ channel ahead of earlier kit channels
- where: src/engine/fold/blank.ts:29 (blanks)
- scenario: Create a kit with gain followed by an explicitly defined ['__proto__'] numeric channel, the same kind of channel exercised by test/probes.test.ts. Object.keys(mix.pose()) returns ['__proto__', 'gain'] because the safe data property is created before the assignment loop. The blank pose should enumerate its channels in kit order, as blanks documents.
- evidence: read
- severity: low
- fix: src/engine/fold/blank.ts
- size: line
- cause: the special data property is inserted before its turn
- confidence: sure

## Files read

src/engine/fold/blank.ts
src/engine/fold/contribution.ts
src/engine/fold/weigh.ts

<!-- done: 7 findings, files read: 3 -->
