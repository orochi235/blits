## The default clone check accepts state whose class methods disappear
- where: src/testing.ts:203 (checkPatch)
- scenario: A patch keeps a Counter instance in state and calls its increment method in step. With no custom clone, checkPatch sees structuredClone succeed on the instance's enumerable data and reports no problem. A history read that uses the resulting plain object cannot run that step. The checker should flag loss of the state required by the patch.
- evidence: read
- severity: medium
- fix: src/testing/deep.ts
- size: function
- cause: cloneability checked without checking what the clone preserves
- confidence: sure

## Serialization checks can pass when unpack loses private state
- where: src/testing.ts:265 (checkPack)
- scenario: A counter stores its count in a private field, supplies a faithful custom clone, and packs the count as a number. An unpack implementation accidentally constructs a counter with its default count of zero. Both counters have the same prototype and no own properties, so the round-trip check passes even after step has advanced the count. Repacking the restored counter would expose the loss.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: comparison ignores private state even when a serialized representation is available
- confidence: sure

## A nondeterministic step can hide its result in keep
- where: src/testing.ts:196 (checkPatch)
- scenario: A step adds a random draw to an accumulator from setting.keep while at returns a constant channel value. Both runs leave the same explicit state and return identical deltas, so the checker passes a step that leaves different per-voice data from identical starts.
- evidence: read
- severity: medium
- fix: same file
- size: design
- cause: step determinism compares explicit state only
- confidence: sure

## Motion checking misses subject-specific values incompatible with the kit
- where: src/testing.ts:165 (sample)
- scenario: A spring's from and to callbacks return a two-component vector for the subject being checked, but the supplied kit uses a quaternion channel. The preliminary channel check has no subject slots or static return kind to inspect, and the scratch run has no quaternion space configured, so checkPatch passes. A cued mix applies that space and throws when the subject is first sampled.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: scratch motion omits the channel configuration used when cueing
- confidence: sure

## Keyframe checking skips the supplied mix kit's interpolator
- where: src/testing.ts:162 (sample)
- scenario: A keys patch supplies two numeric stops and no patch kit or lerp override. Its check receives a kit with a custom channel lerp that throws between those stops. The standalone at interpolates the numbers itself, so the check passes while an actual mix using that kit throws midway.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: standalone sampling does not use the supplied kit
- confidence: sure

## Round-trip checking can miss an unpack that leaks shared state
- where: src/testing.ts:264 (checkPack)
- scenario: A patch packs a fresh counter with value zero, but its unpack returns one cached mutable counter with that value for every record. The one restored counter compares equal to the original. Restoring two subjects makes their next steps change the same counter. The checker should verify that independent restores produce independent state.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: only one restored state is inspected
- confidence: sure

## View snapshots and comparisons lose backing-buffer relationships
- where: src/testing/deep.ts:16 (copyView)
- scenario: State has a Uint8Array and a DataView over the same ordinary buffer so a write through one can be read through the other. A custom clone copies each view to its own separate buffer. Equal compares only each view's exposed bytes, and sharedIn finds no alias with the original, so checkPatch accepts a clone whose views no longer communicate.
- evidence: read
- severity: medium
- fix: same file
- size: design
- cause: view copies and equality omit the backing buffer graph
- confidence: sure

## Changes to ordinary own properties of typed arrays are invisible
- where: src/testing/deep.ts:29 (keysOf)
- scenario: A subject holds a typed array with a label attached using Object.assign. Its patch changes that label without touching the elements. The subject check passes because the snapshot and comparison ignore the custom property. A custom state clone dropping such a property can pass for the same reason.
- evidence: read
- severity: low
- fix: same file
- size: function
- cause: view property filtering discards metadata with the numeric indices
- confidence: sure

## Foreign-realm collections are treated as empty property bags
- where: src/testing/deep.ts:45 (shellOf)
- scenario: A subject contains a Map from another window or a Node VM context, as in the existing cross-realm view test's setup. A patch updates one of the map's entries. The map fails the local instanceof test, its entries are missing from the snapshot, and equality inspects only the prototype and own properties, so checkPatch misses the mutation.
- evidence: read
- severity: low
- fix: same file
- size: design
- cause: collection detection depends on local constructors
- confidence: sure

## A custom clone can mutate private state before it is captured for comparison
- where: src/testing.ts:236 (checkClone)
- scenario: A state class stores a count privately and packs it as a number. A custom clone accidentally increments the source count before copying it into a new instance. The structural checks see unchanged public state, and the packed comparison reads the source only after its increment, so checkPatch passes a clone that advances live state.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: packed baseline captured after the clone callback
- confidence: sure

## The checker rewinds elapsed time immediately after stepping forward
- where: src/testing.ts:173 (checkPatch)
- scenario: A forward patch records the last step's elapsed time in its state and throws if asked to read that state at an earlier elapsed time. With the default steps, checkPatch advances state through roughly 500 ms and then reads it at elapsed 0, reporting an at failure. An ordinary forward fixed-step sample reads at or after its last step's elapsed time. The checker should make the state and elapsed time agree for each sampled phase.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: phase sweep restarts elapsed time while retaining stepped state
- confidence: sure

## Files read

src/testing.ts
src/testing/deep.ts

<!-- done: 11 findings, files read: 2 -->
