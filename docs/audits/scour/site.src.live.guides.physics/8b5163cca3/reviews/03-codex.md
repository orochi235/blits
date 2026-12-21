## Unmounting the patch-library demo leaves its controls and lamps mounted
- where: site/src/live/guides/patch-library.ts:90 (demo setup)
- scenario: Stop the demo and mount it again in the same root → the old lamps and controls stay visible alongside the new ones, with the old event handlers removed.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing DOM teardown registration
- confidence: sure

## Resizing the lamp demo while inspecting history can discard its recorded future
- where: site/src/live/guides/patch-library.ts:123 (measure)
- scenario: Record a fault toggle, seek back before it, and resize the window so the lamp stage changes size → the observer issues an unconditional tape-recorded touch, branching playback and losing the upcoming toggle even with the pointer outside the stage and the pointer input unchanged.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: layout measurement always writes a host touch
- confidence: sure

## Data loaded looks actionable while the panel prevents it from doing anything
- where: site/src/live/guides/in-order.ts:142 (onLoad)
- scenario: Hold the mix in the debug panel before announcing Data loaded, then click the enabled button → the handler returns without announcing or queueing anything and the badge never appears, although paint continues to advertise the action as available.
- evidence: read
- severity: low
- fix:
- size: line
- cause: button state omits the handler's hold guard
- confidence: sure

## The physics frame callbacks write the tidy input as well as syncing and drawing
- where: site/src/live/guides/physics.ts:136 (paint)
- scenario: Toggle Tidy or seek across its cue → paint writes the level, and the sync callback also reconstructs it before each sync. These callbacks mutate the authored input instead of reading the result of a mix-owned transition, contrary to the demo rules and the guide's sync-and-draw description.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: cue-to-level state synchronization in frame callbacks
- confidence: sure

## The physics demo bypasses focus settling
- where: site/src/live/guides/physics.ts:167 (demo setup)
- scenario: Blur the window while a gust is active → the clock stops immediately and resumes on focus with no gain transition, bypassing the documented demo focus behavior.
- evidence: read
- severity: low
- fix:
- size: design
- cause: settling explicitly disabled
- confidence: sure

## The query labels disagree with the lights during history playback
- where: site/src/live/guides/status-lights.ts:142 (query-cache subscription)
- scenario: Let a fetch succeed and seek back to when it was pending → the mix restores the earlier tint and busy pulse, but the label still says success, idle because only live cache events update the text. Readers relying on the text miss the replayed state.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: accessible status text reads a different timeline
- confidence: sure

## Files read

site/src/live/guides/debugging.ts
site/src/live/guides/in-order.ts
site/src/live/guides/patch-library.ts
site/src/live/guides/physics-spots.ts
site/src/live/guides/physics.ts
site/src/live/guides/status-lights.ts

<!-- done: 6 findings, files read: 6 -->
