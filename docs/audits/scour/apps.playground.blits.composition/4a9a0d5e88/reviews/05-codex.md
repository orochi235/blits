## Unblended roles can resolve to inherited properties of the blend table
- where: apps/playground/src/blits/blend.ts:36 (blendOf)
- scenario: Give a voice the role `constructor` while another role has a blend → lookup returns the inherited Object constructor as the voice's blend signal, and cueing or editing the voice treats it as blended despite there being no such entry.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: blend lookup includes inherited keys
- confidence: sure

## Creating a blend named `__proto__` fails to persist it
- where: apps/playground/src/blits/blend.ts:81 (setBlend)
- scenario: Enter `__proto__` as a voice role and enable its blend → the assignment changes the blend table's prototype, and syncBlend drops the apparent blend because it has no own entry for that role.
- evidence: read
- severity: low
- fix:
- size: line
- cause: dynamic assignment invokes the prototype setter
- confidence: sure

## A named easing selected in the editor makes the composition fail to reload
- where: apps/playground/src/blits/load.ts:39 (easing)
- scenario: Save or share a composition with a Penner ease such as `easeInQuad`, which the timeline carries through toBlits as a name → the loader accepts only linear and the four CSS names, rejecting the whole composition. It also rejects the serializable `linear` curve and `none` or `both` step jump variants declared by the same Easing type.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: validation covers only a subset of serializable easings
- confidence: sure

## The loader accepts an empty function patch write list
- where: apps/playground/src/blits/load.ts:68 (patch)
- scenario: Import a function patch with a valid period and `at: "() => ({ glow: 1 })"` but `writes: []` → the empty array passes every(channel) and the voice declares no output channels. The loader's invalid-function fixture expects this shape to be refused.
- evidence: read
- severity: low
- fix:
- size: line
- cause: vacuous array validation
- confidence: sure

## An empty group ID can hide an ownership cycle from the loader
- where: apps/playground/src/blits/load.ts:190 (groupsOk)
- scenario: Load a group with `id: ""` and `owner: ""` → the ID and owner both pass the schema and the owner exists, but treeFault stops at the falsy owner. rowsOf places the group under itself, so traversal from the root omits it and its children.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/groups.ts
- size: line
- cause: owner traversal treats an empty ID as absent
- confidence: sure

## An unknown rule channel can make load throw
- where: apps/playground/src/blits/load.ts:236 (rules)
- scenario: Call load on parsed JSON with an own `"__proto__"` key inside `rules` → lookup in RULE_CHECKS returns Object.prototype and optional call throws a TypeError. The loader promises null for a composition of the wrong shape.
- evidence: read
- severity: low
- fix:
- size: line
- cause: validator lookup includes inherited keys
- confidence: sure

## Wiring a timing dependency can close a cycle and disable a voice
- where: apps/playground/src/blits/wire.ts:108 (wired)
- scenario: A already starts after B ends. Drag A's end to B's start → the edit passes load because both anchors have valid shapes, then blits rejects the second cue because the two placements wait on each other.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: wiring validates anchor shape without checking timing dependencies
- confidence: sure

## Timing wires between blend members give the source an anchor to itself
- where: apps/playground/src/blits/wire.ts:79 (placed)
- scenario: Drag blend member A's end to member B's start → withVoice copies B's new anchor to A because the blend shares placement. A is now asked to start after A ends, so the blend cannot cue as intended.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: timing wire treats blend members as independently placed
- confidence: sure

## A mark wire into an owned voice can wait forever for an announced mark
- where: apps/playground/src/blits/wire.ts:77 (placed)
- scenario: Announce beat on a named score and wire its mark node into a voice on that score inside an owner → the generated plain-name query only searches siblings and excludes host announcements for owned voices. An explicit score query is needed for that announcement to place the voice.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: mark wiring discards the announcement's score
- confidence: sure

## A timing wire can bind to a different voice with the same name
- where: apps/playground/src/blits/wire.ts:77 (placed)
- scenario: Give two sibling voices the same name, such as two copies of Intro, and wire the earlier one's end to a third voice → the saved anchor only contains the shared name and blits' default last resolver can choose the later copy.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: wiring converts a specific node to an ambiguous name query
- confidence: sure

## An imported inner mark can make its entire voice fail to cue
- where: apps/playground/src/blits/load.ts:125 (marked)
- scenario: Import a 500 ms keyframe voice whose marks include `"end": 200` or `"peak": 600` → load accepts both because the times are nonnegative, but checkMarks throws for a reserved name or an unreachable time, so the voice disappears from playback.
- evidence: read
- severity: low
- fix:
- size: function
- cause: mark validation ignores reserved names and pass duration
- confidence: sure

## Files read

apps/playground/src/blits/blend.ts
apps/playground/src/blits/composition.ts
apps/playground/src/blits/file.ts
apps/playground/src/blits/load.ts
apps/playground/src/blits/wire.ts

<!-- done: 11 findings, files read: 5 -->
