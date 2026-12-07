## An out-of-pass hit or mark makes an editor export impossible to reopen
- where: apps/playground/src/blits/load.ts:119 (marked)
- scenario: Add a mark or hit at 400 ms to a 400 ms keys voice, or shorten a voice's period to 400 ms after adding one there. The editor keeps the entry and exports the composition, but loading the file, shared link, or saved composition rejects the whole document. The document should reopen with the same field error the cue path can report, or the editor should prevent committing a document that cannot reopen.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pass limits enforced on import but not when authoring
- confidence: sure

## Adding a level can create a duplicate name that prevents reloading
- where: apps/playground/src/blits/edit.ts:91 (addLevel)
- scenario: Open a composition with one level named `" level 2 "`. Load accepts it. Add a level and the editor generates `"level 2"` because its name set compares raw strings. The next open or reload rejects the composition because levelsOk compares trimmed names. The generated name should follow the same uniqueness rule.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: untrimmed name lookup
- confidence: sure

## Joining a span leaves a backward-playing voice unable to cue
- where: apps/playground/src/blits/groupEdits.ts:12 (placedUnder)
- scenario: Set a finite keys voice to rate -1 and join it to a span, or switch the owner already holding it into a span. The edit adjusts its start and loop but keeps the negative rate. The engine's span child check then refuses it and the voice disappears. The grouping edit should refit the rate or refuse the move before stranding the voice.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: span refit omits the child rate constraint
- confidence: sure

## A loaded backward span silently drops unrelated edits
- where: apps/playground/src/blits/groupEdits.ts:115 (setGroup)
- scenario: Open a composition with a span at rate -1. The README allows it to load with a field error. Rename the span or correct a different field, and setGroup returns the original composition because the preexisting rate is still negative. Unrelated edits should commit while the rate error remains visible.
- evidence: read
- severity: low
- fix:
- size: line
- cause: rate guard rejects existing errors on unrelated edits
- confidence: sure

## Moving a blend into a group can leave the stored voices out of cue order
- where: apps/playground/src/blits/groupEdits.ts:97 (joinGroup)
- scenario: Start with voices in order A, X, B, where A and B share a blend and X is unrelated. Join A to an empty owner using its panel. joinGroup sorts while only A is under the owner, then the panel's syncBlend moves B under it without sorting again. The stored order stays A, X, B while rowsOf and the cue path use A, B, X. The stored order should match the resulting tree's cue order.
- evidence: read
- severity: low
- fix: apps/playground/src/app/VoiceColumn.tsx, apps/playground/src/blits/blend.ts
- size: function
- cause: sorting before synchronizing shared ownership
- confidence: sure

## Loader rejects supported bounds for a vector glide
- where: apps/playground/src/blits/load.ts:86 (patch)
- scenario: Open a composition whose offset glide has from [0,0], velocity [10,10], and bounds [[0,0],[20,20]]. The playground's spec builder validates each endpoint against the offset shape and forwards the pair to glide, but load rejects the nested array because option only accepts flat numeric arrays. The valid bounded glide should survive file and link import.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/composition.ts
- size: function
- cause: flat option validation for a pair of vectors
- confidence: sure

## An extra patch field on a group makes the loader accept a document that crashes compilation
- where: apps/playground/src/blits/load.ts:171 (group)
- scenario: Open JSON containing an otherwise valid owner group with an extra `"patch": null`, for example after hand-converting a voice to a group. load leaves the field intact. cueAll uses the presence of patch to dispatch to specOf, which reads the null patch's kind before its cue error handler. Loading should reject the conflicting field or preserve the group dispatch.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: unchecked field doubles as a runtime discriminant
- confidence: sure

## Sparse item arrays can throw or escape validation
- where: apps/playground/src/blits/load.ts:258 (load)
- scenario: Call load on an otherwise valid in-memory composition with voices set to Array(1), or levels set to Array(1). Array.every skips the hole. The first case throws in groupsOk when the spread turns the hole into undefined and the id lookup dereferences it. The second case is accepted and later throws when scopeOf constructs its Map from sparse entries. load should return null for either array.
- evidence: read
- severity: low
- fix:
- size: function
- cause: every skips missing array elements
- confidence: sure

## Files read

apps/playground/src/blits/edit.ts
apps/playground/src/blits/file.ts
apps/playground/src/blits/groupEdits.ts
apps/playground/src/blits/keyed.ts
apps/playground/src/blits/load.ts

<!-- done: 8 findings, files read: 5 -->
