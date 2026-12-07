## The cues mix has no history for the debug panel to seek
- where: apps/stress/src/scenarios/cues/scenario.ts:40 (cues)
- scenario: Create the cues mix before a debugger supplies registry-wide history, then try to seek backward after a GO or BACK. The mix has no history of those voices to seek. CLAUDE.md requires demos to configure mix history so the panel can seek them.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: missing mix history
- confidence: sure

## The operator schedule advances past follows it interrupted
- where: apps/stress/src/scenarios/cues/script.ts:82 (press)
- scenario: A GO starts a cue with a follow due late in the chain, and the early-press path puts the next button press before that follow starts. The script has already advanced its pointer through the entire chain, so it times the next GO using the wrong cue or emits BACK while the live desk is still on cue zero and ignores it. Later press timings continue from the incorrect pointer.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: eager advancement through pending follows
- confidence: sure

## Fixture bars overlap on narrow canvases and at larger sizes
- where: apps/stress/src/scenarios/cues/view.ts:14 (draw)
- scenario: At the default 48 fixtures on a 180 px canvas, the 196 px reserved for gaps makes every bar's width negative. Canvas draws negative widths to the left, so the stage no longer renders the intended strip. A large workload size can trigger the same result on a desktop canvas.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: fixed gaps can exceed available width
- confidence: sure

## The frame archive grows for the entire cues run
- where: apps/stress/src/scenarios/cues/scenario.ts:171 (step)
- scenario: Run cues for one million frames at the default size. The scenario retains about 768 MB of pose values alone, plus a typed array and map entry per frame, even though the check reports at most one failure for each channel of each fixture. A long stress run can exhaust memory from the checker archive before it can report on the mix.
- evidence: read
- severity: medium
- fix: —
- size: design
- cause: deferred comparison retains every full pose
- confidence: sure

## BACK's reference fade is cut short by a canceled follow
- where: apps/stress/src/scenarios/cues/model.ts:107 (step)
- scenario: Press BACK on cue 1 while cue 2 is still pending and due in 300 ms. The scenario cancels cue 2 and starts a 1,500 ms fade on cue 1. Once the manual fade is active, the mix ignores the pending anchored out. The model cancels cue 2 but still drops cue 1 at its old follow time, making the checker report a level or hue disagreement for the remaining 1,200 ms.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: canceled follow leaves the old out deadline in the model
- confidence: sure

## The follows counter omits chains replaced by BACK and lags active chains
- where: apps/stress/src/scenarios/cues/scenario.ts:103 (go)
- scenario: Let a follow start and sample window stats before the next button press. The cue index has advanced but the follows count has not. If the next button is BACK, it replaces the chain and the started follow is never counted, even on later GO presses.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: follows counted only when GO replaces a chain
- confidence: sure

## The generated show retains all past operator actions
- where: apps/stress/src/scenarios/cues/script.ts:61 (show)
- scenario: Run a long cues session while the faders keep moving. Each slider move writes a separate action and map entry for each affected frame, and no old entry is evicted. The checker reuses the same accumulated script, so even eliminating its pose archive leaves memory growing with the run.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/cues/scenario.ts
- size: design
- cause: lazy generation keeps an append-only action map
- confidence: sure

## The browser desk advances on its frame counter while the mix is paused
- where: apps/stress/src/scenarios/cues/scenario.ts:160 (step)
- scenario: Set the cues mix rate to zero before the first GO. The browser keeps sending numbered frames, and frame 60 still presses GO. Later presses can retire or replace those voices while the mix clock is stationary. On resume the desk has advanced through actions that should have waited for mix time. The synthetic frame timeline is appropriate for the command-line stress run, but using it to drive the browser demo violates CLAUDE.md's clock rule.
- evidence: read
- severity: medium
- fix: apps/stress/src/main.ts
- size: design
- cause: demo action timing comes from the runner's frame number
- confidence: sure

## Files read
apps/stress/src/scenarios/cues/model.ts
apps/stress/src/scenarios/cues/scenario.ts
apps/stress/src/scenarios/cues/script.ts
apps/stress/src/scenarios/cues/view.ts

<!-- done: 8 findings, files read: 4 -->
