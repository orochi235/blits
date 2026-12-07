## The reference keeps raising a BACK cue after its fade-out starts
- where: apps/stress/src/scenarios/cues/model.ts:115 (step)
- scenario: A Show with three GOs followed by two successful BACKs 750 ms apart sends the first BACK cue out halfway through its rise, at incoming weight 0.5. The model keeps increasing that factor during the fade-out, while blits holds it at 0.5 and applies the outgoing ramp to that held weight. The stock button generator spaces BACK presses far enough apart to avoid this.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fade-in sampled at frame time instead of fade-out start
- confidence: sure

## The browser's cue clock advances by a fixed interval per rendered frame
- where: apps/stress/src/scenarios/cues/scenario.ts:166 (step)
- scenario: Open the cues demo on a 120 Hz display or let rendering drop to 30 Hz. The synthetic timestamp advances by 16.67 ms per callback, so a BACK crossfade takes roughly 0.75 s or 3 s of wall time instead of 1.5 s. The browser demo should sync to the host timestamp under CLAUDE.md while the deterministic stress runner can keep its fixed input.
- evidence: read
- severity: medium
- fix: apps/stress/src/main.ts, apps/stress/src/scenario.ts, apps/stress/src/scenarios/cues/model.ts, apps/stress/src/scenarios/cues/script.ts
- size: design
- cause: frame counter used as the browser clock
- confidence: sure

## The cues mix omits the history required for panel scrubbing
- where: apps/stress/src/scenarios/cues/scenario.ts:40 (cues)
- scenario: Play through a GO that retires the preceding cue, then seek back in the debug panel. The mix has no configured history tape to restore the retired cue and its controls. CLAUDE.md requires demos with seekable mixes to configure history.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: history omitted from mix options
- confidence: sure

## A long stress run holds every frame's complete output until check
- where: apps/stress/src/scenarios/cues/scenario.ts:169 (step)
- scenario: At size 1, a CLI run with one million frames retains at least 768 MB of numeric payload in recorded, plus a million arrays and their map entries. The run can exhaust memory before validation even though check only emits the first mismatch per fixture channel.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: unbounded frame snapshots
- confidence: sure

## BACK discards completed follows before they can enter the follows statistic
- where: apps/stress/src/scenarios/cues/scenario.ts:156 (back)
- scenario: GO starts a chain, an automatic follow starts, and the next operator action is BACK. BACK replaces the chain and the subsequent GO never counts the completed follow. The same follow is also missing from stats sampled while the chain is still active, since only GO credits it.
- evidence: read
- severity: low
- fix:
- size: function
- cause: follow accounting deferred until GO
- confidence: sure

## Interrupting an automatic chain puts the button scheduler ahead of the desk
- where: apps/stress/src/scenarios/cues/script.ts:82 (press)
- scenario: Cue A has a long fade and B follows its coast. The generator picks a short interval that lands before B starts, but already advances pointer to B. If the next button is GO, the desk takes B while the generator schedules that press as if it took C. A long wait selected for C can then interrupt a much longer B fade, and later BACK eligibility can also use the wrong cue index.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pointer advances through follows before they start
- confidence: sure

## The cue sheet keeps old operator actions for the lifetime of a run
- where: apps/stress/src/scenarios/cues/script.ts:61 (show)
- scenario: A long sequential CLI run keeps adding every individual fader step to ops, even after those frames have played. The look-ahead limits future generation only. Heap use grows with elapsed frames, and the script keeps doing so independently of whether the scenario retains fixture snapshots.
- evidence: read
- severity: low
- fix: apps/stress/src/scenarios/cues/scenario.ts
- size: design
- cause: replay and recent diagnostics read an unbounded action map
- confidence: sure

## Fixed gaps make fixture strips collapse and overlap on narrow canvases
- where: apps/stress/src/scenarios/cues/view.ts:14 (draw)
- scenario: The default 48 fixtures need 196 px for gaps alone. On a 196 px canvas their rectangles have zero width. At 180 px their widths are negative, and on a 400 px canvas at size 5 the backward rectangles are wider than the distance between fixtures and overlap. The fixture layout should still fit within the available width.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: fixed gap budget can exceed canvas width
- confidence: sure

## The reference cuts off a BACK fade at a cancelled follow's start
- where: apps/stress/src/scenarios/cues/model.ts:107 (step)
- scenario: GO starts cue 1 with cue 2 due to follow in 500 ms. BACK cancels the pending follow and starts a 1500 ms crossfade. The model still drops cue 1 at the old follow boundary, 500 ms into the crossfade. Blits keeps a voice already fading on its manual fade, so cue 1 should still contribute at that point and fade to zero over the full 1500 ms.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: superseded follow cutoff survives BACK
- confidence: sure

## Files read

apps/stress/src/scenarios/cues/model.ts
apps/stress/src/scenarios/cues/scenario.ts
apps/stress/src/scenarios/cues/script.ts
apps/stress/src/scenarios/cues/view.ts

<!-- done: 9 findings, files read: 4 -->
