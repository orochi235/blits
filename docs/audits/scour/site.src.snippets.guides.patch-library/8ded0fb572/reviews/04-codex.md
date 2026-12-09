## Unmounting from the draw callback leaves the animation running
- where: site/src/snippets/guides/patch-library/app.ts:32 (mountLamps)
- scenario: A draw callback removes the lamp view and calls the returned cleanup → cleanup cancels the frame already executing, then the callback returns and the loop schedules another frame. The removed lamps can still be drawn and the frame loop retains them after unmount.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/patch-library/app.ts
- size: function
- cause: unconditional rescheduling after reentrant cleanup
- confidence: sure

## The lamp example advances its animation across focus loss
- where: site/src/snippets/guides/patch-library/app.ts:30 (mountLamps)
- scenario: Switch to another tab while the lamps pulse → the loop never fades the voices to rest over 400 ms or rebases on return. When the browser resumes animation frames, the mix counts the gap and the pulse can jump. CLAUDE.md requires the demo focus lifecycle.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/patch-library/app.ts
- size: function
- cause: raw animation loop bypasses focus settling
- confidence: sure

## Lamps react to a pointer position before the app receives one
- where: site/src/snippets/guides/patch-library/app.ts:13 (mountLamps)
- scenario: Mount a lamp at viewport position (50, 0) while the pointer is elsewhere and has not moved since mounting → the proximity patch adds 0.75 glow for the fabricated pointer at (0, 0). The app should wait for a pointer position before adding proximity glow.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/patch-library/app.ts
- size: line
- cause: origin used as the initial pointer position
- confidence: sure

## Lamps added after mounting draw without any proximity response
- where: site/src/snippets/guides/patch-library/app.ts:21 (mountLamps)
- scenario: Mount a mutable lamp list, then push a new lamp when the view adds one → the frame loop draws the new lamp with the pulse, but the proximity voice only reaches the identities captured at cue time. Moving the pointer over the new lamp never produces the same response as over the original lamps.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/patch-library/app.ts
- size: line
- cause: fixed cue membership paired with live draw membership
- confidence: sure

## Lamp history omits the pointer positions that produced earlier poses
- where: site/src/snippets/guides/patch-library/app.ts:17 (mountLamps)
- scenario: Move the pointer over a lamp, then move it away and inspect the earlier frame with the history-backed projection → the pulse reads at the selected time but the proximity patch uses the current pointer, so the earlier glow is missing. The tape records touch calls but the history needs inputs enabled to capture the pointer values.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/patch-library/app.ts
- size: line
- cause: history input recording disabled
- confidence: sure

## Files read
site/src/snippets/guides/patch-library/app.ts
site/src/snippets/guides/patch-library/check.ts
site/src/snippets/guides/patch-library/glow.ts

<!-- done: 5 findings, files read: 3 -->
