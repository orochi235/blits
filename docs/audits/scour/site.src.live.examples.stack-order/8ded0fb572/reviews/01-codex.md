## Rapid Double hit presses silently discard flashes
- where: site/src/live/examples/hit-flash.ts:151 (choose)
- scenario: With Auto off, press Double hit five times within roughly 250 ms using repeated keyboard activation. All ten flashes can overlap on the center creature, but at most eight contribute, so the displayed composite omits hits the demo accepted.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed stack capacity with unrestricted cue admission
- confidence: sure

## Double hit can throw before the first animation frame
- where: site/src/live/examples/hit-flash.ts:192 (hit)
- scenario: After the device promise installs the click handlers, activate Double hit before the transport's first frame, for example while the browser delays animation frames. The first cue is added and the delayed cue throws because the transport timestamp is still NaN.
- evidence: read
- severity: low
- fix:
- size: function
- cause: delayed cue uses an uninitialized host timestamp
- confidence: sure

## Rewinding the running light board can discard the recorded show ahead
- where: site/src/live/examples/light-board.ts:351 (start frame callback)
- scenario: While Auto is running, seek back with the panel to a point just before it replenished the look queue. One scheduled look is still pending and a second is parked by history. As soon as that parked entry is dropped and the pending count falls below two, the frame schedules a replacement and branches the tape, so a subsequent forward seek can lose the recorded look and any later manual selection.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: frame-driven replenishment mutates the mix during history playback
- confidence: likely

## The light board's playback mode does not rewind with its voices
- where: site/src/live/examples/light-board.ts:228 (start)
- scenario: Select a manual look, then seek back before the click to a time when the automatic show was running. The earlier voices can return, but the local running flag remains false, so the earlier automatic sequence cannot continue replenishing after a branch.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: show playback mode lives outside the recorded mix state
- confidence: sure

## Starting the light board show twice can skip the upcoming look
- where: site/src/live/examples/light-board.ts:295 (Run the show click handler)
- scenario: With Warm up, press Run the show twice quickly. The first press cues Cool with a 900 ms fade. Once that cue is live, the second press reads Cool as the current look and cues Chase even while Warm still dominates the scene. Repeated activation advances the show instead of keeping it running from the same starting point.
- evidence: read
- severity: low
- fix:
- size: function
- cause: start control restarts an already running sequence
- confidence: likely

## Light-board CPU and GPU paths composite over different intermediate colors
- where: site/src/live/examples/light-board.ts:334 (CPU draw callback)
- scenario: View a lit look where a gelled pixel receives a spot, or fade that look into Blackout. The CPU rounds the gel and spot results to 8-bit sRGB before using each as the next layer's base. The GPU carries linear values until the final output, so switching engines can change pixel values for the same look and phase.
- evidence: read
- severity: low
- fix:
- size: function
- cause: intermediate CPU quantization
- confidence: sure

## Keyboard swaps remove focus from the stack-order controls
- where: site/src/live/examples/stack-order.ts:209 (drawOrder)
- scenario: Tab to either swap button and press Space. The order changes and the focused button is removed with the rest of the row. A second Space cannot swap those positions again without navigating back to the controls.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rebuild replaces the focused DOM node
- confidence: sure

## Changing hit-flash modes leaves every old mix running on the transport
- where: site/src/live/examples/hit-flash.ts:147 (choose)
- scenario: Leave Auto on and click blend-mode buttons repeatedly. Each click closes the old mix and replaces its grid, but close only unlists the mix and releases its GPU side. The shared transport retains and syncs each abandoned mix, including its looping Auto voice, so retained state and per-sync work grow for as long as the demo runs.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: close used without transport drop
- confidence: sure

## Each stack-order rebuild leaves two hidden animated mixes attached
- where: site/src/live/examples/stack-order.ts:324 (rebuild)
- scenario: Repeatedly swap discs or change blend modes. Every rebuild adds two new mixes with three looping disc voices apiece. Closing the earlier pair removes them from the debug panel but leaves them on the transport, so memory and per-sync work grow with every change.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: close used without transport drop
- confidence: sure

## Light-board look buttons can lose the selected look within the seek window
- where: site/src/live/examples/light-board.ts:246 (take)
- scenario: Select Warm, wait for it to settle, then select Cool and make at least 16 more look selections within the next few seconds. Once Warm's fade finishes, the entry can be shifted out even though the transport still retains its history. Seek back to when Warm stood alone. Its voices can be restored and draw Warm, but the missing entry leaves the look buttons with no pressed state.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: count-based eviction ignores the transport's seek horizon
- confidence: sure

## Parked light-board cues keep the Run the show button pressed in manual mode
- where: site/src/live/examples/light-board.ts:270 (ahead)
- scenario: Rewind Auto across the creation of a future cue, then select a manual look before that cue's original creation time. The manual selection branches the tape and stops running the show, but the parked handle remains pending and the frame still sets the Run the show button's pressed state from that handle until mix time catches up.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pending queue count includes parked handles absent from the mix
- confidence: sure

## Files read

site/src/live/examples/hit-flash.ts
site/src/live/examples/light-board.ts
site/src/live/examples/stack-order.ts

<!-- done: 11 findings, files read: 3 -->
