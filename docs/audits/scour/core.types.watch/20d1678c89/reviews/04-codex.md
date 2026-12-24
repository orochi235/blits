## A watched pose advertises inherited getters that the snapshot omits
- where: src/types/watch.ts:245 (Cloned)
- scenario: Use the documented custom Channel.copy pattern for a Point class with own x and y fields and a prototype getter length that computes their magnitude. A typed watcher can call pose.point.length.toFixed(2). The mapped type preserves length as a number because it is a public non-function member, but clonePose delegates the class instance to structuredClone, which copies its own fields and omits the prototype getter. The watcher throws where the type should require it to account for an absent property.
- evidence: read
- severity: medium
- size: design
- cause: mapped type treats inherited data members as own snapshot fields
- confidence: sure

## Watched kinds can contain a synthesized vector kind
- where: src/types/watch.ts:67 (Watched.kinds)
- scenario: Use vec(3, scalar) with a custom numeric channel that omits its optional kind. The vector also has an undefined kind. The contract says the corresponding slot is undefined, but register synthesizes vec(3) from the channel axes. A debugger branching on undefined to decide whether a kind was explicitly declared gets the wrong answer under this contract.
- evidence: read
- severity: low
- size: line
- cause: property comment omits vector fallback
- confidence: sure

## A retained entry's watch and hold methods omit the closed-mix exception
- where: src/types/watch.ts:82 (Watched.watch), src/types/watch.ts:117 (Watched.hold)
- scenario: A debugger saves a registry entry for a selected mix. The host closes that mix before the debugger starts watching or takes a hold. Both calls throw via the entry's open check, as covered by watch.test.ts. The watch contract says it returns a stop function and the hold contract lists other reasons for throwing. Both should disclose that a retained entry can no longer start either operation after close.
- evidence: read
- severity: low
- size: line
- cause: method comments omit retained-entry lifecycle restriction
- confidence: sure

## Registry-added history loses its provenance across copies of blits
- where: src/types/watch.ts:144 (WatchedHistory.added)
- scenario: Load two copies of the same release on a page. Set watched().history, create a transport without explicit history using the first copy, then attach a listed mix using the second copy. The mix reports the registry's history settings but says added is false. A mix from the transport's own copy reports true for the same history because only that copy's WeakSet was marked.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/watch.ts
- size: design
- cause: shared registry with copy-local history provenance
- confidence: sure

## Files read

src/types/watch.ts

<!-- done: 4 findings, files read: 1 -->
