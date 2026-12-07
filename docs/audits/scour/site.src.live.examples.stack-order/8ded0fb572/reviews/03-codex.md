## Double hit can throw before the first animation frame
- where: site/src/live/examples/hit-flash.ts:192 (hit)
- scenario: Activate Double hit after device setup but before the first sync, for example with keyboard input while the initial animation frame is delayed → the first cue is issued, then the second passes NaN as its start and cue validation throws. Both flashes should be scheduled 70 ms apart.
- evidence: read
- severity: low
- fix:
- size: function
- cause: uninitialized transport timestamp
- confidence: sure

## Auto can start partway through its first cycle
- where: site/src/live/examples/hit-flash.ts:229 (start)
- scenario: Open the example well after navigation, such as by mounting it after client hydration or waiting on the GPU device → choose cues Auto before the first sync, so its start is host time zero and the first sync can skip the initial flash or start on another creature. The first cycle should start at setup.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: initial cue precedes first sync
- confidence: sure

## Rapid double hits silently drop overlapping flashes
- where: site/src/live/examples/hit-flash.ts:151 (choose)
- scenario: Trigger Double hit five times quickly, for example by holding Enter on the focused button → ten flashes are cued for the same creature and can overlap within the 380 ms pass. The stack holds eight layers and silently drops later flashes in production, so the displayed inversion omits hits that the demo accepted.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unrestricted cue input exceeds stack capacity
- confidence: sure

## Automatic look scheduling writes new cues from the frame callback
- where: site/src/live/examples/light-board.ts:351 (frame callback)
- scenario: Run the show → each time a look starts, the animation callback counts pending handles and cues another look. The repository requires demo ordering and motion to run through blits, with frame callbacks limited to syncing, probing, and drawing. The complete show schedule should be driven by blits.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: frame callback maintains the show schedule
- confidence: sure

## Seeking back does not restore the board's automatic scheduling mode
- where: site/src/live/examples/light-board.ts:225 (start)
- scenario: Let the show cycle, select a manual look, then seek back before the manual selection → tape restores the earlier voices, but running remains false. Playing forward cannot replenish the earlier automatic schedule when it reaches the end of what was already cued. Conversely, seeking into a manual interval after restarting can let the frame callback insert automatic cues and fork the recorded interval.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: automatic mode lives outside the tape
- confidence: sure

## Rapid look changes exceed the spotlight stack capacity
- where: site/src/live/examples/light-board.ts:42 (BOARD)
- scenario: Select Chase four times about 150 ms apart → the old Chase looks are still fading as the fourth comes up. Each has two spots near the right-side pool, so more than six layers contribute there at once and the stack drops later contributions. All accepted spots should contribute through the transition.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: overlapping outgoing looks exceed stack capacity
- confidence: likely

## A paused board can retain arbitrarily many obsolete looks
- where: site/src/live/examples/light-board.ts:247 (take)
- scenario: Pause the transport and select manual looks repeatedly → fades cannot finish and the oldest handle prevents pruning, so taken grows with each click. When playback resumes, old handles become done but no pruning runs until a new take, and each take removes at most the single record it just offset by adding a new one. Finished looks outside the retained history should be reclaimed.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pruning removes at most one record per insertion
- confidence: sure

## Changing a hit-flash blend mode leaves the old mix on the running transport
- where: site/src/live/examples/hit-flash.ts:147 (choose)
- scenario: Change blend modes repeatedly while Auto runs → close unregisters each old mix from the panel, but it stays a transport member and its Auto voice keeps looping. Each switch leaves another mix for the transport to retain and update. Only the current effect should stay active.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: panel unregistration used as transport removal
- confidence: sure

## Rebuilding the comparison accumulates live mixes on its transport
- where: site/src/live/examples/stack-order.ts:324 (rebuild)
- scenario: Swap neighboring discs or select modes repeatedly → each rebuild unregisters the old mixes from the panel, but the transport still holds and advances both old mixes and their looping discs. The active transport should retain and advance only the current comparison pair.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: panel unregistration used as transport removal
- confidence: sure

## Swapping discs removes keyboard focus from the active control
- where: site/src/live/examples/stack-order.ts:209 (drawOrder)
- scenario: Tab to a swap button and activate it with Enter or Space → drawOrder removes the focused button and inserts a replacement, so keyboard focus falls out of the control row. Focus should remain at the same swap position so the user can continue using the controls.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: focused button replaced on every swap
- confidence: sure

## A paused seek can leave the GPU comparison readout stale
- where: site/src/live/examples/stack-order.ts:368 (frame callback)
- scenario: In an ordered mode, use the panel to seek between two frames in the same 250 ms bucket and leave the demo paused → the GPU redraws the discs and difference map, but the percentage remains from the previous frame indefinitely if the differing share changed. The readout should describe the displayed comparison after a seek.
- evidence: read
- severity: low
- fix:
- size: function
- cause: time-bucket cache survives a seek
- confidence: sure

## The GPU rounds the difference map's grayscale down
- where: site/src/live/examples/stack-order.ts:317 (diffFor)
- scenario: Render a pixel within the difference threshold whose left RGB bytes sum to a value with remainder 4 or 5 modulo 6 → the GPU floors its grayscale, while the CPU's ImageData rounds it to the nearest byte. Both paths should produce the same grayscale.
- evidence: read
- severity: low
- fix:
- size: line
- cause: different grayscale rounding rules
- confidence: sure

## Leaving the board window after a rewind cuts off recorded looks
- where: site/src/live/examples/light-board.ts:361 (start)
- scenario: Seek the board back to a lit look in the panel, then move focus to another window before replay reaches the original position → the loop settles the live handles by calling fade, which branches the transport tape and discards its recorded future. The repository requires settling to be disabled in this case so the looks can replay.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: focus settling writes to the rewound tape
- confidence: sure

## Files read

site/src/live/examples/hit-flash.ts
site/src/live/examples/light-board.ts
site/src/live/examples/stack-order.ts

<!-- done: 13 findings, files read: 3 -->
