## Watched pose types erase callable data that the snapshot retains
- where: src/types/watch.ts:197 (Probed.pose), src/types/watch.ts:213 (Cloned)
- scenario: The watch test "copies the rest of a pose that holds what cannot be copied" probes into an output with an own function property and receives the original function in the recorded pose. On a mix whose output type includes that property, Cloned removes it, so a debugger cannot access the callable value through the declared snapshot type. The pose comment also omits the documented fallback of retaining values structuredClone refuses. The declaration should account for retained callable data without promising that prototype methods survive.
- evidence: read
- severity: low
- fix: src/types/watch.ts
- size: design
- cause: clone projection treats every callable as a stripped method
- confidence: sure

## Registry entries accept arbitrary subjects for mixes that expect a specific subject type
- where: src/types/watch.ts:42 (Watched)
- scenario: The debugging guide in site/src/live/guides/debugging.ts makes a mix over HTML elements whose labelOf reads el.dataset.name. A debugger can call watched().entries()[0]?.label(null) without narrowing the entry's subject type because its default is unknown. The entry forwards null to the callback and throws. Subject-taking operations on an erased registry entry should require a subject tied to that entry or a validated narrowing.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/watch.ts
- size: design
- cause: erased input type exposes unrestricted subject calls
- confidence: sure

## Float16Array snapshots are typed as never
- where: src/types/watch.ts:225 (Cloned)
- scenario: A typed-array channel as supported by the patch library's copy guide holds a Float16Array on a browser and TypeScript version that support it. The debugger copier resolves that brand to the native constructor and produces a Float16Array. The return type extracts the brand from a finite list that excludes Float16Array, so a watcher cannot even read the snapshot's length.
- evidence: read
- severity: low
- fix: src/types/watch.ts
- size: design
- cause: typed-array brand list omits a supported native view
- confidence: sure

## Mark range documentation omits marks already passed before a clock reversal
- where: src/types/watch.ts:105 (Watched.marks)
- scenario: Play through a voice mark, reverse the clock, and inspect a range containing the mark while the clock runs away from it. The mark is ahead of the current mix time, and the clock as it now runs cannot reach it. marksWithin still lists it using the host time when it was passed before the turn. The contract should describe that historical case so callers do not mistake each returned mark ahead of now for a future arrival.
- evidence: read
- severity: low
- fix: src/types/watch.ts
- size: line
- cause: reachability wording omits the historical fallback
- confidence: sure

## Files read

src/types/watch.ts

<!-- done: 4 findings, files read: 1 -->
