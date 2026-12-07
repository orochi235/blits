## A picked-subject fade becomes a whole-voice fade after deselection
- where: apps/playground/src/app/FadeControls.tsx:116 (fadeOptions)
- scenario: Enable only the picked subject, then clear the stage selection and press fade. The checked row is disabled but remains true, and the action fades the entire voice, potentially at a previously selected hidden time. It should leave the voice alone when the requested subject is absent.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/LivePanel.tsx
- size: function
- cause: missing-subject fallback widens the action
- confidence: sure

## Live aim expressions read authored levels after the sliders move
- where: apps/playground/src/app/AimField.tsx:57 (AimField)
- scenario: Move a level slider from its authored value of 0 to 1, then retarget position with `s => [100 * level('amount')(s), 0]` using that level. The live target is still 0 because aimOf builds a new scope from comp.levels. It should read the current slider value already applied to the player.
- evidence: read
- severity: medium
- size: line
- cause: live slider overrides omitted from expression scope
- confidence: sure

## The live seek readout can show the solo's certainty for the full mix
- where: apps/playground/src/app/LivePanel.tsx:101 (LivePanel)
- scenario: Seek a voice whose state depends on other audible voices when the full mix and the voice's solo give different Doubt results. Player.live calls the full mix first and the voice's solo later, both with heard true. The last state update wins, so the readout can show the solo's result while the panel's handle and clock come from the full mix.
- evidence: read
- severity: low
- size: function
- cause: audible-copy flag used as full-mix identity
- confidence: likely

## An explicit zero-duration mute falls back to the voices' fade times
- where: apps/playground/src/app/LiveMix.tsx:31 (LiveMix)
- scenario: With a voice that has a nonzero fade.out, enter 0 in the live over field and click mute. The field accepts a minimum of 0, but converts 0 to undefined, so App omits over and the voice fades over its authored time. An explicit zero should mute immediately.
- evidence: read
- severity: medium
- size: line
- cause: zero conflated with a cleared duration
- confidence: sure

## Invalid live aim results mark the score as changed
- where: apps/playground/src/app/AimField.tsx:59 (AimField)
- scenario: On a position voice with no prior live changes, enter `s => 42`. Every result fails the vector check and no handle is retargeted, yet AimField calls Player.live, which sets isLive and makes the transport announce that live changes are in force. It should show the validation error without marking the score as changed.
- evidence: read
- severity: low
- size: line
- cause: result array presence mistaken for an applicable result
- confidence: sure

## Space toggles playback instead of activating focused buttons
- where: apps/playground/src/app/usePlayback.ts:58 (usePlayback)
- scenario: Tab to the transport's Loop button or the live Mute button and press Space. The window key handler prevents the button's native activation and toggles playback. Space should activate the focused control.
- evidence: read
- severity: medium
- size: function
- cause: global shortcut cancels native button activation
- confidence: sure

## Resuming just before the end jumps to the start
- where: apps/playground/src/app/usePlayback.ts:44 (usePlayback)
- scenario: Pause playback, scrub to 10 ms before the end, then press Play. Since 10 ms is below FRAME, the hook seeks to 0 and resumes there. It should finish the remaining interval, particularly with looping disabled.
- evidence: read
- severity: medium
- size: line
- cause: resume treats the final frame interval as the endpoint
- confidence: sure

## The playground keeps advancing when its window loses focus
- where: apps/playground/src/app/usePlayback.ts:21 (usePlayback)
- scenario: Let a composition play and focus another window while the playground stays visible. There is no focus gate, so animation frames keep syncing and the score can move or loop while unfocused. The repository's demo loop stops on focus loss and rebases on regain. For the playground's backward seek, its settle-false rule preserves the future tape.
- evidence: read
- severity: medium
- size: function
- cause: playback lifecycle ignores window focus
- confidence: sure

## Finishing non-looping playback can erase live edits
- where: apps/playground/src/app/usePlayback.ts:29 (usePlayback)
- scenario: Select replay from 0, turn looping off, and make a live change such as muting before the end. When a frame lands past the score length, the hook seeks backward to the exact endpoint. Player.seek then rebuilds by replay, dropping the mute and clearing the live flag even though the user only let playback finish.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts
- size: design
- cause: endpoint overshoot corrected through the user scrub policy
- confidence: sure

## Rise is offered as a reversal for a picked-subject fade
- where: apps/playground/src/app/FadeControls.tsx:96 (fadeNodes)
- scenario: Fade only the picked subject with a long duration, then immediately press rise while the subject is still fading. The displayed rise action calls Handle.rise on the whole voice, so the subject's independent fade continues. The action should indicate that rise applies to whole-voice fades.
- evidence: read
- severity: low
- size: line
- cause: shared action offered for incompatible fade modes
- confidence: sure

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
