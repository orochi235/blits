## A boomerang skips the first interval on its return leg
- where: site/src/explainers/kit/playhead.ts:126 (Playhead.sync)
- scenario: Play a 1000 ms boomerang through its turn at 1000 ms, then deliver the next animation frame at 1017 ms → the turn's seek makes the Player require a rebase, and its first reverse sync rebases at 1017 ms and leaves the pose at the turn. The return frame should already be at 983 ms. The forward wrap explicitly anchors at the turning frame's timestamp.
- evidence: read
- severity: medium
- size: function
- cause: reverse clock left unanchored at the turn
- confidence: sure

## Pausing the mix on the return leg sends the explainer back to zero
- where: site/src/explainers/kit/playhead.ts:95 (Playhead.sync)
- scenario: While a boomerang is traveling backward at mid-run, write zero to its mix rate using the same rate setter exercised by playhead.test.ts when changing the return speed → the reverse sync leaves it at the current time, but the rate check treats it as the start, seeks zero, and writes a positive rate. The held pose and zero rate should survive the sync.
- evidence: read
- severity: medium
- size: function
- cause: zero rate treated as return-leg completion
- confidence: sure

## A long frame gap silently pauses an otherwise running explainer
- where: site/src/explainers/kit/playhead.ts:85 (Playhead.sync)
- scenario: Keep a playing explainer focused while a busy main thread delays its next animation frame by 1100 ms → the playhead calls halt and rebases on that frame, dropping elapsed time even though playback stayed on. It should sync the mix for the elapsed time as it does for shorter gaps and as the sync contract promises.
- evidence: read
- severity: medium
- size: function
- cause: host timestamp threshold used as a separate pause decision
- confidence: sure

## Scrubbing to the end of an off-grid run wraps on the first resumed frame
- where: site/src/explainers/kit/playhead.ts:114 (Playhead.sync)
- scenario: Set Score to 175 BPM so its duration falls between sample frames, select Loop, press End on the timeline, then press Play → seekTo parks at the later sample while reporting the exact duration to the slider. The first resumed sync holds that later sample but treats its time as fresh overshoot and wraps immediately. It should hold the end until the next elapsed interval, as it does for frame-aligned runs.
- evidence: read
- severity: medium
- size: function
- cause: parked end sample compared against the unrounded duration
- confidence: sure

## A loop can replay old panel rate changes on subsequent laps
- where: site/src/explainers/kit/playhead.ts:126 (Playhead.sync)
- scenario: In Loop mode, set the mix rate to 2 midway through a lap as in playhead.test.ts, then put it back to 1 before wrapping to an early frame recorded at rate 1 → Player.seek's preserve-rate check sees equal rates and skips the rate write, leaving the old rate changes on the tape ahead without a host rate driving the replay. The next lap can speed up again with no new rate input. A whole-score loop needs the rate write even when the seek restored the same rate, as CLAUDE.md specifies.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/playhead.ts, site/src/explainers/kit/player.ts
- size: function
- cause: conditional rate restoration leaves prior-lap tape ahead
- confidence: sure

## Switching off a shared-name group collapses its voice rows
- where: site/src/explainers/kit/ledger-rows.ts:25 (rows)
- scenario: Use the documented shared-name switch for two voices with the same name and turn the checkbox off → rows emits one placeholder for the switch and drops both matching voices from the other rows. The documented per-voice row layout should keep both entries visible while off, with one checkbox on the first.
- evidence: read
- severity: low
- size: function
- cause: disabled group takes the same path as a group with no matching voices
- confidence: sure

## A multiplicative pose fades differently when selected for the ledger
- where: site/src/explainers/kit/settle.ts:173 (settled)
- scenario: Use the documented mul channel with two 0.5 gain contributions on each of two subjects and select one subject for the ledger → halfway through the blur fade both held poses started at 0.25, but the selected subject displays 0.75 × 0.75 = 0.5625 and the other displays 0.625. Ledger selection should leave stage rendering unaffected. The settle contract says to fade each held pose using the channel's scale.
- evidence: read
- severity: low
- size: function
- cause: multiplicative channel is refolded only for the ledger subject
- confidence: sure


## Loop and boomerang can turn before running an event at an off-grid endpoint
- where: site/src/explainers/kit/playhead.ts:119 (Playhead.sync)
- scenario: Use the end event exercised by playhead.test.ts on a 1010 ms scene, a duration also exercised by that suite. If a browser frame arrives at score time 1012 ms, Player.sync processes sample 1000 ms and leaves the 1010 ms event pending. Loop and Boomerang turn immediately, so neither passes the 1016.67 ms sample that accepts the event. Once explicitly seeks through that sample and runs the event.
- evidence: read
- severity: medium
- size: function
- cause: repeat boundary checked against continuous time before the final event sample
- confidence: sure

## A loop cannot restart when a slow frame ages its opening out of history
- where: site/src/explainers/kit/playhead.ts:126 (Playhead.sync)
- scenario: Run the 400 ms ledgered loop from playhead.test.ts at its tested rate of 2 and get a 900 ms browser frame gap just before the first wrap → the sync crosses the end and advances more than the 1400 ms history window, but the gap is below Playhead's halt threshold. The wrap seeks an early lap position that has already aged out, stays at or beyond the end, and keeps attempting wraps. Playback should restart when the opening is gone.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/playhead.ts, site/src/explainers/kit/player.ts
- size: design
- cause: wrap assumes the target survives the sync that crossed the end
- confidence: likely

## Files read
site/src/explainers/kit/ledger-rows.ts
site/src/explainers/kit/players.ts
site/src/explainers/kit/playhead.ts
site/src/explainers/kit/scene.ts
site/src/explainers/kit/settle-ms.ts
site/src/explainers/kit/settle.ts
<!-- done: 9 findings, files read: 6 -->
