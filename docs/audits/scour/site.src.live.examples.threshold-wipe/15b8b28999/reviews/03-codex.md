## Hovering near a card's bottom edge can make it oscillate under a stationary pointer
- where: site/src/live/examples/glow.ts:53 (demo frame)
- scenario: Put the pointer a few pixels above a resting card's bottom edge. The upward transform moves the card's hit area off the pointer, so the row becomes the pointer target and clears the hover. The card then settles back under the pointer and lifts again. The hit area should stay stable while the card animates.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: animated element serves as its own hit target
- confidence: likely

## A burst clicked before the first sync is never pruned
- where: site/src/live/examples/burst.ts:88 (canvas click handler)
- scenario: A click arrives after setup installed the listener but before the first animation frame. The mix clock is still NaN, so the new entry gets a NaN timestamp. Its voice can finish, but the time comparison in the frame never deletes the entry, retaining all 40 sparks and the handle until teardown.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: unsynced clock stored as a retention timestamp
- confidence: sure

## Repeated branching at one mix time accumulates discarded bursts
- where: site/src/live/examples/burst.ts:101 (demo frame)
- scenario: Repeatedly seek back in the panel and click at roughly the same mix time. Each new branch discards the previous branch's future cues, but the Set keeps their spark arrays and handles, scans them every frame, and only drops them once mix time gets far enough ahead. The discarded branches should stop consuming memory and draw-loop work.
- evidence: read
- severity: low
- fix: 
- size: design
- cause: retention ignores discarded history branches
- confidence: sure

## Reversing a crossfade midway makes all seven dots briefly translucent
- where: site/src/live/examples/crossfade.ts:78 (Switch click handler)
- scenario: Switch from wave to pulse, then switch back about 600 ms into the 1200 ms fade. The first wave keeps its old fade-out, pulse starts fading out from half its weight, and a second wave fades in from zero. About 600 ms after the reversal their weights total about 0.75. The color role folds the missing coverage into transparent rest, so the dots dim during what should be a blend between two opaque loops.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: interrupted transitions start independent envelopes without preserving coverage
- confidence: sure

## Retheme promises constant chroma for colors that cannot retain it in sRGB
- where: site/src/live/examples/retheme.ts:15 (THEME)
- scenario: Run Cycle until the saturated indigo Publish fill is rotated into cyan. At its original lightness and chroma, the rotated color has a negative linear red component. The hue rule gives up chroma to fit the CSS hex output, contradicting the example's statement that the token keeps its chroma.
- evidence: read
- severity: low
- fix: site/src/pages/examples/retheme.mdx
- size: line
- cause: hue rule's gamut mapping omitted from the example's claim
- confidence: sure

## The reveal stays visible when focus is lost during its frozen hold
- where: site/src/live/examples/reveal.ts:65 (demo frame registration)
- scenario: Blur the window just after all letters have landed. The reveal voice is frozen and its successor is pending, so the default focus settle, which fades live voices, skips both. The loop stops with the letters still visible instead of settling the demo to rest.
- evidence: read
- severity: medium
- fix: site/src/live/loop.ts
- size: function
- cause: default focus settle overlooks frozen voices that still contribute to the pose
- confidence: sure

## A focus fade can leave the next reveal anchored to a coast it never reaches
- where: site/src/live/examples/reveal.ts:59 (play)
- scenario: Blur while the letters are still arriving, and let the next animation frame arrive after the 400 ms focus fade has run out but before the staggered pass would have finished. The retired voice resolves played with false, but the callback still cues a successor anchored to its coast. An interrupted voice has no coast, so the new pass waits indefinitely and refocusing cannot restart the retired voice.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: the completion callback treats canceled and completed passes alike
- confidence: sure

## Rewinding and branching can stop the reveal from scheduling further passes
- where: site/src/live/examples/reveal.ts:59 (play)
- scenario: After the first pass lands and cues pass 2, seek back into pass 1 with the debugger and release the hold. Briefly blur and refocus before the pass ends. The focus fade is a host write that can cut the recorded cue for pass 2, and rewinding replaced pass 1's settled played promise with a fresh one. No callback is attached to the fresh promise, so the resumed pass can finish without scheduling a successor.
- evidence: read
- severity: low
- fix: 
- size: design
- cause: a once-only promise callback drives a replayable sequence
- confidence: likely

