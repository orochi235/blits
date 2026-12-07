## Choosing linear in the key editor restores the patch curve
- where: apps/playground/src/app/KeyEditor.tsx:39 (KeyEditor)
- scenario: Set a keys patch's ease to ease-in, give a destination key ease-out, then choose linear in its curve picker. The picker sends undefined and the timeline write removes the stop's ease, so the runtime uses ease-in instead of the selected linear curve.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/keys.ts, apps/playground/src/blits/easing.ts
- size: function
- cause: picker default conflated with an explicit stop override
- confidence: sure

## The keys timeline accepts scrub gestures without moving playback
- where: apps/playground/src/app/PatchPanel.tsx:261 (PatchPanel)
- scenario: Click or drag the editable keys timeline ruler to inspect a pose. Timeline forwards the requested time to its onSeek handler, which discards it, leaving the voice and playhead where they were. The scrub should seek the voice through blits.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoiceColumn.tsx
- size: function
- cause: empty timeline seek handler
- confidence: sure

## A default tween displays linear while playback uses CSS ease
- where: apps/playground/src/app/PatchPanel.tsx:308 (PatchPanel)
- scenario: Switch a voice to a blank tween. Its unset ease runs with blits' CSS ease, but the picker displays a straight linear curve. Choosing linear after another curve also stores undefined, restoring CSS ease instead of the selected curve.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/EaseField.tsx
- size: function
- cause: shared easing field assumes every runtime default is linear
- confidence: sure

## Named curves selectable in the patch editor cannot be reopened from a saved composition
- where: apps/playground/src/app/EaseField.tsx:89 (EaseField)
- scenario: Pick a Penner curve such as easeInQuad for patch or channel ease and save the composition. The editor writes the curve name and playback supports it, but load validation only accepts linear, CSS names and numeric curve objects, so the same composition fails to reopen. The key editor exposes the same named choices.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/load.ts
- size: function
- cause: loader and easing picker disagree on supported names
- confidence: sure

## The playhead places a reverse one-shot at the first key before it starts
- where: apps/playground/src/app/PatchPanel.tsx:62 (phaseOf)
- scenario: Set a nonlooping 1000 ms keys voice to rate -1 with a future start. Its pending handle reports elapsed 1000, the end where the voice will begin, but phaseOf wraps that to 0 until playback starts. A forward one-shot on its exact final sample can likewise display 0 before the handle reports done.
- evidence: read
- severity: medium
- size: function
- cause: modulo wraps exact endpoints without considering finite passes
- confidence: sure

## A finished fractional pass sends the keys playhead to the last key
- where: apps/playground/src/app/PatchPanel.tsx:61 (phaseOf)
- scenario: Open a composition with a 1000 ms keys voice and loop set to 1.5, then let it finish. Blits ends the last pass at 500 ms into the patch. Once elapsed becomes NaN the playhead jumps to 1000 ms instead.
- evidence: read
- severity: low
- size: function
- cause: done fallback assumes a whole last pass
- confidence: sure

## Editing one key's curve can be silently undone by another channel at the same stop
- where: apps/playground/src/app/PatchPanel.tsx:264 (PatchPanel)
- scenario: Open a two-channel stop with offset and scale at the same time and an ease-in curve. Edit the offset key to ease-out. Timeline changes only the offset key, then stopsOf rebuilds the shared stop and the later scale track overwrites the new ease with its old ease-in. The edit should update the shared stop.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/keys.ts
- size: function
- cause: merge takes the last channel's ease without identifying the edited key
- confidence: sure

## Dragging a stepped key to another time loses its curve
- where: apps/playground/src/app/PatchPanel.tsx:264 (PatchPanel)
- scenario: Open a composition whose scale key at 500 ms has a four-step ease and drag the key to 600 ms. The track cannot represent that ease, and the conversion only restores unsupported curves from a previous stop at the destination time, leaving the moved key interpolated with the patch default.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/keys.ts, apps/playground/src/blits/easing.ts
- size: design
- cause: unsupported key easing is preserved by time instead of key identity
- confidence: sure

## Deleting the last key removes the only way to insert another key on that channel
- where: apps/playground/src/app/PatchPanel.tsx:251 (PatchPanel)
- scenario: Delete both keys from the blank keys patch. Its scale track disappears along with the insertion surface, and the patch editor offers no way to add a scale key again except undoing the deletion or replacing the patch. The timeline should allow insertion into an empty channel.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/keys.ts
- size: design
- cause: editable tracks exist only for channels with remaining keys
- confidence: sure

## The key curve picker shows a straight line for inherited or stepped curves
- where: apps/playground/src/app/KeyEditor.tsx:40 (KeyEditor)
- scenario: Give a keys patch ease-in and select a key without an override, or select a stop loaded with a steps ease. The inspector says linear and plots a straight line while blits runs the inherited or stepped curve. On a stepped stop the user cannot switch directly to linear because the picker already shows linear.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/PatchPanel.tsx, apps/playground/src/blits/keys.ts
- size: design
- cause: picker gets the lossy track easing instead of the effective stop curve
- confidence: sure

## The keys playhead advances through a voice frozen at its final pose
- where: apps/playground/src/app/PatchPanel.tsx:195 (PatchPanel)
- scenario: Give a 1000 ms one-shot keys voice freeze-after and let its clock advance to 1250 ms. Its handle remains frozen at the final pose and reports raw elapsed 1250, which the timeline turns into 250 ms. The playhead should stay at the holding point.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoiceColumn.tsx
- size: function
- cause: the timeline wraps the raw clock without respecting freeze and pass limits
- confidence: sure

## Selecting a channel's linear curve can switch it back to inheritance
- where: apps/playground/src/app/ChannelTiming.tsx:33 (channelEase)
- scenario: With a linear patch and an ease-in scale override, open the scale cell and choose linear. The write deletes the override, so changing the patch to ease-out then also changes scale. An explicit linear selection should stay fixed until the override is cleared using the matrix's inheritance action.
- evidence: read
- severity: medium
- size: line
- cause: override depends on the patch's current curve
- confidence: sure

## Live reversal can leave a finished key playhead at the wrong end
- where: apps/playground/src/app/PatchPanel.tsx:195 (PatchPanel)
- scenario: While a forward one-shot keys voice is partway through, use its live rate setter to run it backward to completion. Its handle then reports NaN, but the authored rate remains positive, so the playhead goes to the last key even though playback ended at the first.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoiceColumn.tsx
- size: function
- cause: done endpoint uses the authored rate instead of the live direction
- confidence: sure

## Files read

apps/playground/src/app/ChannelTiming.tsx
apps/playground/src/app/EaseField.tsx
apps/playground/src/app/KeyEditor.tsx
apps/playground/src/app/PatchLive.module.css
apps/playground/src/app/PatchPanel.tsx
apps/playground/src/app/WaveFields.tsx

<!-- done: 13 findings, files read: 6 -->
