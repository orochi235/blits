## A synchronous command can deliver an old pick after the new pick
- where: packages/panel/src/wire.ts:69 (wireSource)
- scenario: Use the in-memory synchronous Wire pattern in wire.test.ts and subscribe a controller before a Panel. When the user picks mix A, the controller responds to the picked event by selecting mix B. The Panel receives the nested pick of B and then the original pick of A as the outer delivery resumes. Its local pick can disagree with the agent, and the stale pick can clear B's samples.
- evidence: read
- severity: medium
- fix: packages/panel/test/wire.test.ts
- size: function
- cause: reentrant deliveries overtake the event being broadcast
- confidence: sure

## A late subscriber can replay older state over a synchronous command's response
- where: packages/panel/src/wire.ts:82 (wireSource.subscribe)
- scenario: With the synchronous Wire from wire.test.ts and one subscriber already present, add a second subscriber that selects a mix on receiving the cached mixes event. Its callback receives the new picked event during that command, then gets the old cached picked event when replay of the captured snapshot resumes. The subscriber ends with the old selection despite receiving the command response.
- evidence: read
- severity: medium
- fix: packages/panel/test/wire.test.ts
- size: function
- cause: live delivery interleaves with replay of a stale snapshot
- confidence: sure

## A mark on the descending side of a reverse ramp disappears from the preview
- where: packages/panel/src/marks.ts:32 (marksOf)
- scenario: On a taped mix synced at 0 and 1000, ramp from +1 to -1 over 1000 ms and announce a mark at host time 1800. The drive reads mix time 1160 both at host time 1200 and at 1800. The clock is moving at the announced occurrence, so the plot should show it at 1160. The inverse returns the first crossing at 1200 and the 600 ms difference makes the panel drop it.
- evidence: read
- severity: medium
- fix: packages/panel/test/marks.test.ts
- size: function
- cause: inverse clock lookup assumes a moving time has only one crossing
- confidence: sure

## One-axis custom array channels switch plot keys between probe and pull
- where: packages/panel/src/pose.ts:114 (pulledPose)
- scenario: Use the custom array channel and pull pattern in test/alias.test.ts with a one-element rest and one-element key values. The documented custom channel has no kind. For a subject probed in one frame and pulled in the next, the same channel is plotted as p[0] after the probe and p after the pull. The samples should use one series.
- evidence: read
- severity: low
- fix: src/types/watch.ts, src/engine/mix/debug/tap.ts, src/engine/mix/debug/frame.ts, packages/panel/test/agent.test.ts
- size: design
- cause: column width and a kind name are used to infer array shape
- confidence: sure

## Pulls turn absent colors into transparent color samples
- where: packages/panel/src/pose.ts:113 (pulledPose)
- scenario: Pull a color(last()) column before any voice writes that subject's color. Mix.pull documents an all-NaN row for an absent channel. The panel stores the row as a color and css converts its missing coverage to a transparent swatch. A probe of the same subject omits the color. A pull-only subject can therefore get a color strip before it ever has a color, and the strip cannot distinguish absence from a genuinely transparent sample.
- evidence: read
- severity: low
- fix: packages/panel/test/agent.test.ts
- size: function
- cause: the pull absence sentinel is decoded as a pose
- confidence: sure

## Independently bundled mounts lose ownership of shared history
- where: packages/panel/src/mount.tsx:20 (takeHistory)
- scenario: Two separately bundled widgets on the same page both call mount() before making their mixes. The second uses the shared registry default installed by the first, but its separate WeakMap cannot register that ownership. When the first widget unmounts, it clears the default and mixes created by the remaining widget lose scrub history. If the second mount uses an explicit history duration, unmounting it after the first instead restores the first mount's abandoned default.
- evidence: read
- severity: low
- fix: packages/panel/test/mount.test.ts
- size: design
- cause: history ownership is local to each module copy while the registry is shared
- confidence: sure

## A second panel on the same wire starts without the selected subject's history
- where: packages/panel/src/wire.ts:68 (wireSource)
- scenario: Render a second Panel with the same wireSource once the first has picked a subject and received its history backfill. The second gets the cached selection and clock but no samples, even though a direct agent subscription sends a reset and backfill on every subscription. If the page is stationary the second panel can stay blank, and if it keeps animating the second panel sees only frames after it subscribed.
- evidence: read
- severity: medium
- fix: packages/panel/test/wire.test.ts
- size: design
- cause: subsequent subscriptions skip the snapshot request and sample events are excluded from replay
- confidence: sure

## Files read

packages/panel/src/index.ts
packages/panel/src/marks.ts
packages/panel/src/mount.tsx
packages/panel/src/pose.ts
packages/panel/src/protocol.ts
packages/panel/src/store.ts
packages/panel/src/styles.ts
packages/panel/src/wire.ts

<!-- done: 7 findings, files read: 8 -->
