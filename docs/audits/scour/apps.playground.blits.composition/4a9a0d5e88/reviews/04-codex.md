## Ordinary roles named like inherited object properties are mistaken for blends
- where: apps/playground/src/blits/blend.ts:36 (blendOf)
- scenario: Name a voice role `constructor` while another role has a blend. The ordinary role resolves to the inherited Object constructor and appears to have a blend. Wiring a signal to its weight then creates a blend instead of setting its weight.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: lookup accepts inherited properties
- confidence: sure

## Creating a blend for the role __proto__ loses the blend
- where: apps/playground/src/blits/blend.ts:81 (setBlend)
- scenario: Set a blend on a voice role named `__proto__`. Assignment changes the temporary object's prototype, so syncBlend finds no own entry to retain and the new blend disappears.
- evidence: read
- severity: low
- fix:
- size: line
- cause: assignment invokes the prototype setter
- confidence: sure

## Named easing curves selected in the editor fail to reload
- where: apps/playground/src/blits/load.ts:41 (easing)
- scenario: Pick a named Penner curve such as `easeInQuad` and export or share the composition. EaseField saves the name via toBlits, but load accepts only CSS names and linear, so the entire composition is rejected.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: incomplete named curve validation
- confidence: sure

## Files using valid linear points or interior step jumps fail to load
- where: apps/playground/src/blits/load.ts:42 (easing)
- scenario: Export a composition authored with a keyframe ease of `{ linear: [0, 0.25, 1] }` or `{ steps: 4, jump: 'both' }`. Both are serializable Easing values used by blits, but importing the file or share link rejects the composition.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: incomplete easing shape validation
- confidence: sure

## An empty-string group ID lets an ownership cycle pass load
- where: apps/playground/src/blits/load.ts:190 (groupsOk)
- scenario: Import a group whose id and owner are both the empty string. The owner exists, treeFault stops on the falsy owner ID, and load accepts it. rowsOf uses the empty ID as a real parent and the group disappears from the root traversal, along with its voices.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/groups.ts
- size: line
- cause: cycle check treats an empty ID as no owner
- confidence: sure

## A rule key can make load throw instead of rejecting the composition
- where: apps/playground/src/blits/load.ts:236 (rules)
- scenario: Give load a parsed composition whose rules object has an own key named `__proto__`. RULE_CHECKS returns an inherited object for that key, and the optional call throws instead of returning null for the unknown channel.
- evidence: read
- severity: low
- fix:
- size: line
- cause: validator lookup accepts inherited properties
- confidence: sure

## Wiring one blend member to another makes the source wait on itself
- where: apps/playground/src/blits/wire.ts:79 (placed)
- scenario: Drag the end of the first member of a two-voice blend onto the second member's start. withVoice copies the new start anchor to both members. The source now waits on its own end, so blits rejects the blend during cue even though the drag was accepted.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: source validation ignores shared blend placement
- confidence: sure

## A mark wire is accepted even when the target cannot see the mark
- where: apps/playground/src/blits/wire.ts:105 (wired)
- scenario: Drag a top-level announced beat onto the start of a voice inside an owner. The wire saves a bare-name anchor. The engine only looks up announced marks by that form for a top-level asker, so the edit is accepted but the voice waits indefinitely.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: mark wires bypass score and owner visibility
- confidence: sure

## Reordering keys in a blend's marks can silence a member
- where: apps/playground/src/blits/blend.ts:46 (strayOf)
- scenario: Import two otherwise matching blend members with marks `{"peak":100,"drop":200}` and `{"drop":200,"peak":100}`. Each has the same named times, but the JSON strings differ, so cueMembers flags a stray and skips the second patch.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: order-sensitive comparison of named values
- confidence: sure

## A reciprocal timing drag creates a placement blits rejects
- where: apps/playground/src/blits/wire.ts:108 (wired)
- scenario: Drag A's end to B's start, then B's end to A's start. Both edits pass load, but blits detects the cycle when cueing the second voice and leaves it out. The first cued voice is left waiting on the missing one.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: validates placement shape without checking the new dependency
- confidence: sure

## Loading a read-only legacy composition throws during migration
- where: apps/playground/src/blits/load.ts:270 (load)
- scenario: Pass a valid legacy composition with a frozen voice carrying `hold: 'after'`. Validation succeeds but assigning the migrated freeze property throws. The same loader can normalize a mutable copy of the exact same composition.
- evidence: read
- severity: low
- fix:
- size: function
- cause: migration writes into the caller's records
- confidence: sure

## File export silently drops a custom easing function
- where: apps/playground/src/blits/file.ts:14 (toFile)
- scenario: Export an in-memory composition whose keys patch uses the typed Easing value `(u) => u * u`. JSON.stringify omits ease. The exported file loads and plays with the default curve, although the original plays with quadratic easing. Share export loses it in the same way.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/composition.ts, apps/playground/src/blits/load.ts
- size: design
- cause: composition ease fields allow functions that JSON discards
- confidence: sure

## Files read

apps/playground/src/blits/blend.ts
apps/playground/src/blits/composition.ts
apps/playground/src/blits/file.ts
apps/playground/src/blits/load.ts
apps/playground/src/blits/wire.ts

<!-- done: 12 findings, files read: 5 -->
