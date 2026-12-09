## Cleanup from inside draw leaves the frame loop alive
- where: site/src/snippets/guides/patch-library/app.ts:33 (mountLamps)
- scenario: A draw callback removes the lamps and calls the documented cleanup function while rendering the first lamp. Cleanup cancels the frame already being executed, so the callback still draws the remaining lamps and schedules another frame. The removed lamps should stop drawing and the loop should release them.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frame callback reschedules unconditionally after cleanup
- confidence: sure

## Seeking the demo does not restore pointer-driven glow
- where: site/src/snippets/guides/patch-library/app.ts:17 (mountLamps)
- scenario: Move the pointer near a lamp, move it away, and immediately seek to the earlier frame in the debug panel. The near patch reads the live pointer and the lamp stays dimmer than it was on the earlier frame. The history option needs inputs enabled for blits to record the host fields declared in the patch's reads.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: history omits input recording
- confidence: sure

## The lamp loop skips blur settling and clock rebasing
- where: site/src/snippets/guides/patch-library/app.ts:30 (mountLamps)
- scenario: Switch focus to another window while the lamps are pulsing and then return. The bare animation frame loop never fades the voices to rest on blur. If the browser suspends frames while away, the first frame on return also syncs across that gap. The repository requires the demo loop's blur settle and resume rebase behavior.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: bare animation frame loop bypasses demo focus handling
- confidence: sure

## Pointer proximity silently assumes viewport-relative lamp coordinates
- where: site/src/snippets/guides/patch-library/app.ts:24 (mountLamps)
- scenario: Follow the guide by passing lamps and a draw callback that draws a lamp at (50, 50) in a canvas whose left edge is at viewport x=300. Point directly at the lamp at clientX=350. The near patch sees an x distance of 300 and contributes zero glow at the lamp center. The mount API needs a shared coordinate space for the pointer and lamps, or an explicit viewport-coordinate requirement.
- evidence: read
- severity: medium
- fix: site/src/pages/guides/patch-library.mdx, site/src/snippets/guides/patch-library/glow.ts
- size: design
- cause: undocumented coordinate space for lamp positions
- confidence: sure

## Files read
site/src/snippets/guides/patch-library/app.ts
site/src/snippets/guides/patch-library/check.ts
site/src/snippets/guides/patch-library/glow.ts
<!-- done: 4 findings, files read: 3 -->
