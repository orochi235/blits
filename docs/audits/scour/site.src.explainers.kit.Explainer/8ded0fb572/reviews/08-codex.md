## Twin comparisons run on two independent transports
- where: site/src/explainers/kit/Explainer.tsx:199 (ExplainerBody)
- scenario: In Time's rebase comparison, hold or change the speed of the main mix in the debugger while playback runs. The main and twin receive the same host timestamp but advance their independent transports, so their comparison can show different run times despite the shared-clock contract. CLAUDE.md requires several mixes in one demo to share a transport.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/players.ts, site/src/explainers/kit/player.ts, site/src/explainers/kit/playhead.ts
- size: design
- cause: shared timestamp substituted for shared playback clock
- confidence: sure

## Boomerang runs its own reverse playback clock
- where: site/src/explainers/kit/Explainer.tsx:198 (ExplainerBody)
- scenario: Let any explainer reach the end in the default Boomerang mode, then change the mix's rate during the return. The frame loop delegates to Playhead.sync, whose reverse branch derives each seek from wall-clock elapsed time and its own reversingAt timestamp, bypassing the mix's rate. CLAUDE.md requires the mix to keep time and speed to go through its rate.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/playhead.ts, site/src/explainers/kit/player.ts
- size: design
- cause: reverse position integrated from host timestamps
- confidence: sure

## The focus fade changes displayed values outside the demo mixes
- where: site/src/explainers/kit/Explainer.tsx:230 (ExplainerBody)
- scenario: Blur a playing explainer while its channels are active. Its live scores are paused and a separate mix animates a scalar which settledOf applies to copies of the poses. The stage and ledger fade but the scene mixes in the debugger still hold their original values. CLAUDE.md requires the demo voices to fade through blits on focus changes.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/settle.ts, site/src/explainers/kit/players.ts, site/src/explainers/kit/player.ts
- size: design
- cause: focus transition applied after probing
- confidence: sure

## Debugger polling stops while a playing explainer is paused by blur
- where: site/src/explainers/kit/Explainer.tsx:217 (ExplainerBody)
- scenario: With the explainer visible and playing, switch focus to a separate debugger window and seek its mix. The frame loop stops because focused becomes false, but the paused polling effect also stops because playing stays true. The visible stage and timeline keep displaying the old frame until focus returns.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: polling keyed to play intent instead of active playback
- confidence: sure

## A main debugger seek overwrites an independently paused twin's time
- where: site/src/explainers/kit/Explainer.tsx:221 (ExplainerBody)
- scenario: Pause the Time twin comparison, move the twin in the panel, then move the main mix on a later frame. The main reports a moved frame and the twin reports null because its position has not changed again. show falls back to seeking the twin to the main time, discarding the twin's debugger position. When both moves are detected on the same frame, the code keeps both debugger positions.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unchanged twin frame treated as a request to seek
- confidence: sure

## Starting a touch scrub can clear its own drag state
- where: site/src/explainers/kit/Timeline.tsx:132 (Timeline)
- scenario: On a touchscreen, start a horizontal drag on a rendered track's SVG. The touch initially receives implicit capture on the hit SVG element. Once horizontal slop is crossed, the slider transfers capture to its outer div. The old SVG target's lostpointercapture bubbles to that div with the same pointer ID, so the handler clears the active press and subsequent moves and release no longer seek.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: capture loss from a descendant treated as loss of the slider's capture
- confidence: sure

## Space over the debug panel's buttons controls the demo instead
- where: site/src/explainers/kit/space.ts:24 (onKey)
- scenario: Open the site's debug panel and tab to a clock button while a demo is visible. The composed keydown reaches window retargeted to the panel's shadow host, so closest() cannot see the button. The demo handler prevents the Space default and toggles the demo, stealing the panel button's keyboard activation.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: interactive target detection ignores the composed event path
- confidence: sure

## Number-line ticks can draw several labels at exactly the same position
- where: site/src/explainers/kit/draw.ts:87 (numberLine)
- scenario: Use the 400 px wide axis and the documented clamped placement function place(v) = v * 2 over 0–10, as in draw.test.ts. The ticks 6, 8, and 10 all clamp to the right edge. Their labels are painted on top of one another. Tick spacing needs to account for the placed coordinates.
- evidence: read
- severity: low
- fix:
- size: function
- cause: tick selection measures spacing before placement and clamping
- confidence: sure

## Files read
site/src/explainers/kit/Explainer.tsx
site/src/explainers/kit/Timeline.tsx
site/src/explainers/kit/draw.ts
site/src/explainers/kit/hooks.ts
site/src/explainers/kit/ink.ts
site/src/explainers/kit/space.ts

<!-- done: 8 findings, files read: 6 -->
