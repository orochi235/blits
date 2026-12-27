## A failed circle projection consumes a cross-mix page pick without selecting its subject
- where: packages/panel/src/agent.ts:418 (picking picked hook)
- scenario: Turn on circles, arm page picking, and click a subject from another mix with a bounded voice. If the app's screen callback throws while projecting that voice, pickMix has already switched mixes and cleared the subject, but the throw skips pickSubject. The click should still select the subject while the failed overlay is cleared.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: overlay drawing inside an unfinished pick
- confidence: sure

## A failed circle projection drops the hold across a same-name rebuild
- where: packages/panel/src/agent.ts:517 (adopt)
- scenario: Hold a named mix with circles enabled, then close and rebuild it before the next frame. If projecting a freshly cued ring throws during the adoption microtask, pickMix selects the replacement but adopt never acquires its hold. The pending hold expires and the new clock keeps running at the host's rate.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: overlay drawing inside an unfinished hold transfer
- confidence: sure

## Arming can install page-wide click interception without sending the armed state
- where: packages/panel/src/agent.ts:412 (picking arming hook)
- scenario: With a mix already selected, let its labelOf throw on the label refresh triggered by the next Pick press. The picking helper sets armed and installs its document listeners before that refresh. Existing subscribers never receive the armed event, yet a subsequent page click is intercepted. The agent should either finish announcing the arm or roll it back.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fallible label refresh before the arming event
- confidence: sure

## Circles keep an empty overlay and a frame loop after switching to an unbounded mix
- where: packages/panel/src/agent.ts:231 (follow)
- scenario: Enable circles on a bounded mix and select another mix with only unbounded voices. The old paths are removed, but an empty popover and its overlay observers stay active, and the agent schedules a callback every frame even if the new mix is idle. The circles option can stay on while drawing and following stop until there are rings to show.
- evidence: read
- severity: low
- fix: packages/panel/src/circles.ts
- size: function
- cause: following keyed to mix selection instead of drawable rings
- confidence: sure

## The panel enables forward stepping on a clock that only runs backward
- where: packages/panel/src/agent.ts:145 (holdInfo)
- scenario: Start a mix without a tape at rate -1, sync it, and hold it before it has ever reached a higher mix time. The panel advertises canStep because the rate is nonzero. Its positive Step command cannot reach the target, so Hold.step refuses it and the agent swallows the error. A ramp to zero with less than one step of forward travel remaining produces the same enabled button that does nothing.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/hold.ts, src/types/mix.ts
- size: design
- cause: rate heuristic in place of checking the step target
- confidence: sure

## Switching away from a hold can publish a subject list from before the release callbacks
- where: packages/panel/src/agent.ts:348 (pickMix)
- scenario: Select mix B while holding mix A. A's onWake callback, triggered when the hold is freed, cues a voice on B with a new subject. The agent enumerates B again for its owner map after releasing A but sends the prepared list from before the callback. The new subject is missing from the panel until the next list poll.
- evidence: read
- severity: low
- fix:
- size: function
- cause: subject snapshot taken before a callback that can change it
- confidence: sure

## A second panel's hold status stays stale while the mix is idle
- where: packages/panel/src/agent.ts:582 (agent)
- scenario: Open two agents on a synced, idle mix. Hold or free it from agent A while the host produces no frames. Agent B's existing subscribers keep the previous free or elsewhere state, while a fresh subscription to B sees the actual state. The timer polls subjects only and hold changes in A do not notify B.
- evidence: read
- severity: low
- fix:
- size: function
- cause: external holds are refreshed only on frame and command paths
- confidence: sure

## A visible piece of a ring can disappear at a camera clip plane
- where: packages/panel/src/circles.ts:63 (outlineOf)
- scenario: Clip a radius-100 ring just inside its tangent, with the visible cap centered at 5.625 degrees. For example, return nonfinite coordinates when the projection onto that direction is below 99.9, and scale visible points by four. The cap spans roughly 36 screen pixels along the tangent but misses the endpoints and midpoint of the first 22.5-degree arc. The code discards that whole arc without subdivision and draws nothing.
- evidence: read
- severity: low
- fix:
- size: function
- cause: three hidden samples treated as proof the arc is hidden
- confidence: sure

## A screen callback that reuses its output point collapses a circle
- where: packages/panel/src/circles.ts:47 (outlineOf)
- scenario: An app projects into a reusable point, updates its x and y on each screen call, and returns that point. Every sampled point then aliases the same object, so evaluating a midpoint overwrites both chord endpoints. Even an identity projection written this way draws a degenerate path. The panel should retain the coordinates returned by each call.
- evidence: read
- severity: low
- fix:
- size: line
- cause: retaining mutable projection results
- confidence: sure

## Files read

packages/panel/src/agent.ts
packages/panel/src/circles.ts
packages/panel/src/index.ts
packages/panel/src/mount.tsx
packages/panel/src/offer.ts
packages/panel/src/styles.ts

<!-- done: 9 findings, files read: 6 -->
