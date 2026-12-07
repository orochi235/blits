## The reserved role `__proto__` cannot be made into a blend
- where: apps/playground/src/blits/blend.ts:81 (setBlend)
- scenario: Give two voices the role `__proto__` and select a blend signal. Assigning that key to the ordinary object sets its prototype, so pruning sees no own entry and discards the blend.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/blend.ts
- size: line
- cause: role keys assigned through an inherited setter
- confidence: sure

## Undeclared roles can be mistaken for blends
- where: apps/playground/src/blits/blend.ts:36 (blendOf)
- scenario: With a blend configured for another role, give a voice the role `constructor`. The inherited constructor passes the undefined check, so callers see a blend with no valid signal even though the role was never configured.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/blend.ts
- size: line
- cause: blend lookup reads inherited properties
- confidence: sure

## An unknown rule channel can throw in the composition validator
- where: apps/playground/src/blits/load.ts:236 (rules)
- scenario: Load an otherwise valid object containing `"rules":{"__proto__":{}}`. The inherited prototype object is present and optional call tries to invoke it. An invalid channel should cause `load` to return null.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/load.ts
- size: line
- cause: validator dispatch reads inherited properties
- confidence: sure

## An empty group ID lets an ownership cycle pass validation
- where: apps/playground/src/blits/load.ts:189 (groupsOk)
- scenario: Import two top-level owner definitions with IDs `""` and `"a"`, each listing the other as its owner. Both owner IDs exist, but cycle detection stops on the empty parent ID. The import accepts a cycle and the depth-first rows have no root from which to display either group.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/groups.ts
- size: line
- cause: an empty ID is accepted but treated as an absent owner
- confidence: sure

## Named easing curves selected in the editor make exports and share links unreadable
- where: apps/playground/src/blits/load.ts:39 (easing)
- scenario: Select a Penner curve such as `easeInQuad` on a fade or keyframe, then export or share the composition. The easing picker preserves the name through `toBlits`, and blits supports the name, but both import paths reject it because the validator only recognizes CSS names and linear.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/load.ts
- size: line
- cause: the easing name check omits Penner curves
- confidence: sure

## Serializable linear curves and two step variants fail to round-trip
- where: apps/playground/src/blits/load.ts:39 (easing)
- scenario: A composition with `ease: { linear: [0, 0.2, 1] }` or `ease: { steps: 4, jump: 'both' }` plays through blits and serializes to JSON, but the serialized composition fails to load. The same rejection occurs for `jump: 'none'`.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/load.ts
- size: function
- cause: the validator omits serializable Easing variants
- confidence: sure

## Dragging an announced mark to a grouped item creates a wait that cannot resolve
- where: apps/playground/src/blits/wire.ts:76 (placed)
- scenario: Display a mark announced on a named score by anchoring a top-level voice to it. In Both, drag the mark onto the start of a voice under an owner on that same score. The drag succeeds and stores a bare name, but the engine only considers announcements for a bare-name query at the root. The grouped voice waits indefinitely.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/wire.ts
- size: function
- cause: mark wiring ignores score and owner lookup scope
- confidence: sure

## Timing drags can create anchor cycles that make a voice fail to cue
- where: apps/playground/src/blits/wire.ts:109 (wired)
- scenario: Wire voice B's end to voice A's start, then A's end to B's start. Both drags succeed because load validates each anchor's shape alone. On recompilation blits refuses the second voice cued, leaving the first waiting for a voice that never appears.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/wire.ts
- size: function
- cause: wiring checks shape without checking timing dependencies
- confidence: sure

## Wiring one blend member to another installs a self-reference
- where: apps/playground/src/blits/wire.ts:78 (placed)
- scenario: With two same-role voices in a blend, drag the first member's end to the second's start. The edit propagates the new anchor to both members, including the source. The drag succeeds, then blits rejects the source member's placement waiting on its own name.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/wire.ts
- size: function
- cause: wire validation ignores blend-wide propagation
- confidence: sure

## Equivalent blend settings depend on JSON property order
- where: apps/playground/src/blits/blend.ts:46 (strayOf)
- scenario: Import two members of the same blend with identical fades written as `{"in":100,"out":200}` and `{"out":200,"in":100}`. The loader accepts the file, but the blend compiler reports a stray fade and skips the second member even though the fade values match.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/blend.ts
- size: function
- cause: equality compares order-sensitive serialization
- confidence: sure

## Titles written entirely in non-Latin characters lose their exported filenames
- where: apps/playground/src/blits/file.ts:8 (fileName)
- scenario: Save compositions titled `東京` and `京都`. Both exports are suggested as `composition.blits.json`, so the title cannot identify either downloaded file. The slugging step should retain usable Unicode letters and numbers.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/file.ts
- size: line
- cause: slugging permits only ASCII letters and digits
- confidence: sure

## A function patch with no declared writes passes the loader's negative test case
- where: apps/playground/src/blits/load.ts:69 (patch)
- scenario: Import a function patch with positive period, valid `at` code returning a glow delta, and `writes: []`. The file loads because every element of the empty array passes the channel check. The patch declares no output, so it cannot animate glow. The loader test explicitly expects empty writes to be rejected.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/load.ts
- size: line
- cause: channel validation omits the minimum list length
- confidence: sure

## Fractional repeat counts load but make voices disappear
- where: apps/playground/src/blits/load.ts:138 (voice)
- scenario: Import a voice with `loop: 1.5`. The loader accepts the finite number and reports a successful open, then the engine refuses to cue it because a repeat count must be a positive integer. The same mismatch occurs at zero.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/load.ts
- size: line
- cause: loop validation checks finiteness without checking the pass count
- confidence: sure

## Compositions accept easing functions that silently vanish on export
- where: apps/playground/src/blits/composition.ts:66 (Voice)
- scenario: Author a typed Composition with `fade: { in: 300, ease: (u) => u * u }`. The live fade uses the function, but file export and share hash encoding omit it and reopening uses the default curve. Group fades and patch easing fields expose the same function-valued type.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/file.ts, apps/playground/src/blits/load.ts
- size: design
- cause: the composition schema uses an easing type broader than its serialization contract
- confidence: sure

## Spring and glide patches accept an easing field that playback discards
- where: apps/playground/src/blits/composition.ts:45 (PatchSource)
- scenario: Import a spring with valid options and `ease: "ease-in"`. Both the composition type and JSON validation admit the field, but compiling the spring ignores it. The model and loader should enforce the documented restriction of this field to tween patches.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/load.ts
- size: line
- cause: the patch variant shares an ease field across three different motion kinds
- confidence: sure

## Files read
apps/playground/src/blits/blend.ts
apps/playground/src/blits/composition.ts
apps/playground/src/blits/file.ts
apps/playground/src/blits/load.ts
apps/playground/src/blits/wire.ts

<!-- done: 15 findings, files read: 5 -->
