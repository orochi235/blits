## The tween ease picker shows linear while the tween runs CSS ease
- where: apps/playground/src/app/PatchPanel.tsx:308 (PatchPanel)
- scenario: Switch a patch to tween → the picker displays Linear for the unset value, but blits uses the CSS ease curve. The displayed setting should describe the running curve.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/EaseField.tsx
- size: function
- cause: shared picker assumes a linear default
- confidence: sure

## An explicit linear channel ease starts inheriting when the patch ease changes
- where: apps/playground/src/app/ChannelTiming.tsx:32 (channelEase)
- scenario: With a linear patch ease, choose Ease Out for one channel and then choose Linear to return that channel to a straight curve. Change the patch ease to Ease In → the channel also takes Ease In because its own ease was removed. The explicit linear choice should stay in place until the cell is reset to inherit.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: explicit linear collapsed into inheritance
- confidence: sure

## The timeline jumps to the last key when a fractional loop finishes
- where: apps/playground/src/app/PatchPanel.tsx:59 (phaseOf)
- scenario: Play a 1000 ms keyed patch forward with loop set to 1.5 → the final pass ends at 500 ms, but when the handle reports done as NaN the playhead jumps to 1000 ms. It should stop at 500 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: terminal phase ignores the pass count
- confidence: sure

## The timeline's ruler accepts scrub gestures without seeking the voice
- where: apps/playground/src/app/PatchPanel.tsx:261 (PatchPanel)
- scenario: Click or drag the time ruler toward a key → the ruler starts a scrub and calls the supplied callback, but the playhead and voice never seek. The ruler still shows the scrub cursor and accepts the gesture.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoiceColumn.tsx
- size: function
- cause: empty seek callback
- confidence: sure

## Hiding the timeline transport also removes the Graph view switch
- where: apps/playground/src/app/PatchPanel.tsx:260 (PatchPanel)
- scenario: Open a keys patch and try to switch from the dope sheet to the value graph → the only Graph toggle is inside the Timeline transport row, which this panel hides. The supplied mode handler has no way to receive a graph selection.
- evidence: read
- severity: low
- fix:
- size: function
- cause: graph switch shares the hidden transport row
- confidence: sure

## Curve choices offered by the patch panel make its saved composition unreadable
- where: apps/playground/src/app/EaseField.tsx:90 (EaseField)
- scenario: Choose easeOutBounce for a keys patch or tween, then export and reopen the composition → the picker writes the Penner name and the animation runs, but the loader rejects the composition because its easing validator accepts only linear, the CSS names, and supported easing objects. A selectable and playable curve should survive a save and reopen.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/load.ts
- size: function
- cause: picker and loader accept different easing names
- confidence: sure

## A key's curve picker reports linear for inherited and stepped curves
- where: apps/playground/src/app/KeyEditor.tsx:40 (KeyEditor)
- scenario: Set the patch ease to Ease In, then select the final key with no stop override → the Curve In control displays linear while the key uses Ease In. An imported key with a steps override also displays linear while the animation jumps in steps.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/PatchPanel.tsx, apps/playground/src/blits/keys.ts
- size: function
- cause: picker receives the timeline adapter's lossy override value
- confidence: sure

## A curve edit can be undone by another channel's key at the same time
- where: apps/playground/src/app/PatchPanel.tsx:264 (PatchPanel)
- scenario: Open a patch with offset and scale keyed together at 0 and 1 and an Ease Out stop at 1. Change the final offset key to Ease In → the unchanged scale key at the same time is processed later and writes Ease Out back to the shared stop. On the next render the offset edit has disappeared.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/keys.ts
- size: function
- cause: independent timeline edits merged into one stop ease by track order
- confidence: sure

## The timeline keeps cycling while a finite voice is frozen at its last key
- where: apps/playground/src/app/PatchPanel.tsx:62 (phaseOf)
- scenario: Play a non-looping 1000 ms keys patch with freeze set to after. At 1250 ms the voice shows the last key, but its still-cued handle reports raw elapsed time and the timeline wraps that to 250 ms. The playhead should stay at the terminal key while the voice is frozen.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: finite elapsed always reduced modulo the period
- confidence: sure

## Choosing linear on a key restores its inherited curve
- where: apps/playground/src/app/KeyEditor.tsx:40 (KeyEditor)
- scenario: Give a single-channel patch an Ease In default and its final stop an Ease Out override, then choose linear in the final key's Curve In menu → the picker emits undefined and the override is removed, so the animation uses Ease In while the menu reads linear. An explicit linear selection should produce a straight segment.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/keys.ts
- size: function
- cause: linear menu value serialized as no stop override
- confidence: sure

## The wave editor refuses negative cycle counts that the runtime can play
- where: apps/playground/src/app/WaveFields.tsx:25 (waveNodes)
- scenario: Open a composition with a saw wave at -1 cycle, which the loader accepts and the runtime plays backward. Try changing it to -2 in the panel → the field bounds exclude negative counts and the writer also rejects them. The panel should allow editing the same signed cycle counts the composition can load and play.
- evidence: read
- severity: low
- fix:
- size: line
- cause: editor imposes an unsigned cycle count
- confidence: sure

## Files read

apps/playground/src/app/ChannelTiming.tsx
apps/playground/src/app/EaseField.tsx
apps/playground/src/app/KeyEditor.tsx
apps/playground/src/app/PatchLive.module.css
apps/playground/src/app/PatchPanel.tsx
apps/playground/src/app/WaveFields.tsx

<!-- done: 11 findings, files read: 6 -->
