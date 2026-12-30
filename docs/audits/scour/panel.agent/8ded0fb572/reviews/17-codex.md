## A screen callback can leave the circles switch showing the opposite of the page state
- where: packages/panel/src/agent.ts:325 (circle)
- scenario: Turn on circles for a mix with a bounded voice and a custom screen mapper. If the mapper turns circles off through the agent on its first call, the nested command clears the overlay and sends off. The outer command then sends on, leaving subscribers showing on while the agent is off. A new subscriber sees off and polling never resends the switch state.
- evidence: read
- severity: medium
- size: function
- cause: an outer command publishes its original toggle after a reentrant draw
- confidence: sure

## An around voice advertises a 2D circle before its mix has positions
- where: packages/panel/src/agent.ts:43 (ringOf)
- scenario: Cue a weight from mix.around({ x: 20, y: 20, r: 10 }) before plotting positions, then turn on circles. The current watcher reports the cue area but returns undefined axes, so the compatibility heuristic draws a 2D circle and marks the voice circled even though the engine has no position space for the voice yet. For example, the app can subsequently supply 1D positions, for which there was never a 2D circle to draw.
- evidence: read
- severity: low
- size: function
- cause: undefined axes on a current mix are treated as missing axes support
- confidence: sure

## A refused release can strand a hold on an unlisted mix
- where: packages/panel/src/agent.ts:415 (release)
- scenario: Hold a transport through its listed mix A while it also contains mix B with `listed: false`. Drop A, then have a patch on B call `agent.send({ kind: 'hold', on: false })` during a probe. The command's initial hold check clears the agent's handle and tries to free it. The engine refuses during B's read, and the agent schedules no retry because no registry entry appears held. B's transport remains held after the probe and the panel has lost the handle needed to release it.
- evidence: read
- severity: medium
- size: function
- cause: release checks transport liveness through a registry that excludes unlisted members
- confidence: sure

## A dropped mix's last frame can appear in another mix's plot
- where: packages/panel/src/agent.ts:368 (onFrame)
- scenario: Hold mix A on a transport with a sibling. Have the host probe a shared subject in A, drop A with that frame still pending, and sync the transport. During the pending frame's delivery, checkHold frees the old clock. If the sibling's onWake selects an independent mix B and the same subject, onFrame then uses B's entry with A's frame and emits A's recorded pose after B's sample reset. B should receive only its own samples.
- evidence: read
- severity: medium
- size: function
- cause: the frame source and selection are not checked across hold release
- confidence: sure

## A label refresh can overwrite a newer subject pick made during a page click
- where: packages/panel/src/agent.ts:602 (page picked hook)
- scenario: Arm picking and click subject A in the selected mix. During the click's subject-list refresh, have labelOf send a subject command for known subject B in the same mix. The nested pick publishes B and its backfill, but the click handler checks only the mix ID and then publishes A. The newer pick should stand.
- evidence: read
- severity: low
- size: function
- cause: the click handler checks the mix identity after a callback that can also change the subject
- confidence: sure

## A label exception consumes a valid page pick
- where: packages/panel/src/agent.ts:607 (page picked hook)
- scenario: Arm picking with a working labelOf. Before clicking a known subject in the selected mix, let labelOf start throwing for a different subject in that mix. The page resolves the click to the known subject and disarms, but refreshing all labels throws before pickSubject runs. The hit already has a known subject and can be selected even when another row cannot be relabeled.
- evidence: read
- severity: low
- size: function
- cause: the click completes only after an unrelated list refresh succeeds
- confidence: sure

## The panel's history duration stays stale after a host changes it
- where: packages/panel/src/agent.ts:398 (poll)
- scenario: Open the panel on a taped mix with a 1,000 ms history, then set `mix.historyMs = 5000` as in test/history-length.test.ts. The watcher supplies the new duration, and a new subscriber sees it, but existing panels keep the old mix list through subsequent frames and polls until a grid or registry change happens. The displayed duration should follow the runtime history setting.
- evidence: read
- severity: medium
- size: function
- cause: mix-list invalidation watches grids and registry changes but omits history settings
- confidence: sure

## A stale screen error clears the replacement mix's circle overlay
- where: packages/panel/src/agent.ts:290 (drawCircles)
- scenario: With circles enabled on mix A, have its custom screen mapper select mix B during a draw and then throw. Give B its own drawable circle and let the mapper succeed during the nested draw. As A's draw unwinds, its catch clears the shared overlay after B's circle has already been drawn. The error from A should leave B's newer overlay in place.
- evidence: read
- severity: low
- size: function
- cause: a failed draw clears the overlay without checking whether it was replaced during the callback
- confidence: sure

## Files read

packages/panel/src/agent.ts
packages/panel/src/deliver.ts
packages/panel/src/step.ts

<!-- done: 8 findings, files read: 3 -->
