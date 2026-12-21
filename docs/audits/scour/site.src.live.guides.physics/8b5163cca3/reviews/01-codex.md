## Patch library leaves its controls and stage behind after teardown
- where: site/src/live/guides/patch-library.ts:90 (demo setup)
- scenario: Stop a mounted patch-library demo → the mix, observers, and handlers are disposed, but the appended rig remains visible with dead controls. Remounting into the same root adds a second rig.
- evidence: read
- severity: medium
- size: line
- cause: missing DOM cleanup registration
- confidence: sure

## Patch-library layout notifications can erase a recorded future
- where: site/src/live/guides/patch-library.ts:110 (measure)
- scenario: Record fault-button toggles, rewind to before them, then resize the window while replay is still behind them → a resize can call the recorded `m.touch()` even if the pointer is outside and every lamp's relative position is identical. That forks playback and loses the later toggles without a change to any patch input.
- evidence: read
- severity: medium
- size: function
- cause: unconditional history write on layout notification
- confidence: sure

## Patch-library mix created by the clash button has no history
- where: site/src/live/guides/patch-library.ts:181 (clash button handler)
- scenario: Press the clash button → its named test mix is constructed without the tape required by the repository's demo rules. The primary lamp mix uses the demo history options, while this construction bypasses them.
- evidence: read
- severity: low
- size: line
- cause: direct mix options omit demo history
- confidence: sure

## Physics paint and frame sync both write the tidy animation's input
- where: site/src/live/guides/physics.ts:136 (paint), site/src/live/guides/physics.ts:162 (frame callback)
- scenario: Toggle Tidy, or seek across a Tidy command with the debug panel → the demo updates the animation's mutable level from paint, and also updates it in the next frame before syncing. Painting after a seek, resize or input can therefore write an animation input. The repository requires paint to probe and draw and the sync callback to sync.
- evidence: read
- severity: medium
- size: design
- cause: frame callbacks bridge a tape command into external signal state
- confidence: sure

## Physics skips the demo's focus-loss settle
- where: site/src/live/guides/physics.ts:167 (demo setup)
- scenario: Change window focus while a gust or tidy transition is in progress → the demo stops at once. The repository requires the mix to settle over 400 ms before stopping on focus loss.
- evidence: read
- severity: low
- size: design
- cause: settle disabled to keep gain from affecting the simulation
- confidence: sure

## Status text disagrees with the light during a replay
- where: site/src/live/guides/status-lights.ts:142 (query-cache subscriber)
- scenario: Let a jobs fetch succeed, then seek to the middle of that fetch. The light replays its busy pulse, but the text still says `success, idle` until a live cache event arrives. The page presents the text as an accessible equivalent of the light.
- evidence: read
- severity: medium
- size: design
- cause: text displays live query state while the light displays historical mix state
- confidence: sure

## Removing the demo can overwrite another consumer's online setting
- where: site/src/live/guides/status-lights.ts:167 (demo cleanup)
- scenario: Mount two instances of the demo, toggle Offline in each and leave the second instance offline, then stop the first. If the browser is online, the first instance sets the shared manager online and resumes the other instance's queued requests.
- evidence: read
- severity: low
- size: design
- cause: teardown resets shared online state without ownership
- confidence: sure

## Files read

site/src/live/guides/debugging.ts
site/src/live/guides/in-order.ts
site/src/live/guides/patch-library.ts
site/src/live/guides/physics-spots.ts
site/src/live/guides/physics.ts
site/src/live/guides/status-lights.ts

<!-- done: 7 findings, files read: 6 -->
