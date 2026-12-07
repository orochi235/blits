## Roles inherited from Object.prototype are mistaken for declared blends
- where: apps/playground/src/blits/blend.ts:36 (blendOf)
- scenario: With a real blend on another role, add ordinary cues under the role `constructor` or `toString`. Looking up that role returns an inherited function as its blend expression. Editing a cue through `withVoice` then copies its shared fields onto the other cues in that role, even though the role was never blended.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: inherited blend lookup
- confidence: sure

## Setting a blend on the __proto__ role silently loses the declaration
- where: apps/playground/src/blits/blend.ts:81 (setBlend)
- scenario: Give two cues the role `__proto__` and turn on blending with a signal. Assigning the expression changes the temporary object's prototype, so `syncBlend` drops the declaration when it enumerates own entries. The role should retain its blend signal.
- evidence: read
- severity: low
- fix:
- size: line
- cause: prototype setter on role assignment
- confidence: sure

## Saved compositions with supported easing values fail to reopen
- where: apps/playground/src/blits/load.ts:39 (easing)
- scenario: Save a keyframe patch whose ease is `easeInQuad`, a named curve the timeline adapter can write. Export and share serialize it intact, but both import paths reject the composition. The same round trip fails for serializable blits curves such as `{ "steps": 4, "jump": "both" }` and `{ "linear": [0, 1] }`.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: incomplete easing validation
- confidence: sure

## Unknown rule keys can throw instead of making load return null
- where: apps/playground/src/blits/load.ts:236 (rules)
- scenario: Pass an otherwise valid composition parsed from JSON with `"rules": {"__proto__": {}}` to `load`. The lookup returns the inherited prototype object, and the optional call throws a TypeError when it tries to invoke it. An unknown channel key should make `load` return null.
- evidence: read
- severity: low
- fix:
- size: line
- cause: inherited validator lookup
- confidence: sure

## Group cycles through an empty ID pass the import tree check
- where: apps/playground/src/blits/load.ts:187 (groupsOk)
- scenario: Import an owner group with `id: ""` and `owner: ""`. Both fields pass shape validation and the parent exists, but `treeFault` treats the empty owner as the end of the chain. The group passes import and disappears from `rowsOf`, which files it under its own ID and emits only from the root.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/groups.ts
- size: line
- cause: empty group ID treated as absent during cycle detection
- confidence: sure

## A mark wire can create an anchor the destination cannot resolve
- where: apps/playground/src/blits/wire.ts:75 (placed)
- scenario: Let one root cue already wait on the announced unscored mark Beat, so Beat is visible in the timing diagram. Drag Beat's port onto the start of a different cue inside an owner. The drag succeeds and replaces that cue's fixed start with `{ with: "Beat" }`. Blits only considers announced marks for a plain-name anchor at the root and on the asker's score, so the new anchor has no start answer. The wire should resolve the selected mark or leave the start in place. A root cue on a different score has the same failure.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timing.ts
- size: function
- cause: mark source loses scope and skips compatibility checks
- confidence: sure

## Wiring two members of one blend makes the shared placement depend on itself
- where: apps/playground/src/blits/wire.ts:79 (placed)
- scenario: With a running two-member blend, drag member A's end onto member B's start. The wire passes the sibling check and `withVoice` copies B's anchor back to A. A now also waits after A, which blits excludes from A's own lookup, so there is no end answer to place the blend. The drag should leave the shared start in place.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: anchor validation ignores blend-wide propagation
- confidence: sure

## Files read

apps/playground/src/blits/blend.ts
apps/playground/src/blits/composition.ts
apps/playground/src/blits/file.ts
apps/playground/src/blits/load.ts
apps/playground/src/blits/wire.ts

<!-- done: 7 findings, files read: 5 -->
