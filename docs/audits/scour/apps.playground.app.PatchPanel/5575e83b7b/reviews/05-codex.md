## A channel loses its explicit linear override when the patch also uses linear
- where: apps/playground/src/app/ChannelTiming.tsx:32 (channelEase)
- scenario: With a linear patch and an eased channel, select Linear for the channel, then change the patch to ease-in. The channel switches to ease-in because selecting Linear deleted its override. The matrix already offers a separate inheritance reset, so the explicit Linear selection should stay linear.
- evidence: read
- severity: medium
- size: line
- cause: explicit linear conflated with inheritance
- confidence: sure

## The tween ease picker shows linear while the tween uses CSS ease
- where: apps/playground/src/app/PatchPanel.tsx:308 (PatchPanel)
- scenario: Create a tween with its default ease. EaseField receives undefined and shows Linear, but TweenShape defaults to CSS ease. Selecting Linear after another preset clears the stored ease and restores CSS ease, so the picker also cannot set actual linear playback.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/EaseField.tsx
- size: function
- cause: keyed-patch defaults reused for tween ease
- confidence: sure

## Clicking or dragging the key timeline ruler cannot seek
- where: apps/playground/src/app/PatchPanel.tsx:261 (PatchPanel)
- scenario: Click the ruler at 500 ms or drag the playhead to a key. Timeline dispatches the seek and the empty callback discards it, leaving the playhead and preview where the voice clock was. The seek affordance should scrub the actual voice.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/PatchPanel.tsx, apps/playground/src/app/VoiceColumn.tsx
- size: function
- cause: seek callback is a no-op
- confidence: sure

## The playhead wraps a completed fractional loop to the wrong endpoint
- where: apps/playground/src/app/PatchPanel.tsx:59 (phaseOf)
- scenario: Play a 1000 ms keyed patch for 1.5 passes. Once the handle is done, elapsed is NaN and a positive rate sends the cursor to 1000 ms, although the last pass ends at 500 ms. The helper should preserve the actual terminal phase, including fractional passes and finite end boundaries.
- evidence: read
- severity: medium
- size: function
- cause: terminal phase inferred from rate alone
- confidence: sure

## Setting one channel's key easing changes another channel at the same stop
- where: apps/playground/src/app/PatchPanel.tsx:264 (PatchPanel)
- scenario: Give scale and turn keys at the same timestamp and change the selected scale key's curve. Timeline edits the scale track, then stopsOf folds both tracks into one stop with one ease. Turn now uses the same curve, or a later track with an existing curve overwrites the scale edit. The editor should expose the shared stop curve and update it consistently.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/PatchPanel.tsx, apps/playground/src/app/KeyEditor.tsx, apps/playground/src/blits/keys.ts
- size: design
- cause: per-track editing of shared stop metadata
- confidence: sure

## The keys timeline's graph mode has no reachable switch
- where: apps/playground/src/app/PatchPanel.tsx:258 (PatchPanel)
- scenario: Open a keyed patch and try to switch from the dope sheet to the graph. The panel starts in dope mode and hides Timeline's transport row, which is where Timeline wires its graph toggle. There is no other caller of setMode, so graph editing stays inaccessible.
- evidence: read
- severity: medium
- size: function
- cause: graph toggle hidden with transport
- confidence: sure

## Dragging a key drops its authored steps curve
- where: apps/playground/src/app/PatchPanel.tsx:264 (PatchPanel)
- scenario: Import a keyed stop at phase 0.5 with steps easing, then drag it to phase 0.6. tracksOf cannot represent its steps curve, and stopsOf can only recover it by looking up the stop's new timestamp in the old stops. Playback at the moved key falls back to the patch or channel ease instead of keeping steps.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/keys.ts
- size: design
- cause: unsupported easing preserved by timestamp instead of key identity
- confidence: sure

## The key editor cannot select a linear segment over a non-linear patch
- where: apps/playground/src/app/KeyEditor.tsx:40 (KeyEditor)
- scenario: Set a patch to ease-in and a stop to ease-out, then choose Linear in the key editor. EasingPicker emits undefined, which removes the stop override and makes blits use ease-in. The selected segment should play linearly, with inheritance available as a distinct choice.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/keys.ts
- size: function
- cause: linear picker value doubles as no override
- confidence: sure

## A reverse one-pass voice starts with its playhead at the wrong end
- where: apps/playground/src/app/PatchPanel.tsx:62 (phaseOf)
- scenario: Cue a reverse non-looping 1000 ms keyed voice without a seek override. Its clock starts at 1000 ms, where blits samples the last key. The panel's modulo puts the playhead at 0 until the clock moves, so a paused preview at that exact position shows the wrong end of the ruler.
- evidence: read
- severity: low
- size: function
- cause: finite end folded to the next pass
- confidence: sure

## Wave cycles can be loaded negative but cannot be authored in the editor
- where: apps/playground/src/app/WaveFields.tsx:42 (writtenWave)
- scenario: Load a saw wave with cycles set to -1. The loader and wave sampler accept it and the saw runs backward, but the cycles field is bounded at zero and its setter rejects negative edits. The same valid reverse wave should be editable and authorable.
- evidence: read
- severity: low
- size: line
- cause: editor imposes an unsupported sign restriction
- confidence: sure

## A keyed patch cannot gain a new channel in its timeline
- where: apps/playground/src/app/PatchPanel.tsx:251 (PatchPanel)
- scenario: Switch a patch to keys and try adding an offset key to its default scale animation. tracksOf supplies only channels already present in the stops and Timeline can only insert into a supplied lane. There is no control to create an offset lane or its first key. Deleting the last key on an existing lane leaves the same inability to re-add it.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/keys.ts
- size: design
- cause: available lanes derived exclusively from existing keys
- confidence: sure

## Files read

apps/playground/src/app/ChannelTiming.tsx
apps/playground/src/app/EaseField.tsx
apps/playground/src/app/KeyEditor.tsx
apps/playground/src/app/PatchLive.module.css
apps/playground/src/app/PatchPanel.tsx
apps/playground/src/app/WaveFields.tsx

<!-- done: 11 findings, files read: 6 -->
