## Home's voice switches can undo themselves during boomerang playback
- where: site/src/explainers/kit/player.ts:394 (Player.reverse)
- scenario: Turn Wave off in Home midway through the default boomerang and wait for the return leg to cross the toggle. The engine seeks to recorded frames where Wave's weight was still on. Player.reverse does that under own, so the seek callback leaves sought false and follow never restores the switch. Wave contributes again while its checkbox remains off.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: reverse tape reads bypass the switch overlay
- confidence: sure

## Reverse playback reports the wrong time inside a simulated hidden interval
- where: site/src/explainers/kit/player.ts:408 (Player.reverse)
- scenario: Let the plain hidden-tab explainer boomerang back into its skipped frames. follow subtracts the initial mix clock offset to find the correct explainer frame, but reverse computes its returned time with a zero offset when that hidden frame has no nows entry. Playhead uses the returned time for the timeline, placing it a sample ahead of the frame while the scene is hidden.
- evidence: read
- severity: low
- fix:
- size: function
- cause: reverse discards the lead resolved by follow
- confidence: sure

## The end mark moves off the end of the score when the debugger changes speed
- where: site/src/explainers/kit/player.ts:340 (Player.sync)
- scenario: Start a scene with no events, then set the debugger rate to 2 before reaching its end. The player has already announced end for a future host timestamp at the original speed. Announcements stay pinned to host time, so the mix-time position of that mark moves beyond the score's end while the playhead still turns at the configured duration. Setting the rate before announcement also fails because placement adds mix milliseconds directly to a host timestamp.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: score endpoint stored in host time
- confidence: sure

## A voice toggle leaves the current trace sample stale
- where: site/src/explainers/kit/player.ts:366 (Player.setVoiceEnabled)
- scenario: Play the Voice explainer scene through Player, which exposes both its recorded envelope and its ledger, and call setVoiceEnabled with the voice name and false while paused. Player immediately re-probes the pose and solo contribution but keeps the pre-toggle trace entry at that same sample. The returned frame shows the changed pose against an old trace value until playback syncs and records again, so a paused display can keep the discrepancy indefinitely.
- evidence: read
- severity: low
- fix:
- size: function
- cause: toggle re-probe skips recording
- confidence: sure

## Scrubbing forward into unplayed time stalls at a non-unit debugger rate
- where: site/src/explainers/kit/player.ts:496 (Player.step)
- scenario: Play an explainer briefly, set its mix to half speed in the debugger, and scrub ahead to an unplayed portion of the score. Each offline step adds one host sample interval but expects the full interval to have elapsed on the mix. The first half-speed sample stays in the previous frame, so step follows it and aborts the seek. The slider lands near its old position instead of sampling up to the requested time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: offline stepping assumes a unit clock rate
- confidence: sure

## Files read

site/src/explainers/kit/inert.ts
site/src/explainers/kit/player.ts
site/src/explainers/kit/release.ts
site/src/explainers/kit/voice-switches.ts

<!-- done: 5 findings, files read: 4 -->
