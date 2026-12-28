## The open-hold documentation overlooks marks fixed by a fade
- where: src/types/mix.ts:335 (Mix.arc)
- scenario: Cue an arc with a finite enter and exit and an open hold. Once the active part is showing, fade it over 100 ms without calling release. The documented open-hold rule says out and end are unknown until release, but arcMark gives out at the fade start and end at its finish. A host scheduling against these marks can use the fade itself, as the exit documentation already implies for out.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the open-hold rule omits fade
- confidence: sure

## A stored column map can still pass a nullable channel to pull
- where: src/types/mix.ts:221 (Columns and Mix.pull)
- scenario: Use a pose with x: number and label: number | null and cue a patch that sets label to null. Store { x: new Float64Array(1), label: new Float64Array(1) } in a variable and pass it to pull. Structural assignment accepts it because x matches and Columns omits label entirely. The engine enumerates both buffers and writeValue throws on null. The type should refuse the known nullable column even when the map is assembled before the call.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: omitted properties only trigger excess-property checks on fresh literals
- confidence: sure

## Columns accepts channels that alternate between a number and a vector
- where: src/types/mix.ts:225 (Columns)
- scenario: Give a pose an optional position channel of type number | [number, number] and use last<number | [number, number]>() so a patch can return a horizontal position for one subject and a pair for another. Both are valid in probe. Columns permits position, but pull assigns this channel one slot per subject and throws as soon as it reads the pair. Increasing the output buffer does not change the layout. The type should exclude channels that cannot have one fixed row format.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: scalar and vector values are tested as one union
- confidence: sure

## A paused mix without a grid returns the input timestamp from next
- where: src/types/mix.ts:419 (Mix.next)
- scenario: Sync an ungridded mix, set its rate to zero and call next with the current host timestamp. The documentation includes pause among the cases returning Infinity, but nextStepAt returns the input timestamp before checking the clock. A frame-loop author relying on the pause promise schedules more work immediately. The pause rule needs to specify that it applies when waiting for a grid boundary.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the pause rule omits the grid prerequisite
- confidence: sure

## Shortening history leaves discarded frame times available to late reads
- where: src/types/mix.ts:409 (Mix.historyMs)
- scenario: Use history with catchUp: 'frames', probe a stateful subject at 0, sync at 100, 200 and 300 without probing it, then lower historyMs to 50 and probe at 300. The horizon immediately rules out 100 and 200, but framesBetween still hands them to the patch as separate steps. The setter changes the floor without pruning frames, so a patch that counts steps observes the discarded times. Raising historyMs again before another sync can keep those frame times in the buffer even though they remain outside the logical horizon.
- evidence: read
- severity: medium
- fix: src/engine/fold/catch-up.ts, src/engine/time/transport/transport.ts
- size: function
- cause: catch-up reads the physical frame buffer without the new history floor
- confidence: sure

## The step interval documentation omits the behavior of frame catch-up
- where: src/types/mix.ts:60 (MixOptions.stepMs)
- scenario: With history and catchUp: 'frames', probe a stateful patch before and after skipping two subject reads while continuing to sync. With no stepMs, contribution calls step for each retained frame, although this option's documentation says the callback runs once by the gap. With stepMs: 10 and maxDt: 20, three retained 20 ms gaps can produce six 10 ms steps in that one probe because tick applies the cap separately to each retained frame. Document both the separate calls and the scope of the cap so callers can predict state and callback counts.
- evidence: read
- severity: low
- fix:
- size: line
- cause: stepMs describes the default catch-up path only
- confidence: sure

## Files read

src/types/arc.ts
src/types/mix.ts

<!-- done: 6 findings, files read: 2 -->
