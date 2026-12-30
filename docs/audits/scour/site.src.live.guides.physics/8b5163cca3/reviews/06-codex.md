## A rewind uses today's lamp positions with yesterday's pointer
- where: site/src/live/guides/patch-library.ts:119 (measure)
- scenario: Move the pointer over an outer lamp on a wide viewport, narrow the viewport enough to change lamp spacing, then seek back in the panel to the hover. The mix records the host pointer, but measure overwrites each subject's x and y in place. The near patch combines the recorded pointer with the new spacing, so the old hover can light a different lamp.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/patch-library/glow.ts
- size: design
- cause: patch inputs split between recorded host fields and mutable subjects
- confidence: sure

## The slider cannot apply its displayed rate to both clocks after a split
- where: site/src/live/guides/frame-loop-grid.ts:111 (rate input handler)
- scenario: Run both clocks at rate 1, set the slider to 0, then use the panel to seek just the capped mix to before the rate change. Raw and grid stay at 0 and the capped mix restores rate 1. The slider shows 0. Clicking its zero end or pressing Home on it leaves the input value unchanged and fires no input event, so the capped lane keeps its separate rate. Applying 0 to both requires moving through another rate first.
- evidence: read
- severity: low
- fix:
- size: function
- cause: a single range thumb represents only the first clock's rate
- confidence: sure

## Fault switches accept edits that vanish on the next panel seek
- where: site/src/live/guides/patch-library.ts:186 (fault toggle handler)
- scenario: Turn on a fault, then hold the lamp mix in the debug panel and seek to before that change. Toggle a fault on the page. The handler replaces the flicker voice and updates the buttons and checker, but the held mix is behind a recorded call, so the new cue and fades are untaped. Seeking away and back drops the edit the controls just accepted.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: tape-changing controls stay enabled during a historical debugger hold
- confidence: sure

## Let go can briefly draw the boxes behind their tidy poses
- where: site/src/live/guides/physics.ts:110 (letGo)
- scenario: Click Let go partway through a Tidy move. The last simulation step has applied the prior frame's authored holds. The click immediately removes the authored poses, restores the simulated weights, and triggers a paint before another step. That paint reads the older poses from Rapier, so moving boxes can jump back before the next simulation step applies the latest holds.
- evidence: read
- severity: low
- fix: packages/rapier/src/physics.ts
- size: design
- cause: input paint exposes the world before the next step applies the last authored pose
- confidence: sure

## A new history branch can leave a completed query pulsing forever
- where: site/src/live/guides/status-lights.ts:91 (send)
- scenario: Let the initial jobs reply complete and seek back to roughly 1 second, when jobs was still fetching. On that earlier frame, start a fresh inbox fetch to branch, then resume. The jobs status and busy voice were restored, but its recorded success is off the new branch and the original QueryClient request was already resolved. Playing the restored jobs reply calls send again, where finish finds no pending entry and returns false. Jobs stays pending and fetching after its reply time, with its busy pulse running until someone fetches jobs again.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: tape restores reply voices but the server closures are single-use
- confidence: sure

## Files read

site/src/live/guides/debugging.ts
site/src/live/guides/frame-loop-grid.ts
site/src/live/guides/patch-library.ts
site/src/live/guides/physics-spots.ts
site/src/live/guides/physics.ts
site/src/live/guides/status-lights.ts

<!-- done: 5 findings, files read: 6 -->
