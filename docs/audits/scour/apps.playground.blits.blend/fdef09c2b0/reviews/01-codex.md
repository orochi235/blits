## Wiring a mark to an item with the same name rejects valid cross-score anchors
- where: apps/playground/src/blits/wire.ts:76 (placed)
- scenario: Announce a mark named "beat" on score "guide", then drag it to the start of a top-level voice named "beat" on the default score. The name check returns before markQueryFor can produce the unambiguous query { name: "beat", score: "guide" }. The target cannot answer that cross-score query itself, so the diagram should allow the link.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: name equality conflates item and announced-mark sources
- confidence: sure

## A nested span's priority as a child overwrites its own fit priority
- where: apps/playground/src/blits/cueGroups.ts:163 (cueAll, ready)
- scenario: Give a nested span a required budget priority and weak priority as a child of its parent. groupSpecOf sets priority to required, then ready overwrites it with weak from hints. The engine uses that one field both to construct the nested span's own fit claim and to place it in its parent. The inner fit sees weak when it should see required.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts
- size: design
- cause: span and child priorities share one spec field
- confidence: sure

## Setting an unused blend role can change another blend
- where: apps/playground/src/blits/blend.ts:92 (setBlend)
- scenario: Import a composition with a valid empty-string voice ID and an existing blend whose shared fields differ, such as after hand-editing one member's rate. Call setBlend for a role with no members. The fallback empty ID selects that unrelated voice as the lead and copies its rate over the other blend members before pruning the unused role. Setting an unused role should leave other voices alone.
- evidence: read
- severity: low
- fix:
- size: line
- cause: missing lead represented by a valid voice ID
- confidence: sure

## Dragging from an announced mark can wire the target to a voice instead
- where: apps/playground/src/blits/wire.ts:80 (placed)
- scenario: Announce "beat" at 100 ms and cue a sibling voice named "beat" at 700 ms on the same score. Drag the announced-mark node into a third voice's start. The resulting plain name query uses the default last resolver. The matching voice was cued after the announcement, so the third voice waits for the voice at 700 ms instead of the selected mark at 100 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a mark wire does not check competing name-query matches
- confidence: sure

## Wiring rejects an anchor with an independent fallback
- where: apps/playground/src/blits/wire.ts:87 (placed)
- scenario: A starts at the earlier of B's end and an announced beat. Drag A's end to B's start. The cycle check follows the B branch of A's any anchor and rejects the drop, even though the independent beat can start A and let both voices play. The engine checks that every branch waits on itself before refusing an any anchor.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/anchor.ts
- size: function
- cause: wire cycle detection treats any anchors as all anchors
- confidence: sure

## Joining a blend can copy a self-referential anchor onto the joining voice
- where: apps/playground/src/blits/blend.ts:104 (withVoice)
- scenario: Put voice A in a blend and set it to start after ordinary sibling B ends. Edit B's role to join A's blend. The edit copies A's start-after-B anchor to B. The cue rejects B's anchor as waiting on itself and neither blend member is cued. The role change should preserve a playable blend or be refused.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: role changes propagate anchors without checking the resulting dependencies
- confidence: sure

## Large fit lists throw during compilation
- where: apps/playground/src/blits/fit.ts:23 (fitOf)
- scenario: Load a generated composition with a span fit array of 200000 condense steps, a shape the loader accepts. fitOf spreads all steps into one function call, which exceeds the browser's argument limit. That throw occurs while building the group spec, before the cue's error handler, so the playground cannot compile the composition. A too-large list should produce a field error or be processed without spreading it.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/load.ts
- size: function
- cause: unbounded persisted fit array spread into call arguments
- confidence: likely

## Imported span hints can overwrite a child's cue settings
- where: apps/playground/src/blits/cueGroups.ts:163 (cueAll, ready)
- scenario: Import a child under a span with weight 1 and a hints object containing faster: 2 and weight: 0, for example after moving fields in hand-edited JSON. The loader accepts the extra key, and copying all hints onto the cue spec makes the child silent. The child's weight should come from its top-level weight field. The same copy can restore a start that ready just removed.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unrestricted hint keys copied onto a cue spec
- confidence: sure

## Files read

apps/playground/src/blits/blend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/fit.ts
apps/playground/src/blits/same.ts
apps/playground/src/blits/wire.ts

<!-- done: 8 findings, files read: 5 -->
