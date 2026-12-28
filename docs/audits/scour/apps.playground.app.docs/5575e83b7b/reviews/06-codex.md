## Clicking “push again” with a pending expression edit can push twice
- where: apps/playground/src/app/AimField.tsx:77 (AimField)
- scenario: Apply a glide velocity, replace it with another valid velocity, then click “push again” before the idle commit. Leaving ExprInput commits and immediately pushes the edited value. The button's click then pushes again during the same gesture, which should issue one push.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ExprInput/ExprInput.tsx
- size: function
- cause: blur commit and explicit button action both dispatch
- confidence: sure

## At-rest fade displays an editable duration that the fade never uses
- where: apps/playground/src/app/FadeControls.tsx:43 (fadeNodes)
- scenario: Select “at rest, per subject,” take “over” off auto and set it to 500 ms, then press fade. The panel presents 500 ms as a fade setting, but fadeOptions correctly omits it from the at-rest variant, which only takes a deadline. The row should communicate that this value only applies to rise in this mode.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: duration row is oblivious to fade variant
- confidence: sure

## A failed seek's doubt survives replacement of the handle
- where: apps/playground/src/app/LivePanel.tsx:110 (LivePanel)
- scenario: Seek a stateful voice in a way that returns a doubt, then edit that same voice so the player rebuilds it. VoiceColumn retains the keyed LivePanel and the old doubt remains under the new handle's seek controls until another seek. The result should belong to the handle that produced it.
- evidence: read
- severity: low
- fix:
- size: function
- cause: seek result state is unscoped to the handle
- confidence: sure

## A newly opened score inherits the previous score's timing settings
- where: apps/playground/src/app/MixPanel.tsx:63 (MixPanel)
- scenario: Set one composition's fixed step to 10 ms and cap to 25 ms. Open a different composition with fixed stepping off and no cap, then enable both. MixPanel stays mounted through VoiceColumn and its refs still hold 10 and 25, so it writes those values into the new composition instead of using that score's default frame step and the panel's 50 ms cap default.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoiceColumn.tsx
- size: line
- cause: timing defaults cached across composition opens
- confidence: sure

## Blank “over” says mute is immediate even for a voice with a fade-out
- where: apps/playground/src/app/LiveMix.tsx:29 (LiveMix)
- scenario: Play a score with a voice that has a 500 ms fade-out, enter live mode, and leave “over” blank. The shared field reads “at once,” but pressing mute uses that voice's 500 ms ramp. The empty state should describe both the immediate rate change and the use of default mute fades.
- evidence: read
- severity: low
- fix:
- size: line
- cause: shared empty label describes only the rate command
- confidence: sure

## The frame buttons move by a fixed time instead of the displayed transport frame
- where: apps/playground/src/app/Transport.tsx:79 (Transport)
- scenario: Play at half speed and pause in transport.seek mode after ordinary 60 Hz playback. Adjacent transport frames are about 8.33 mix ms apart, but “back one frame” asks App to subtract 16.67 mix ms, passing over the adjacent frame. The control should step the frame shown alongside it or identify its fixed time increment.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/App.tsx
- size: function
- cause: frame-number control wired to a nominal time delta
- confidence: sure

## The fade rows request generated documentation under keys the generator does not produce
- where: apps/playground/src/app/FadeControls.tsx:24 (described)
- scenario: Generate the playground's docs and open a voice's fade controls. The generator visits FadeOptions, a union of references, and only reads direct children from each referenced declaration. VoiceFade is itself a union alias, so its at and deadline members are skipped. The when and deadline rows lose the engine descriptions that explain scheduled and at-rest fades.
- evidence: read
- severity: low
- fix: apps/playground/scripts/docs.mjs
- size: function
- cause: reference handling stops at a nested type alias
- confidence: likely

## Files read

apps/playground/src/app/AimField.tsx
apps/playground/src/app/FadeControls.tsx
apps/playground/src/app/LiveMix.tsx
apps/playground/src/app/LivePanel.tsx
apps/playground/src/app/MixPanel.tsx
apps/playground/src/app/Transport.tsx
apps/playground/src/app/docs.ts

<!-- done: 7 findings, files read: 7 -->
