## A lane can mark an unfinished staggered fade as fully opaque
- where: src/engine/lanes/lane.ts:293 (Lane.latestSince)
- scenario: A keys voice reaches two subjects 25 ms apart and fades in over 100 ms with `ease: { linear: [0, 1, 0.5, 0.5, 1] }`. Once both subjects have been probed and their fade progress is 0.25 and 0.5, the lane's latest start has eased weight 1, so its flat-fade check gives both subjects weight 1. The earlier subject's weight should be 0.5, as on the general path. The cached start bounds raw fade progress, but that ordering does not carry through the easing curve.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/fill.ts, src/engine/time/clock.ts
- size: function
- cause: eased weight used as a completion test
- confidence: sure

## Removing a collected subject can clear a recycled motion number's live mapping
- where: src/engine/lanes/lane.ts:435 (Lane.remove)
- scenario: In a multi-subject tween lane, an object subject is collected and its motion registry releases its number before the mix registry releases its position. A new subject receives that motion number and `Lane.numbered` maps it to the new position. When the mix registry later removes the old position, `remove` clears the mapping unconditionally. If another subject occupies the last row, swap removal does not repair the new subject's mapping. A subsequent retarget of the new subject misses `stretchChanged`'s lookup, so the lane can reconstruct its last bare sample from the changed stretch instead of preserving the sample it gave.
- evidence: read
- severity: low
- fix:
- size: line
- cause: recycled motion number cleared without checking ownership
- confidence: sure

## An in-fill callback can read a weight from one probe too far back
- where: src/engine/lanes/lane.ts:103 (keepProbed)
- scenario: Probe a subject on two successive fills while a later keys voice's fade rises from 0.25 to 0.5. On the next fill, an earlier stateless function voice calls the keys handle's `weightOf(subject)` in its patch. The fill counter has already advanced, so `reported` reads `Row.PROBED`, but the later voice has yet to run `keepProbed` for this subject. The callback gets 0.25 instead of the last probed weight, 0.5.
- evidence: read
- severity: medium
- fix: src/engine/lanes/lanevoices.ts, src/engine/lanes/crowd/rows.ts
- size: design
- cause: probe weight snapshot updated lazily after the reporting epoch advances
- confidence: sure

## Files read

src/engine/lanes/lane.ts

<!-- done: 3 findings, files read: 1 -->
