## The lamp example keeps playing when the window loses focus
- where: site/src/snippets/guides/patch-library/app.ts:30 (mountLamps)
- scenario: Mount the lamps and focus another window while the page stays visible. The raw animation-frame loop continues to sync and draw the pulse. The repository requires demos to fade their voices to rest over 400 ms, stop, and rebase on resume.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frame scheduling bypasses the focus lifecycle
- confidence: sure

## Cleanup inside draw leaves the animation loop running
- where: site/src/snippets/guides/patch-library/app.ts:33 (mountLamps)
- scenario: A draw callback removes its lamp view and calls the returned cleanup. Cleanup cancels the ID of the frame already in progress. The frame still draws the remaining lamps and queues a new frame, which keeps syncing and drawing after cleanup.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the frame never checks whether its callback stopped the loop
- confidence: sure

## Seeking the lamp example does not restore the recorded pointer glow
- where: site/src/snippets/guides/patch-library/app.ts:17 (mountLamps)
- scenario: Move the pointer onto a lamp, let a frame draw, then move it more than 200 pixels away and seek the panel back to the earlier frame. The pulse returns to its earlier phase, but the proximity patch uses the current pointer and contributes zero. The history needs to capture host inputs for the earlier proximity glow to return.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: history omits input recording for a host-dependent patch
- confidence: sure

## Lamps added after mounting pulse but never respond to the pointer
- where: site/src/snippets/guides/patch-library/app.ts:21 (mountLamps)
- scenario: An app pushes a newly created lamp into the supplied array. The frame loop draws it and the unrestricted pulse reaches it, but moving the pointer directly onto the new lamp adds no proximity glow. The example should use the same lamp membership for drawing and for both effects.
- evidence: read
- severity: low
- fix:
- size: function
- cause: drawing reads the live array while the proximity cue snapshots subject membership
- confidence: sure

## Files read

site/src/snippets/guides/patch-library/app.ts
site/src/snippets/guides/patch-library/check.ts
site/src/snippets/guides/patch-library/glow.ts

<!-- done: 4 findings, files read: 3 -->
