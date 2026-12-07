## A role inherited from Object.prototype is treated as a blend
- where: apps/playground/src/blits/blend.ts:36 (blendOf)
- scenario: With an existing blend on another role, name an ordinary role `constructor`. Looking it up returns Object.prototype.constructor as its signal, so cueing routes that voice into blend compilation with no expression code. Only an explicitly configured role should be blended.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: inherited property lookup
- confidence: sure

## Setting a blend on the role __proto__ loses the blend
- where: apps/playground/src/blits/blend.ts:81 (setBlend)
- scenario: Blend voices whose role is `__proto__` for the first time. Assignment changes the temporary map's prototype and syncBlend drops the map because it has no own entries. The requested blend should be saved and cued.
- evidence: read
- severity: low
- fix:
- size: line
- cause: assignment invokes the prototype setter
- confidence: sure

## Blend validation rejects shared records whose keys are in a different order
- where: apps/playground/src/blits/blend.ts:46 (strayOf)
- scenario: Load a blend whose members both have 100 ms fade-in and 200 ms fade-out, with the two fade keys reversed in the second member. Cue validation reports different fades and rejects the blend even though the fade values agree.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: order-sensitive serialized equality
- confidence: sure

## Saved compositions using a named Penner ease cannot be reopened
- where: apps/playground/src/blits/load.ts:39 (easing)
- scenario: Pick a named curve such as `easeInQuad` in the curve picker and save or share the composition. The picker stores the Penner name, which blits plays, but the loader accepts only linear, CSS names, Béziers, and some steps objects. Reopening the exported file or link should preserve the selected curve.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the ease validator omits the picker's named curves
- confidence: sure

## Import rejects supported piecewise linear and jump-none or jump-both eases
- where: apps/playground/src/blits/load.ts:39 (easing)
- scenario: Save a composition authored with `{linear: [0, 0.2, 1]}` or `{steps: 4, jump: "both"}` as a patch ease. These data forms are part of blits' Easing type and serialize to JSON, but file and link import reject the entire composition instead of preserving the ease.
- evidence: read
- severity: low
- fix:
- size: function
- cause: incomplete validation of serializable Easing forms
- confidence: sure

## An empty group ID lets a group cycle through import
- where: apps/playground/src/blits/load.ts:187 (groupsOk)
- scenario: Import an owner with ID `""` and parent `"a"`, and owner `"a"` with parent `""`, plus a voice under either. Both owner links resolve, but treeFault stops when it reaches an empty parent ID. Load accepts the cycle and rowsOf cannot reach either group from the root, so the voice silently disappears instead of the invalid tree being rejected.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/groups.ts
- size: line
- cause: empty owner IDs stop the cycle traversal
- confidence: sure

## An unknown rules channel can make load throw instead of returning null
- where: apps/playground/src/blits/load.ts:236 (rules)
- scenario: Pass a parsed composition whose rules has an own `"__proto__"` key. The validator fetches Object.prototype from its dispatch table and tries to call it. The load contract calls for null on an unknown channel.
- evidence: read
- severity: low
- fix:
- size: line
- cause: inherited property in the validator dispatch table
- confidence: sure

## Duplicate padded level names pass validation and share one signal
- where: apps/playground/src/blits/load.ts:253 (load)
- scenario: Import two levels both called `" pulse "` with different values. The duplicate check compares each trimmed name against the other stored untrimmed name and accepts both. Scope construction keys the signals by the original string, so the second level overwrites the first entry. The import should reject duplicate level names.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/edit.ts
- size: line
- cause: level names are normalized on only one side of the comparison
- confidence: sure

## Wiring an announced mark to a grouped item leaves the anchor unanswered
- where: apps/playground/src/blits/wire.ts:105 (wired)
- scenario: Announce `beat` on score `music` and give a top-level voice on that score an anchor to it so the mark appears in the diagram. Drag the mark port to the start of a child in an owner on the same score. The drag commits a plain name anchor, but blits only looks at announced marks from an owned item when the query names a score explicitly. The child stays pending instead of starting at the mark.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: mark wires discard score scope and use sibling lookup
- confidence: sure

## Wiring between members of one blend makes the blend wait on itself
- where: apps/playground/src/blits/wire.ts:79 (placed)
- scenario: Put A first and B second in a blend, then drag A's end to B's start. withVoice copies B's new start anchor to A, so A now waits on its own end. The structural load check accepts the edit, then blits rejects A at cue time and neither member plays. The editor should refuse a timing wire that would anchor the blend to itself.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: shared anchor propagation is unchecked against the wire source
- confidence: sure

## A reverse timing wire can commit a cycle and stop both voices
- where: apps/playground/src/blits/wire.ts:108 (wired)
- scenario: Wire A's end to B's start, then B's end to A's start. Both drops succeed because load checks anchor shape only. The engine rejects the second voice it tries to cue, leaving the other waiting on an absent voice. The drop that closes the cycle should be refused.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: connection validation does not check timing dependencies
- confidence: sure

## Files read

apps/playground/src/blits/blend.ts
apps/playground/src/blits/composition.ts
apps/playground/src/blits/file.ts
apps/playground/src/blits/load.ts
apps/playground/src/blits/wire.ts

<!-- done: 11 findings, files read: 5 -->
