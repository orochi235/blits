## A boomerang drops the elapsed time past its return to the start
- where: site/src/explainers/kit/playhead.ts:93 (Playhead.sync)
- scenario: A 1,000 ms boomerang is at 10 ms on the way back. The next browser frame arrives 25 ms later. The reverse sync reaches the start, and the playhead seeks to zero and rebases there. It draws 0 ms and loses the 15 ms that should have carried it into the forward leg.
- evidence: read
- severity: medium
- size: function
- cause: reverse boundary discards overshoot
- confidence: sure

## A debugger pause during the reverse leg resets the boomerang
- where: site/src/explainers/kit/playhead.ts:95 (Playhead.sync)
- scenario: Set the main mix's rate to 0 in the panel while a boomerang is partway back. The next reverse sync can still be at a positive score time, but the rate check treats zero as a tape boundary. The playhead seeks to 0 and writes its saved positive rate. The debugger's pause should hold the current position.
- evidence: read
- severity: medium
- size: function
- cause: stopped rate treated as exhausted tape
- confidence: sure

## Scrubbing backward during a boomerang can restart it at zero
- where: site/src/explainers/kit/playhead.ts:65 (Playhead.seek)
- scenario: During a boomerang's reverse leg, drag the explainer timeline back to a previously recorded forward frame at 500 ms, then press Play. The seek restores that frame's positive rate, but leaves the playhead's direction set to reverse. The next sync mistakes the restored rate for the tape running out and restarts at zero instead of resuming at the scrubbed position.
- evidence: read
- severity: medium
- size: function
- cause: seek restores the mix rate without reconciling playhead direction
- confidence: sure

## A repeat can skip an event scheduled at a fractional end time
- where: site/src/explainers/kit/playhead.ts:119 (Playhead.sync)
- scenario: A scene schedules its final event at its 1,010 ms endpoint. The last accepted grid frame was at 1,000 ms and the next browser sync arrives at score time 1,012 ms. The player still processes the 1,000 ms frame, so the event is pending. Loop playback immediately seeks back, and boomerang playback reverses to 1,008 ms. The final event should run before either repeat turns.
- evidence: read
- severity: medium
- size: function
- cause: repeat boundary uses fractional time before the last event's accepting frame
- confidence: sure

## The playhead documents the wake subscription as a seek subscription
- where: site/src/explainers/kit/playhead.ts:148 (Playhead.onWoken)
- scenario: A caller following the comment registers onWoken to update a paused view in response to panel seeks. The method delegates to the main mix's wake listener, which also runs on unrelated clock changes. The actual seek subscription is onSought.
- evidence: read
- severity: low
- size: line
- cause: wrong callback documented
- confidence: sure

## The twin explainer runs on a separate clock
- where: site/src/explainers/kit/players.ts:39 (usePlayers)
- scenario: Open the Time explainer's paired hidden-tab comparison and change the rate of one run in the panel. The independently constructed players have separate clocks, so the change only reaches one and the comparison drifts. CLAUDE.md requires the mixes in a demo to share a transport.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts, site/src/explainers/kit/Explainer.tsx, site/src/explainers/Time.tsx
- size: design
- cause: twin player creates its own clock
- confidence: sure

## Focus settling bypasses the scene mixes' gains
- where: site/src/explainers/kit/settle.ts:140 (settled)
- scenario: Blur the window while Home is playing. The swatches fade toward their rest poses, but the listed scene mix still probes at full gain. The kit scales folded snapshots in JavaScript after probing, whereas CLAUDE.md requires focus settling to change each mix's gain so the engine and panel see the result.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/player.ts
- size: design
- cause: fade applied to render snapshots instead of mix gain
- confidence: sure

## Files read

site/src/explainers/kit/ledger-rows.ts
site/src/explainers/kit/players.ts
site/src/explainers/kit/playhead.ts
site/src/explainers/kit/scene.ts
site/src/explainers/kit/settle-ms.ts
site/src/explainers/kit/settle.ts

<!-- done: 7 findings, files read: 6 -->
