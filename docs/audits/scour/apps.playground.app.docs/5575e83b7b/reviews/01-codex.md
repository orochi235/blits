## A checked subject-only fade silently becomes a whole-voice fade after deselection
- where: apps/playground/src/app/FadeControls.tsx:116 (fadeOptions)
- scenario: Pick a stage subject, check “only the picked subject,” then deselect the subject and press Fade. The checkbox remains checked but disabled and the scheduling fields remain hidden. The action fades the whole voice and can use an earlier hidden scheduling value. The subject-only action should require a current subject.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/LivePanel.tsx
- size: function
- cause: missing subject falls through to whole-voice options
- confidence: sure

## Resuming within one frame of the end jumps to the beginning
- where: apps/playground/src/app/usePlayback.ts:44 (play)
- scenario: Pause or scrub a score to 995 ms of its 1000 ms length, then press Play. The restart threshold includes that point, so the player seeks to 0 instead of resuming from 995 ms. For a positive score shorter than one frame, every position qualifies for restart.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: restart tests a frame-wide window instead of the reached endpoint
- confidence: sure

## The global Space shortcut cancels focused buttons
- where: apps/playground/src/app/usePlayback.ts:60 (key)
- scenario: Tab to the “forward one frame” or “Show tracks” button and press Space. The window shortcut cancels its native activation and toggles playback instead, preventing standard keyboard activation of that control with Space.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: shortcut excludes text fields but intercepts button activation
- confidence: sure

## Live retarget and push expressions read stale level values
- where: apps/playground/src/app/AimField.tsx:38 (aimOf)
- scenario: Author a level named “amount” at 0, move its transport slider to 1, then retarget an offset voice with `(s) => [100 * level("amount")(s), 0]`. The expression constructs its own level signal at 0 and retargets to [0, 0] despite the current slider value implying [100, 0].
- evidence: read
- severity: medium
- fix:
- size: function
- cause: aim expression scope uses authored levels without live overrides
- confidence: sure

## Rejected live aim values still activate the live-change badge
- where: apps/playground/src/app/AimField.tsx:59 (AimField)
- scenario: Enter `(s) => 5` in the retarget field of an offset voice. Every subject's output is rejected and no handle changes, but the all-undefined values array still invokes Player.live, which sets the badge to “live changes in force.”
- evidence: read
- severity: low
- fix:
- size: line
- cause: batch guard checks for an array instead of an applicable value
- confidence: sure

## An explicit instant mute uses the voices' default fades
- where: apps/playground/src/app/LiveMix.tsx:31 (LiveMix)
- scenario: With a voice authored to fade out over 500 ms, type 0 in the live “over” field and press mute. Zero is erased, so Mix.mute falls back to the 500 ms fade. Zero is a valid ramp duration and the field advertises it as its minimum.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: positive-only check conflates zero and blank
- confidence: sure

## Group seek readout can show a solo's stronger guarantee
- where: apps/playground/src/app/LivePanel.tsx:101 (LivePanel)
- scenario: Seek a group with a stateful child whose weight reads a level, followed in cue order by a child with exact seeks. The full mix returns held for the input-weighted descendant. In the last child's solo mix that descendant has constant zero weight and can return exact with fixed stepping. Since group copies all count as heard, the last solo overwrites the full mix's Doubt.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: one readout is overwritten by every heard copy
- confidence: sure

## The seek-mode badge promises replay when a backward scrub can rebuild
- where: apps/playground/src/app/Transport.tsx:117 (Transport)
- scenario: Make a live change, advance beyond the retained history for mix time zero with the debug transport, then scrub back to zero with transport.seek selected. Player falls back to rebuilding on a refused seek, which drops the change. The badge before the scrub promises that transport.seek replays the change without mentioning that cutoff.
- evidence: read
- severity: low
- fix:
- size: line
- cause: badge assumes the configured seek method always succeeds
- confidence: sure

## Playback keeps syncing an unfocused playground
- where: apps/playground/src/app/usePlayback.ts:23 (usePlayback)
- scenario: While the playground is playing, click into a different window while keeping the playground visible. Its frame callback continues to sync and can loop the score while unfocused. The repository's demo loop stops on loss of focus and rebases on return. A backward-seeking demo can skip the settlement fade to preserve the tape.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frame loop has no focus lifecycle
- confidence: sure

## An external seek to the endpoint suppresses looping for only one frame
- where: apps/playground/src/app/usePlayback.ts:27 (usePlayback)
- scenario: Seek the debug transport to the score's endpoint while the playground is playing and leave the transport rate at zero. The first frame follows the external seek, but the next sync sees the same time it predicted, so following is false and the playground loops to zero. The external endpoint should remain visible while the clock is held.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts
- size: function
- cause: end-of-score policy uses a transient external-clock detection flag
- confidence: likely

## Files read

apps/playground/src/app/AimField.tsx
apps/playground/src/app/FadeControls.tsx
apps/playground/src/app/FitReadout.tsx
apps/playground/src/app/LiveMix.tsx
apps/playground/src/app/LivePanel.tsx
apps/playground/src/app/MixPanel.tsx
apps/playground/src/app/SpanFields.tsx
apps/playground/src/app/Transport.tsx
apps/playground/src/app/docs.ts
apps/playground/src/app/usePlayback.ts

<!-- done: 10 findings, files read: 10 -->
