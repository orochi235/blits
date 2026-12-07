## Adding a level can create a duplicate name after importing a padded name
- where: apps/playground/src/blits/edit.ts:93 (addLevel)
- scenario: Import a composition whose only level is named ` level 2 `. Load accepts it and preserves its padding. Add Level then creates `level 2`, even though nameFree and levelsOk treat the two names as duplicates. The resulting level list should pass the same uniqueness check as a rename or import.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/edit.ts
- size: line
- cause: generated names use untrimmed comparisons
- confidence: sure

## Export can suggest a Windows device filename
- where: apps/playground/src/blits/file.ts:11 (fileName)
- scenario: Export a composition titled `CON` or `COM1` on Windows. The suggested filename is `con.blits.json` or `com1.blits.json`, which Windows reserves even with the added extension. A browser has to repair the name or the save fails. Export should suggest an ordinary filename.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/file.ts
- size: function
- cause: slug generation permits reserved device names
- confidence: sure

## Deleting a group leaves other clips waiting on the deleted group's marks
- where: apps/playground/src/blits/groupEdits.ts:73 (deleteGroup)
- scenario: At the top level, wire a voice to start after a finite span named `intro`. Delete `intro`. Its children are promoted, but the dependent voice still has `start: { after: 'intro' }` in its anchor, so it waits for a mark that can no longer occur. Deleting a group should resolve or explicitly refuse edits that would leave its dependents stranded.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/groupEdits.ts, apps/playground/src/blits/anchor.ts
- size: function
- cause: deletion rewrites owner links only
- confidence: sure

## Sparse voice or group arrays make load throw
- where: apps/playground/src/blits/load.ts:260 (load)
- scenario: Call load directly with an otherwise valid composition and `voices: new Array(1)`, or with a hole left by deleting an element from its groups array. Array.every skips the hole, then groupsOk spreads the array and dereferences the resulting undefined as `x.id`. Load should return null for an invalid member list.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/load.ts
- size: function
- cause: array validation skips holes before a dense traversal
- confidence: sure

## Import refuses vector glide bounds that the compiler accepts
- where: apps/playground/src/blits/load.ts:86 (patch)
- scenario: Import a glide writing `offset` with `opts: { from: [0, 0], bounds: [[-100, -50], [100, 50]] }`. The patch compiler checks this exact pair-of-vectors shape and passes it to blits, but the loader requires every option array element to be a number and rejects the composition before it reaches the compiler.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/load.ts, apps/playground/src/blits/composition.ts
- size: function
- cause: generic option validator only accepts flat arrays
- confidence: sure

## Import lets a leftover patch field turn a group into a voice
- where: apps/playground/src/blits/load.ts:171 (group)
- scenario: Import a valid owner with an extra `patch: null` field left by an external editor. Load keeps the field and accepts the group. The cue builder dispatches on the presence of `patch` and sends the group through the voice compiler, which reads `p.kind` on null. The import should reject the conflicting field or preserve the item's group identity.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/load.ts, apps/playground/src/blits/cueGroups.ts
- size: function
- cause: load preserves fields used as downstream type discriminants
- confidence: sure

## Import lets extra span hints overwrite the child's cue fields
- where: apps/playground/src/blits/load.ts:107 (hints)
- scenario: Import a nonlooping voice under a span with voice `rate: 1` and `hints: { rate: 0 }`. The hints validator accepts the extra key, and cueAll copies the whole hints object onto the cue spec, overwriting the separately validated rate. Fields outside the supported hint names should never change the authored cue.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/load.ts, apps/playground/src/blits/cueGroups.ts
- size: function
- cause: open hint records are merged directly into cue specs
- confidence: sure

## Moving a clip into an owner can strand its sibling-scoped anchor
- where: apps/playground/src/blits/groupEdits.ts:98 (joinGroup)
- scenario: Two top-level voices are named `intro` and `follow`, and `follow` starts after `intro` by plain name. Move only `follow` into an owner. The edit retains the start anchor, but the query now looks among members of that owner and can no longer find `intro`. The edit should resolve or refuse the broken dependency.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/groupEdits.ts, apps/playground/src/blits/anchor.ts
- size: function
- cause: reparenting changes anchor scope without checking existing references
- confidence: sure

## Import accepts a reverse span that cannot play or be edited normally
- where: apps/playground/src/blits/load.ts:179 (group)
- scenario: Import an otherwise valid span with `rate: -1`. Load accepts it, the cue builder refuses the span and all its children, and setGroup rejects even a name edit while the imported rate remains negative. Import should apply the same forward-only constraint as the group editor.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/load.ts
- size: line
- cause: group validation applies the owner's rate range to spans
- confidence: sure

## Files read

apps/playground/src/blits/edit.ts
apps/playground/src/blits/file.ts
apps/playground/src/blits/groupEdits.ts
apps/playground/src/blits/keyed.ts
apps/playground/src/blits/load.ts

<!-- done: 9 findings, files read: 5 -->
