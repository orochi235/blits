## Replaying a grouped place call can return the index of a later placement
- where: src/engine/history/seek/places.ts:135 (Places.place)
- scenario: In a tape-backed mix, place a subject in a recorded Mix.call, drop it on a later frame, and place it again in another recorded Mix.call while the drop is still kept. Seek back before both placements and then forward through the first call. Places.back inserted the two reservations in reverse order, so ordinary place claims the second index first. The first callback receives a different index from the one it originally received, and any finder or position write using it targets the wrong row.
- evidence: read
- severity: medium
- size: function
- cause: reservation lookup takes the newest matching placement
- confidence: sure

## Replaying a placement after a replacement plot can expose unwritten coordinates
- where: src/engine/history/seek/places.ts:161 (Places.replayPlace)
- scenario: With a tape, place a subject after the first sync at index 1. Later replace the plot with one subject and an xy array containing a spare finite pair. Seek back before the place call and then replay it. The replacement plot erased the reservation, so replayPlace grows n directly and never marks index 1 unpositioned. An around signal reads the spare pair for the subject even though the host supplied no position for it.
- evidence: read
- severity: medium
- size: function
- cause: replay appends an index without the normal position initialization
- confidence: sure

## A second projected drop can resurrect the subject at the first drop's stage
- where: src/engine/history/seek/store.ts:164 (Along.delete)
- scenario: Probe a subject on a long-lived stateful voice, then record two drops of that subject on separate frames and seek back before both. Project through both drops with stops at their frames. The second delete advances the shared entry's at past the first tombstone without saving that tombstone. During the projection's later warmup, reading the first drop stage for the subject falls into behind and carries the earlier voice record back in. That stage can step a record the first drop removed instead of initializing it afresh.
- evidence: read
- severity: medium
- size: function
- cause: advancing a tombstone discards the earlier deletion interval
- confidence: sure

## Callable subjects stay strongly held after the host releases them
- where: src/engine/history/seek/store.ts:27 (Store.set)
- scenario: Use a mix typed with object subjects and place transient callback functions as subjects, then discard the host's references. A function is assignable to object and is a valid weak key, but Store puts it in the strong map and Places skips registering its index for collection. Continued placements grow the map and allocate new indices instead of letting the old callback keys and their indices go.
- evidence: read
- severity: low
- fix: src/engine/history/seek/places.ts
- size: function
- cause: weak-key classification excludes functions
- confidence: sure

## Projecting a recorded placement can assign two subjects the same index
- where: src/engine/history/seek/places.ts:183 (Places.withPlace)
- scenario: Place a at index 0 in a recorded frame, then replace the plot with just b at index 0, following the sequence in test/engine/time/place.test.ts. Seek back before the place call and project forward through it. The projection gives a and b index 0, so around weighs both at b's coordinates. A live forward seek through the same call detects the occupied index and allocates a separate index for a.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts
- size: design
- cause: projected placement bypasses the replay allocator's collision check
- confidence: sure

## Files read

src/engine/history/seek/masked.ts
src/engine/history/seek/places.ts
src/engine/history/seek/store.ts

<!-- done: 5 findings, files read: 3 -->
