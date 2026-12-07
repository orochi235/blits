## Exported filenames can exceed the filesystem's filename limit
- where: apps/playground/src/blits/file.ts:5 (fileName)
- scenario: Paste a long title such as 100 Japanese characters and export it. The suggested name exceeds 300 UTF-8 bytes with the suffix, so on filesystems with a 255-byte component limit the browser must truncate or replace the requested name or the save fails. The exporter should produce a bounded stem that leaves room for the full `.blits.json` suffix.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unbounded title-derived filename stem
- confidence: likely

## Files with valid vector glide bounds cannot be reimported
- where: apps/playground/src/blits/load.ts:47 (option)
- scenario: A glide on offset with `opts: { from: [5, 5], bounds: [[0, 0], [10, 10]] }` passes the compiler's glide bounds check and can be exported. The loader requires every element of each option array to be a number, so it rejects both the exported file and the corresponding share link.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/composition.ts
- size: function
- cause: motion options omit vector bound pairs
- confidence: sure

## Sparse voice or group arrays make load throw
- where: apps/playground/src/blits/load.ts:260 (load)
- scenario: A direct caller passes an otherwise valid composition with `voices: new Array(1)` or `groups: new Array(1)`. The array's `every` skips the hole, then spreading in `groupsOk` turns the hole into undefined and reading its id throws. Invalid input should return null.
- evidence: read
- severity: low
- fix:
- size: function
- cause: array validation skips holes
- confidence: sure

## Moving a backward voice into a span leaves it unplayable
- where: apps/playground/src/blits/groupEdits.ts:12 (placedUnder)
- scenario: Set a keys voice's rate to -1, then choose a span as its owner. The edit clears the start and may shorten the loop, but it keeps the negative rate. Blits rejects children cued backward, so the voice vanishes from playback. Switching an owner holding the same voice to a span has the same result. The edit should refuse the incompatible move or convert the child to a forward rate as part of fitting it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: refitting omits the span child's rate restriction
- confidence: sure

## Imported groups with empty IDs cannot be selected as owners
- where: apps/playground/src/blits/load.ts:173 (group)
- scenario: Import a composition with a group whose id is the empty string. It loads and appears in the owner picker, but choosing it writes the same empty string as the mix option, which the panel converts to null. The loader should reject or remap IDs the editor reserves for no owner.
- evidence: read
- severity: low
- fix:
- size: line
- cause: loader accepts the owner picker's sentinel as an ID
- confidence: sure

## Keyframe color numbers silently wrap to a different color
- where: apps/playground/src/blits/load.ts:44 (delta)
- scenario: Import a keys patch containing a stop with `delta: { color: 16777216 }`, one past the maximum 24-bit RGB value. The loader accepts it as a finite number, then the bitwise RGB conversion uses its low 24 bits and renders black. Out-of-range or fractional packed RGB should be rejected consistently with the check for function patch output.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/spec.ts
- size: line
- cause: keyframe color validation checks finiteness only
- confidence: sure

## A voice-only field on an imported group makes the compiler treat it as a voice
- where: apps/playground/src/blits/load.ts:171 (group)
- scenario: Copy a voice in a composition file to make an owner, update its id and kind, and leave its old patch field in place. The group passes load, but the cue builder classifies by presence of patch and cues it as a voice. It never registers a group handle, so actual children are omitted with owner errors. The loader should reject or strip the conflicting discriminator.
- evidence: read
- severity: low
- fix:
- size: line
- cause: group validation allows the voice discriminator
- confidence: sure

## Files read
apps/playground/src/blits/edit.ts
apps/playground/src/blits/file.ts
apps/playground/src/blits/groupEdits.ts
apps/playground/src/blits/keyed.ts
apps/playground/src/blits/load.ts
<!-- done: 7 findings, files read: 5 -->
