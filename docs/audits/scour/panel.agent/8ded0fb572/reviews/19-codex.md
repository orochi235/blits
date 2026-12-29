## A subscription can open with voices from a different mix than its picked event
- where: packages/panel/src/agent.ts:834 (subscribe)
- scenario: Select mix A, then subscribe while A's labelOf callback selects mix B once as the opening subject list is collected. The opening picked event names A and the opening subjects come from A, but voices() reads B, and the opening marks still use A. Delivery sends that mixed snapshot ahead of the queued switch to B. A subscriber applying the opening voices to the picked mix sees B's voices on A.
- evidence: read
- severity: medium
- fix: packages/panel/src/delivery.ts
- size: design
- cause: opening snapshot spans a reentrant selection change
- confidence: sure

## Grid changes from a second panel wait until the first panel releases the clock
- where: packages/panel/src/agent.ts:675 (send)
- scenario: Open two agents on a standalone mix. Hold it with the first and use the second panel's enabled grid selector to choose 50 ms. The second reports state elsewhere and canSetGrid true, but it writes mix.grid through the host path, which Transport.setGrid queues until free. The selector continues to show the old grid, then the change takes effect on release. The second panel should report the control unavailable while it cannot set the grid immediately.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: grid capability ignores a hold owned elsewhere
- confidence: sure

## Readopting a hold clears the subject picked on the rebuilt mix
- where: packages/panel/src/agent.ts:718 (adopt)
- scenario: Hold the only listed mix, close it, and rebuild it with the same name and a cued subject before the next frame. The registry handler automatically picks the new sole mix. A Source subscriber can select its subject when the new subjects event arrives. The queued adoption then picks the same mix again, emits a null subject, and clears its samples. Taking back the hold should preserve a subject already picked on that replacement.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: adoption repeats an already-established mix selection
- confidence: sure

## Turning circles off from the screen callback leaves viewers reporting them on
- where: packages/panel/src/agent.ts:325 (circle)
- scenario: Turn circles on for a bounded voice. Have its screen callback turn circles off once through the same Source, for example when its viewport closes during mapping. The inner command clears the overlay and emits off. The outer command then emits on, leaving subscribers showing circles enabled while the agent has switched them off. The final reported state should be off.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: circle acknowledgment publishes the original state after reentrant drawing
- confidence: sure

## Existing subscribers keep the old history length after the host changes it
- where: packages/panel/src/agent.ts:156 (sendMixes), packages/panel/src/agent.ts:212 (sendHold)
- scenario: Open the panel on a mix with history, then change its documented historyMs setting from 10000 to 2000 without adding or removing a mix or changing a grid. Existing subscribers continue to receive the old MixInfo.history.ms while a newly opened subscriber sees 2000. The mix list should refresh when the advertised history changes.
- evidence: read
- severity: low
- fix:
- size: function
- cause: mix-list refresh compares only grid values
- confidence: sure

## A frame from a dropped mix can be plotted under the mix chosen while its hold is freed
- where: packages/panel/src/agent.ts:368 (onFrame), packages/panel/src/agent.ts:530 (pickMix)
- scenario: Hold mix A on a transport with a sibling. Probe the selected subject on A and drop A before its pending watched frame is delivered. On the next transport sync, the pending frame invokes onFrame. Its checkHold frees the clock and wakes the sibling. Have that wake callback select mix B and pick a subject shared with A, using the previously advertised subject id. The old onFrame then reads current() as B and feeds A's frame to sampleOf, so an A probe can be appended after B's plot reset. The callback should stop once its watched selection has been replaced.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frame handler reads its mix identity after a reentrant hold release
- confidence: sure

## A same-name rebuild inside the closing mix's wake callback misses hold adoption
- where: packages/panel/src/agent.ts:752 (offRegistry), packages/panel/src/agent.ts:769 (offRegistry)
- scenario: Pause a standalone mix with an agent hold, then register a one-shot mix onWake callback that creates its replacement with the same name. Close the paused mix. The engine unlists it and frees the orphaned hold before dispatching its gone notification, and free wakes that mix. The replacement's add notification arrives first while wanted still says held. The gone handler then starts waiting for an add that has already arrived, so the replacement runs unheld even though it was rebuilt during close before the next frame.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: adoption assumes gone is delivered before the replacement's add
- confidence: sure

## Files read

packages/panel/src/agent.ts
packages/panel/src/deliver.ts
packages/panel/src/step.ts

<!-- done: 7 findings, files read: 3 -->
