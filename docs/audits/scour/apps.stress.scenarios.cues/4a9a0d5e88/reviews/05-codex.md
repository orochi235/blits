## BACK's outgoing cue disappears at the canceled follow's start in the model
- where: apps/stress/src/scenarios/cues/model.ts:107 (step)
- scenario: Press BACK while the current cue has a pending follow due within 1,500 ms. The scenario cancels the pending follow and puts the outgoing cue into an explicit 1,500 ms fade. The model removes the pending follow but keeps its predecessor's old out time, so the expected level and hue lose the outgoing contribution before that fade ends. Blits skips an anchored out once a voice is already fading.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: scheduled out takes precedence over a manual fade in the oracle
- confidence: sure

## A cues run retains every frame and every generated operator action
- where: apps/stress/src/scenarios/cues/scenario.ts:171 (step)
- scenario: Run cues with a large CLI frame count. Each step retains a fresh array with two doubles per fixture until the run ends. At the default 48 fixtures that is 768 MB of values alone per million frames, plus array and map overhead. The script also retains all generated operations as the run goes on. The check only reports the first failure per value, which can be captured while stepping with bounded recent action context.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/cues/script.ts
- size: design
- cause: post-run oracle replay requires complete frame and action logs
- confidence: sure

## The cues mix has no history for panel seeking
- where: apps/stress/src/scenarios/cues/scenario.ts:40 (cues)
- scenario: Open the cues demo with the debug panel and try to seek back over a GO, BACK, or fader move. The named mix is created without history, so it cannot reconstruct those earlier frames as required by CLAUDE.md.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: mix setup omits seek history
- confidence: sure

## Follow statistics omit follows before BACK and at the end of a run
- where: apps/stress/src/scenarios/cues/scenario.ts:103 (go)
- scenario: Let a follow start and check stats before another GO. The follow remains uncounted. If BACK is the next button, it replaces the chain, so the follow is lost from the count permanently. A run ending after a follow also reports too few follows.
- evidence: read
- severity: low
- fix:
- size: function
- cause: counting starts only when GO retires the old chain
- confidence: sure

## Fixture bars vanish or overlap when their fixed gaps consume the canvas
- where: apps/stress/src/scenarios/cues/view.ts:14 (draw)
- scenario: Set the browser demo size to 5 on an 800 CSS-pixel canvas. With 240 fixtures, the gaps alone require 964 pixels. The renderer sends negative widths to fillRect, which draws backward instead of showing the intended strip. At exactly zero width the fixtures disappear.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fixed gaps exceed the available drawing width
- confidence: sure

## Scripted button timing drifts after an interrupted follow chain
- where: apps/stress/src/scenarios/cues/script.ts:82 (press)
- scenario: Generate a GO whose next cue follows after a delay, and generate the next button press before that follow starts. The generator already advanced its pointer through the pending follow. The desk still sees the preceding cue as current, so the next GO starts the follow itself while the generator budgets time from the cue after it. Later presses can continue to use the wrong fades and follow delays.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: scheduling assumes every follow has started before the next button press
- confidence: sure

## The mid-fade workload can schedule GO during a follow delay
- where: apps/stress/src/scenarios/cues/script.ts:87 (press)
- scenario: A 500 ms cue has a follow delayed by 1,800 ms with a 700 ms fade. The short timing branch can select a GO 1,500 ms into the 3,000 ms chain. At that point the first cue is frozen and the follow is pending, so the intended mid-fade press exercises neither a running fade nor a retarget at speed.
- evidence: read
- severity: low
- fix:
- size: function
- cause: picks from total chain duration including idle follow delays
- confidence: sure

## Pausing the panel keeps advancing the cues demo's operator script
- where: apps/stress/src/scenarios/cues/scenario.ts:161 (step)
- scenario: Pause the cues mix in the debug panel before an upcoming GO or fader move. The browser still calls step with increasing frame numbers, so the demo issues GO, BACK and fader writes while mix time stands still. The browser also restarts the scenario at its frame limit while the panel is paused. CLAUDE.md requires the mix clock to govern the demo.
- evidence: read
- severity: medium
- fix: apps/stress/src/main.ts
- size: design
- cause: browser frame counter drives operator actions and restarts independently of mix time
- confidence: sure

## Files read

apps/stress/src/scenarios/cues/model.ts
apps/stress/src/scenarios/cues/scenario.ts
apps/stress/src/scenarios/cues/script.ts
apps/stress/src/scenarios/cues/view.ts

<!-- done: 8 findings, files read: 4 -->
