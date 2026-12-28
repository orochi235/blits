## At-rest fade leaves an editable duration that the Fade action discards
- where: apps/playground/src/app/FadeControls.tsx:43 (fadeNodes)
- scenario: Select “at rest, per subject,” turn off auto on “over,” type 500 ms, and click “fade.” The duration field stays enabled, but fadeOptions sends only at and deadline. The Fade controls should indicate that at-rest fading takes no duration. Rise can still use the duration.
- evidence: read
- severity: low
- fix: apps/playground/src/app/LivePanel.tsx
- size: function
- cause: shared duration control exposed for an incompatible fade variant
- confidence: sure

## Whole-voice fade tooltips look up keys the docs generator does not emit
- where: apps/playground/src/app/FadeControls.tsx:24 (described)
- scenario: Generate the playground docs and open the live Fade panel. The timing and deadline rows lose their engine descriptions even though Handle.fade and Handle.rise have tooltips. FadeOptions references VoiceFade and SubjectFade, and the generator reads only reflection children on a reference. VoiceFade is a union type alias whose fields live in its type, so its timing and deadline comments never become FadeOptions keys.
- evidence: read
- severity: low
- fix: apps/playground/scripts/docs.mjs
- size: function
- cause: documentation traversal stops at a referenced union alias
- confidence: sure

## The blank live duration says mute is immediate even when it fades
- where: apps/playground/src/app/LiveMix.tsx:29 (LiveMix)
- scenario: Leave “over” blank on a composition with a nonzero fade.out and click “mute.” The field says “at once,” but Mute uses the voice's fade.out and leaves the voice audible during that ramp. The blank state should communicate the different defaults for rate and mute.
- evidence: read
- severity: low
- size: line
- cause: placeholder describes only the rate default for a shared field
- confidence: sure

## The seek result survives a rebuild that discards the seek
- where: apps/playground/src/app/LivePanel.tsx:58 (LivePanel)
- scenario: Seek a voice in live mode, then edit that same voice. The player rebuilds and drops the manual seek, but the same mounted LivePanel keeps showing its previous “doubt” result alongside the new handle’s state. The readout should clear when its seek is discarded.
- evidence: read
- severity: low
- size: function
- cause: seek result tracked by panel identity instead of the lifetime of the live seek
- confidence: sure

## Mix timing settings can leak from one composition into another
- where: apps/playground/src/app/MixPanel.tsx:63 (MixPanel)
- scenario: Set a score's fixed step to 50 ms, then open a different score that uses the default step. Turn fixed step off and back on. The panel keeps the first score's cached 50 ms in its ref because the second score's default is undefined, and the toggle writes 50 ms into the second score instead of restoring its 60 Hz default. An old maxDt can also carry over when enabling the cap.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoiceColumn.tsx
- size: line
- cause: mix control memory survives a composition open
- confidence: sure

## Clicking “push again” can apply an edited velocity twice
- where: apps/playground/src/app/AimField.tsx:85 (AimField)
- scenario: On a running glide, commit a velocity once so “push again” is enabled. Edit the expression and click “push again” before the idle commit. ExprInput commits and pushes the edit on blur, then the button click pushes the committed expression again. One click should issue one push per subject.
- evidence: read
- severity: medium
- size: function
- cause: blur commit and repeat click both perform the live action
- confidence: sure

## One-frame buttons move a nominal time interval instead of one transport frame
- where: apps/playground/src/app/Transport.tsx:79 (Transport)
- scenario: In transport.seek mode, pause after playback at half speed and press “back one frame.” The button's App callback seeks back 16.67 ms of mix time, which covers roughly two recorded frames on a 60 Hz display at half speed. The frame readout can skip a frame even though the button promises one. Repeated mix timestamps can also represent distinct frames.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/App.tsx, apps/playground/src/blits/player.ts
- size: function
- cause: nominal mix-time offset used as a frame index
- confidence: sure

## Files read
apps/playground/src/app/AimField.tsx
apps/playground/src/app/FadeControls.tsx
apps/playground/src/app/LiveMix.tsx
apps/playground/src/app/LivePanel.tsx
apps/playground/src/app/MixPanel.tsx
apps/playground/src/app/Transport.tsx
apps/playground/src/app/docs.ts

<!-- done: 7 findings, files read: 7 -->
