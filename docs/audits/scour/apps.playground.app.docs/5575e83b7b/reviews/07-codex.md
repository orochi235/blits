## Fade timing tooltips disappear even when API docs are generated
- where: apps/playground/src/app/FadeControls.tsx:24 (described)
- scenario: Generate the playground's API docs and inspect the fade controls. The generator follows FadeOptions' references by reading their direct children. VoiceFade is itself a union alias with inline members, so its at and deadline comments never reach the controls. The when row loses the timing guidance and deadline shows only the generic auto hint.
- evidence: read
- severity: low
- fix: apps/playground/scripts/docs.mjs
- size: function
- cause: reference traversal stops at a union alias
- confidence: sure

## At-rest fade presents a duration that the Fade button ignores
- where: apps/playground/src/app/FadeControls.tsx:43 (fadeNodes)
- scenario: Set when to “at rest, per subject,” turn off auto for over, enter 500 ms, and press Fade. The editable duration appears under fade and is silently omitted by fadeOptions. The engine correctly rejects combining an at-rest fade with a duration, so the panel should make clear that over in this mode applies only to Rise.
- evidence: read
- severity: low
- size: function
- cause: shared duration control has no mode-specific labeling
- confidence: sure

## Live retarget sends the final subject's coordinates to every subject when an expression reuses an array
- where: apps/playground/src/app/AimField.tsx:35 (aimOf)
- scenario: On an offset spring, commit `(() => { const goal = [0, 0]; return s => { goal[0] = s.col * 10; return goal; }; })()`. All results pass validation, but the batch retains references to the same array until every subject has run. Every subject receives the last column's target instead of its own. The same batch path is used for glide velocities.
- evidence: read
- severity: medium
- size: line
- cause: mutable vector results are retained by reference
- confidence: sure

## Clicking retarget again with a pending edit submits two live retargets
- where: apps/playground/src/app/AimField.tsx:85 (AimField)
- scenario: Commit one offset expression, edit it to `s => [Math.random() * 40, 0]`, and click Retarget again before the idle commit. The input blurs and commits the edit, which retargets every subject. The button click then retargets them again, re-evaluating the expression and writing a second set of targets for the same gesture.
- evidence: read
- severity: low
- size: function
- cause: blur commit and button click independently actuate the voice
- confidence: likely

## Opening a composition can carry over another composition's fixed-step or dt cap
- where: apps/playground/src/app/MixPanel.tsx:63 (MixPanel)
- scenario: Set the fixed step to 5 ms and the dt cap to 20 ms, then open a file without mix settings from the same Voice tab. Disable and re-enable fixed step, or turn on cap dt. MixPanel stays mounted and its refs retain 5 and 20, so the new score gets the previous score's settings instead of starting from one frame and the panel's initial 50 ms cap.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoiceColumn.tsx
- size: line
- cause: remembered settings outlive the opened composition
- confidence: sure

## The mix panel silently raises a valid sub-millisecond fixed step to 1 ms
- where: apps/playground/src/app/MixPanel.tsx:86 (MixPanel)
- scenario: Enter a 0.5 ms fixed step for a stateful patch that needs that integration interval. The panel limits the interval to 1 ms, while importing the same composition with mix.stepMs set to 0.5 passes load and passes 0.5 directly to the engine. The same setting produces different step counts depending on how it was authored.
- evidence: read
- severity: low
- size: function
- cause: editor minimum differs from the composition contract
- confidence: sure

## The live-controls README says group rates cannot go backward
- where: apps/playground/src/app/LivePanel.tsx:67 (LivePanel)
- scenario: Select a group and follow the README's Live panel description. It says negative rates are available only for voices, but entering -1 for the group and pressing Set passes -1 to its handle and runs the group backward. The Ramp control likewise accepts negative group rates.
- evidence: read
- severity: low
- fix: apps/playground/README.md
- size: line
- cause: documentation predates support for reverse group playback
- confidence: sure

## Scrubbing before a live change leaves the status saying it is in force
- where: apps/playground/src/app/Transport.tsx:136 (Transport)
- scenario: Choose transport.seek, apply a live weight change at 800 ms, then scrub back to a retained frame at 400 ms. The mix shows the earlier weight, but the status says “live changes in force.” The player flag records that a live edit was made since rebuild, even when its tape entry is ahead of the playhead.
- evidence: read
- severity: low
- size: line
- cause: status equates a retained edit with an applied edit
- confidence: sure

## The shared duration field says a blank mute duration acts at once

- where: apps/playground/src/app/LiveMix.tsx:29 (LiveMix)
- scenario: Leave over blank and mute a voice with a 600 ms fade.out. The field is named for both ramp and mute and displays “at once,” but mute uses the voice's 600 ms fade. A blank duration needs to describe both defaults or distinguish them in the field.
- evidence: read
- severity: low
- size: line
- cause: shared field describes only the ramp default
- confidence: sure

## Files read

apps/playground/src/app/AimField.tsx
apps/playground/src/app/FadeControls.tsx
apps/playground/src/app/LiveMix.tsx
apps/playground/src/app/LivePanel.tsx
apps/playground/src/app/MixPanel.tsx
apps/playground/src/app/Transport.tsx
apps/playground/src/app/docs.ts

<!-- done: 9 findings, files read: 7 -->
