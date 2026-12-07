## Double hit throws before the first frame
- where: site/src/live/examples/hit-flash.ts:192 (hit)
- scenario: Activate Double hit after the device setup installs its handler but before the first animation frame → the immediate cue is accepted but the second cue passes NaN as its start and throws, so the pair is never scheduled.
- evidence: read
- severity: low
- size: function
- cause: uninitialized transport timestamp
- confidence: sure

## Rapid hits silently drop flash layers
- where: site/src/live/examples/hit-flash.ts:151 (choose)
- scenario: Rapidly activate Double hit five times within a flash window with Auto off → up to ten layers reach the middle creature at once, but the eight-layer stack omits later flashes and shows the wrong inversion.
- evidence: read
- severity: medium
- size: design
- cause: fixed stack capacity with unrestricted cues
- confidence: sure

## Switching hit modes leaves the old Auto mixes running
- where: site/src/live/examples/hit-flash.ts:147 (choose)
- scenario: Leave Auto on and switch blend modes repeatedly → close only removes each old mix from the panel. The transport still synchronizes every old looping mix and retains its subjects and engine alongside the current one, so work and memory grow with each switch.
- evidence: read
- severity: medium
- size: function
- cause: closing without dropping the transport member
- confidence: sure

## Seeking before a manual look does not restore automatic scheduling
- where: site/src/live/examples/light-board.ts:290 (manual look click handler)
- scenario: Let the show run, click a manual look, then seek to before that click in the panel → the tape restores the automatic voices but the manual click's untaped running flag stays false. The board's Auto indicator reads its pending voices while its scheduler stays disabled.
- evidence: read
- severity: medium
- size: design
- cause: scheduler state kept outside the history tape
- confidence: sure

## Retired looks are removed while the tape can still restore them
- where: site/src/live/examples/light-board.ts:246 (take)
- scenario: Select more than sixteen looks within the history window, with the oldest fully faded by the time of a later selection, then seek back to that oldest look → the mix restores its voices but the button lookup and the manual transition handler no longer know about them. Selecting a different look from the restored frame can leave the old spots playing.
- evidence: read
- severity: medium
- size: design
- cause: count-based eviction of seekable look records
- confidence: sure

## Rapid look changes exceed the spot stack capacity
- where: site/src/live/examples/light-board.ts:39 (BOARD)
- scenario: Click Chase three times in quick succession, allowing each incoming look to rise briefly before the next click → at cells where the beams overlap, up to nine spots can still have positive opacity during the 900 ms fades. The six-layer stack drops newer spot contributions, so the visible transition loses lights.
- evidence: read
- severity: medium
- size: design
- cause: fixed stack capacity with overlapping outgoing looks
- confidence: sure

## Focus settling cuts future history after seeking back
- where: site/src/live/examples/light-board.ts:361 (start)
- scenario: Seek back in the debug panel, release its hold at the earlier position, and switch windows while a restored voice is live and later calls are still on the tape → the focus-settle fade writes at the restored time and cuts those calls. This also affects hit flashes and disc mixes, which opt into the same settling behavior.
- evidence: read
- severity: medium
- fix: site/src/live/examples/hit-flash.ts, site/src/live/examples/stack-order.ts
- size: line
- cause: settling enabled during history replay
- confidence: sure

## A paused board retains every look cued during the pause
- where: site/src/live/examples/light-board.ts:244 (take)
- scenario: Pause the board and repeatedly select looks → the clock never advances through the outgoing fades, so the oldest look cannot become done and the length check removes nothing. Each click retains another record and makes subsequent clicks and frames scan a longer list.
- evidence: read
- severity: medium
- size: design
- cause: history bookkeeping depends on the oldest fade completing
- confidence: sure

## Swapping or changing blend mode leaves both old disc mixes running
- where: site/src/live/examples/stack-order.ts:324 (rebuild)
- scenario: Repeatedly swap neighboring discs or select blend modes → each change closes the old two mixes in the panel and destroys their grids, but their looping voices remain members of the shared transport. It keeps synchronizing and retaining every old pair.
- evidence: read
- severity: medium
- size: function
- cause: closing without dropping transport members
- confidence: sure

## Pausing can freeze a difference percentage from an earlier image
- where: site/src/live/examples/stack-order.ts:368 (frame callback)
- scenario: On a WebGPU browser, run an ordered mode such as Difference and pause between two 250 ms sample boundaries → the canvases freeze at the current phase, while the percentage remains the measurement from the start of the current bucket indefinitely. A panel seek within that bucket likewise leaves the old measurement on screen.
- evidence: read
- severity: low
- size: function
- cause: time-bucket cache ignores pause and seek
- confidence: sure

## Rebuilding the discs releases the panel's transport hold
- where: site/src/live/examples/stack-order.ts:325 (rebuild)
- scenario: Hold the transport in the debug panel and then swap neighboring discs in the demo → rebuild unregisters the last listed mix before registering a replacement, which automatically frees the transport hold. The same happens when changing blend mode in either disc order or Hit flash.
- evidence: read
- severity: low
- fix: site/src/live/examples/hit-flash.ts
- size: function
- cause: removing the last listed mix before registering replacements
- confidence: sure

## Files read

site/src/live/examples/hit-flash.ts
site/src/live/examples/light-board.ts
site/src/live/examples/stack-order.ts

<!-- done: 11 findings, files read: 3 -->
