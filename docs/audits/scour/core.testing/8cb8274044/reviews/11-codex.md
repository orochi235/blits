## Warm-up frames skip at() and change what later steps and samples see
- where: src/testing.ts:230 (checkPatch run)
- scenario: A stateful patch's at() initializes a per-record cache through keep(), and step() retrieves that cache with a fallback initializer. In play, at() at time zero initializes it before the first step. The checker returns an empty delta on warm-up frames, so the fallback runs first and the checker can report a throw or exercise different state from play. A throw or stray write confined to the first pass can also go unreported.
- evidence: read
- severity: medium
- size: function
- cause: sampling flag also disables playback callbacks
- confidence: sure

## A stable empty packed object can disappear without a diagnostic
- where: src/testing.ts:478 (matchesPacked)
- scenario: A class has a private optional settings object. The pack hook returns that object directly, and the unpack hook mistakenly restores undefined where the original held an empty object. Public state compares equal. Both original encodings are empty objects, so the packed comparison iterates zero keys and accepts the repacked undefined even though the presence of settings was stable.
- evidence: read
- severity: medium
- size: function
- cause: stable plain object shape never checked
- confidence: sure

## Packed comparison can skip the second occurrence of an aliased object
- where: src/testing.ts:478 (matchesPacked)
- scenario: A pack hook exposes a private settings object under both primary and fallback. Both encodings have both keys and share the object. A faulty unpack restores distinct objects with the wrong value on primary and the right value on fallback. The stack checks fallback first and marks the original object visited. It skips primary and passes the round trip even though repacking exposes the wrong value.
- evidence: read
- severity: medium
- size: function
- cause: visits keyed solely by first encoding object
- confidence: sure

## Clone checks omit packed data for the initial state of a stepped patch
- where: src/testing.ts:388 (checkPatch)
- scenario: A patch starts with a class whose private counter is 7, sets the counter to 0 on its first step, and has a clone hook that always makes a fresh counter at 0. Its pack and unpack correctly round-trip the counter. The stepped clone passes, and the initial clone is compared without pack, so the checker misses the counter lost when copying a freshly created record.
- evidence: read
- severity: medium
- size: function
- cause: initial clone check disables packed comparison
- confidence: sure

## Debug registry history can change checkPatch results
- where: src/testing.ts:255 (checkPatch run)
- scenario: Set the watched registry's default history to a history with a store, then check a stateful patch with no pack or unpack. The checker's temporary mix inherits that store, so cue reports that serialization hooks are required. With the same patch and options in a process without that registry default, cue succeeds. The checker also emits registry add and drop notifications for each temporary mix.
- evidence: read
- severity: medium
- size: line
- cause: temporary mix participates in the global debug registry
- confidence: sure

## Clone validation passes undefined for a stateful keys patch
- where: src/testing.ts:286 (checkPatch run)
- scenario: Spread a keys patch into a typed patch with state() returning a counter object and clone() copying its counter. The checker plays the keyframes in the sampling runs, but the separate clone run never probes, and the harness never captures the actual record's state for keyed patches. It passes undefined to clone(), so a valid clone that reads the counter is reported as throwing. The checker should pass the state from a played record.
- evidence: read
- severity: medium
- size: function
- cause: preserving keyframe playback bypasses the callback and frame harness
- confidence: sure

## Clone checks can accept a bad second copy of the same state
- where: src/testing.ts:532 (checkClone)
- scenario: A clone hook alternates fresh copies between two branches, one preserving a public count and one dropping it to zero. On a non-stepped patch whose count starts at 7, the first branch is checked for equality and the second branch is checked only for sharing with the first copy. The checker returns no problem even though every other copy loses the count.
- evidence: read
- severity: medium
- size: function
- cause: repeat clone tested only for sharing between outputs
- confidence: sure

## Files read

src/testing.ts

<!-- done: 7 findings, files read: 1 -->
