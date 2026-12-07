## A voice frozen after its last pass shows the playhead at the first key
- where: apps/playground/src/app/PatchPanel.tsx:59 (phaseOf)
- scenario: Play a 1,000 ms keys patch once with freeze set to after. At the last frame the handle still reports elapsed time, so modulo wraps the playhead to 0 at 1,000 ms and keeps cycling it as raw time advances. The engine holds the last key at 1,000 ms.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoiceColumn.tsx
- size: function
- cause: raw elapsed wrapped without the voice's finite pass limit
- confidence: sure

## Changing one key's curve can be silently undone by another channel
- where: apps/playground/src/app/PatchPanel.tsx:263 (PatchPanel)
- scenario: Give a stop both offset and scale values and an explicit ease. Edit the curve on whichever track is iterated first. The unchanged key on the later track still carries the old ease at that time and overwrites the edited curve when the panel rebuilds the shared stop.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/keys.ts
- size: design
- cause: one shared stop ease round-tripped as independent track eases
- confidence: sure

## The key editor displays step easing as linear and cannot clear it by selecting linear
- where: apps/playground/src/app/KeyEditor.tsx:40 (KeyEditor)
- scenario: Select a key on an imported stop with a four-step ease. The track adapter supplies undefined to the picker, which already displays linear, while playback still steps. Choosing linear cannot clear the old ease because the stop rebuild preserves step easing whenever the track supplies no representable replacement.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/keys.ts, apps/playground/src/app/PatchPanel.tsx
- size: design
- cause: unsupported stored ease and an explicit linear edit share the same representation
- confidence: sure

## The timeline ruler accepts scrub gestures that do nothing
- where: apps/playground/src/app/PatchPanel.tsx:261 (PatchPanel)
- scenario: Press or drag the ruler of a running keys patch. Timeline starts its scrub interaction and sends seek times to the supplied callback, which ignores them. The voice and its playhead continue playing through the gesture.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoiceColumn.tsx
- size: function
- cause: enabled ruler uses an empty seek callback
- confidence: sure

## Graph mode is unreachable in the keys timeline
- where: apps/playground/src/app/PatchPanel.tsx:260 (PatchPanel)
- scenario: Open a keys patch and try to switch its timeline from dope sheet to graph. The panel initializes dope mode and hides Timeline's transport row, which contains the only Graph switch, so the mode cannot change.
- evidence: read
- severity: low
- fix:
- size: line
- cause: hiding transport also hides the mode switch
- confidence: sure

## Selecting linear on a tween restores the default eased curve
- where: apps/playground/src/app/PatchPanel.tsx:308 (PatchPanel)
- scenario: Open a newly created tween. Its picker displays linear while TweenShape defaults to CSS ease. Change it to another named curve and then select linear. The picker sends undefined and the panel deletes the ease property, so playback again uses CSS ease.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/EaseField.tsx
- size: function
- cause: keys and tween eases share a linear interpretation of an absent value
- confidence: sure

## Choosing a named curve can make a saved composition fail to reopen
- where: apps/playground/src/app/EaseField.tsx:89 (EaseField)
- scenario: Choose easeOutQuad for a patch or channel, then export and reopen the composition. The editor writes the name as a string and playback accepts it, but the import validator only accepts linear, CSS names, and the supported object forms. It rejects the composition. The key editor's named-curve path can write the same value.
- evidence: read
- severity: high
- fix: apps/playground/src/blits/load.ts
- size: function
- cause: picker and loader accept different named eases
- confidence: sure

## Moving a key can delete its authored step easing
- where: apps/playground/src/app/PatchPanel.tsx:263 (PatchPanel)
- scenario: Import a scale key at 500 ms with a four-step ease and drag it to 600 ms. The old ease was omitted from the timeline key, and the rebuild looks it up by the new time. The moved key loses the steps and takes the channel or patch fallback.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/keys.ts
- size: design
- cause: unsupported ease recovered by timestamp instead of key identity
- confidence: sure

## A key's curve picker cannot override an inherited curve with linear
- where: apps/playground/src/app/KeyEditor.tsx:40 (KeyEditor)
- scenario: Give the patch ease-in and edit a key without a stop override. The picker shows linear while the segment plays ease-in. Change the key to ease-out and then choose linear. The picker sends undefined, so the rebuild removes the stop override and playback resumes using ease-in.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/PatchPanel.tsx, apps/playground/src/blits/keys.ts
- size: design
- cause: missing override and explicit linear share the same key representation
- confidence: sure

## The wave controls refuse negative cycle counts that playback supports
- where: apps/playground/src/app/WaveFields.tsx:25 (waveNodes)
- scenario: Import a sine wave with cycles set to -1, which runs the wave backward, then try to author -2 in the cycles field. The field has a zero minimum and writtenWave rejects negative edits, although the loader and wave sampler both accept them.
- evidence: read
- severity: low
- fix:
- size: function
- cause: editor imposes a nonnegative cycle count
- confidence: sure

## Setting a channel back to linear can make it follow future patch ease edits
- where: apps/playground/src/app/ChannelTiming.tsx:27 (channelEase)
- scenario: With the patch ease unset, set one channel to ease-in and then choose linear for that channel. The matrix deletes its override. Later change the patch ease to ease-out and the channel starts easing out too, even though the user selected linear in the channel editor and never reset it to inheritance.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: an explicit linear choice is collapsed into inheritance when the current patch is linear
- confidence: sure

## Deleting a channel's last key leaves no lane where it can be added back
- where: apps/playground/src/app/PatchPanel.tsx:251 (PatchPanel)
- scenario: Delete both scale keys in a new keys patch. The scale track disappears because tracksOf only returns channels still present on a stop. The editor has no add-track control and the timing matrix also disappears when the patch has no writes. Ordinary key insertion is unavailable until the user undoes the deletion or replaces the patch.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/keys.ts
- size: design
- cause: editable lanes are derived only from existing keys
- confidence: sure

## Files read

apps/playground/src/app/ChannelTiming.tsx
apps/playground/src/app/EaseField.tsx
apps/playground/src/app/KeyEditor.tsx
apps/playground/src/app/PatchLive.module.css
apps/playground/src/app/PatchPanel.tsx
apps/playground/src/app/WaveFields.tsx

<!-- done: 12 findings, files read: 6 -->
