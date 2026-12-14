## Synchronous commands can deliver stale state after the new state
- where: packages/panel/src/wire.ts:69 (wireSource)
- scenario: On a synchronous wire such as the paired implementation in packages/panel/test/wire.test.ts, a controller subscribes before the view. When the page announces that subject A was picked, the controller synchronously sends a command to clear the pick once. The view receives the nested cleared-pick event and then the outer event for A. It ends up showing A while the agent and the wire's cached snapshot both have no subject picked. Every subscriber should observe the original event before the events it causes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reentrant fan-out without ordered delivery
- confidence: sure

## Reusing the same callback silently drops a wire subscription
- where: packages/panel/src/wire.ts:78 (wireSource.subscribe)
- scenario: A host attaches the same view-update function twice through a Source, maintaining a separate disposer for each attachment. Disposing the first attachment stops all updates on a wire source even while the second is active. The same sequence with the in-page agent still delivers updates to the second attachment because agent.subscribe registers each call separately.
- evidence: read
- severity: low
- fix:
- size: function
- cause: subscriptions keyed by callback identity
- confidence: sure

## The plan drops a host mark on the return leg of a rate ramp
- where: packages/panel/src/marks.ts:32 (marksOf)
- scenario: Sync a history-backed mix at 0 and 1000, then ramp from rate 1 to -1 over 2000 ms and announce a mark for host timestamp 2500. At that timestamp the clock is moving backward through mix time 1375. The same mix time is first reached at host timestamp 1500, which is what mix.when(1375) returns. The panel mistakes the second crossing for a clock standing still and drops the announcement, even though it lies inside the displayed window.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: using a first-crossing inverse to test local motion
- confidence: sure

## Pulling only some channels leaves the other channel plots empty
- where: packages/panel/src/pose.ts:119 (pulledPose)
- scenario: A mix has numeric x and opacity channels. Its renderer uses the documented optional-column API to pull only x for the picked subject every frame. The pulled pose contains x alone, and sampleOf treats it as a complete host pose and skips reading the mix. The sampled opacity is missing even while an opacity voice is playing. The panel promises plots for the picked subject's channels.
- evidence: read
- severity: medium
- fix: packages/panel/src/samples.ts
- size: function
- cause: partial column data treated as a whole pose
- confidence: sure

## An unnamed one-axis vector gets a different plot key when pulled
- where: packages/panel/src/pose.ts:114 (pulledPose)
- scenario: Build position with vec(1, customScalar) where customScalar is a Channel<number> with a numeric rest and no optional kind. A probe gives a one-element array and produces position[0]. Pulling that same channel gives a width of one and no kind, so the panel treats it as a scalar and produces position. A host switching read methods gets gaps in two plots for the same axis, including when a history probe fills the earlier portion of a pull-based plot.
- evidence: read
- severity: low
- fix: src/types/watch.ts, src/engine/mix/debug/tap.ts
- size: design
- cause: using the optional channel kind to distinguish scalars from arrays
- confidence: sure

## Separately bundled panels release or restore each other's history incorrectly
- where: packages/panel/src/mount.tsx:20 (takeHistory)
- scenario: Two independently bundled widgets each call mount() in one page. The shared watched registry gets the first panel's 10-second default. The second bundle sees the value but cannot see its ownership, so disposing the first clears history while the second is still mounted. If the second instead mounts with history: 5000, disposing the first and then the second restores the first panel's 10-second object after both are gone.
- evidence: read
- severity: low
- fix:
- size: design
- cause: module-local ownership for a page-wide default
- confidence: sure

## An armed panel intercepts clicks on another mounted panel
- where: packages/panel/src/mount.tsx:92 (mount)
- scenario: Mount two panels and arm subject picking in the first. Click a control on the second panel. The first panel's document capture handler checks only its own shadow host, treats the second panel's control as a page click, stops propagation before the control handles it, and disarms or picks a subject underneath. Controls belonging to either debugger should remain usable during picking.
- evidence: read
- severity: low
- fix: packages/panel/src/picking.ts
- size: function
- cause: excluding only one debugger host from document-wide picking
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