## The sequence slider moves without moving the bars while the stage is paused
- where: site/src/live/examples/sequence.ts:75 (scrub input handler)
- scenario: Click the gallery's Pause control, then drag the sequence slider. The input handler seeks the mix, but only the stopped frame loop copies the pose to the bars. The artwork stays at its old position until playback resumes even though the slider shows the new position.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: explicit seeks have no draw path with the frame loop held
- confidence: sure

## Seeking past the sequence's history ejects the panel from its hold
- where: site/src/live/examples/sequence.ts:96 (demo frame)
- scenario: With the mix held in the debug panel, step or seek to 9150 ms. At the next gallery frame the positive horizon makes the demo close the held mix and replace it. Closing its last registered mix frees the hold and playback restarts at zero before the user releases it. History recovery should wait until the debugger lets the demo run again.
- evidence: read
- severity: medium
- fix: 
- size: design
- cause: automatic mix replacement runs during a debugger hold
- confidence: sure

## Changing wipe modes leaves old mixes running on the transport
- where: site/src/live/examples/threshold-wipe.ts:190 (choose)
- scenario: Alternate between hardMix and vividLight. Each choice closes the old mix and creates a new one, but close unlists the old mix and releases its GPU side without detaching it from the transport. Every old looping sweep remains a member, retains its subjects, and is visited by subsequent syncs and focus settlement checks. Repeated mode picks accumulate running mixes.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: mix close is used as transport removal
- confidence: sure

## Seeking back across a wipe mode switch loses the rendered sweep
- where: site/src/live/examples/threshold-wipe.ts:187 (start)
- scenario: Let the wipe run, change modes, then use the panel to seek to a frame before the mode change. The new sweep's cue is after the requested frame and is parked. The canvas, slider and controls still use the newest mix and handle, so the canvas shows the bare map and the slider reads zero instead of displaying the earlier mode and sweep.
- evidence: read
- severity: medium
- fix: 
- size: design
- cause: rendering follows mutable references outside the transport history
- confidence: sure

## Scrubbing to the right edge of the wipe slider sends the thumb to the left
- where: site/src/live/examples/threshold-wipe.ts:235 (demo frame)
- scenario: Drag the wipe slider to its maximum, 6000 ms. The input seeks the voice to 6000, but the next draw writes the wrapped phase from place(), which returns 0 at that exact time. The image has the same phase at both endpoints, but the thumb should remain at the endpoint the user chose.
- evidence: read
- severity: medium
- fix: site/src/live/play.ts
- size: function
- cause: inclusive range endpoint displayed through modulo
- confidence: sure

## The wipe starts partway through its sweep based on page uptime
- where: site/src/live/examples/threshold-wipe.ts:198 (choose)
- scenario: Scroll the wipe into view about three seconds after navigation, or restart it at that point. The initial cue asks to start at phase zero before the transport's first sync, so its start is anchored at host timestamp zero. The first animation frame advances it by the page's elapsed time and opens near the top of the sweep, instead of starting where the cue and initial control set it.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: initial sweep cued before clock initialization
- confidence: sure

## The sequence's endpoint is skipped for keyboard scrubbing
- where: site/src/live/examples/sequence.ts:103 (demo frame)
- scenario: Focus the range input and press End while the demo is playing. The input seeks to 3200 ms and the change event releases the hold before the next draw. That draw immediately wraps the mix back to zero, resets the thumb and shows all three bars at the start. The endpoint should be drawn when explicitly selected.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: automatic wrap treats a committed scrub as elapsed playback
- confidence: sure

## Files read

site/src/live/examples/burst.ts
site/src/live/examples/crossfade.ts
site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/retheme.ts
site/src/live/examples/reveal.ts
site/src/live/examples/sequence.ts
site/src/live/examples/threshold-wipe.ts

<!-- done: 15 findings, files read: 8 -->
