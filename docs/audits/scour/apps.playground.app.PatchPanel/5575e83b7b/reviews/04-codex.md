## Selecting linear tween easing restores CSS ease instead
- where: apps/playground/src/app/PatchPanel.tsx:307 (PatchPanel)
- scenario: Set a tween to ease-in and then select linear in the picker → EaseField passes undefined and PatchPanel removes the override, so blits plays its default CSS ease while the picker displays linear. A linear selection should produce constant progress.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/EaseField.tsx
- size: function
- cause: picker and tween disagree on the meaning of an unset curve
- confidence: sure

## Editing one key's curve can leave its old curve in place or change another channel
- where: apps/playground/src/app/KeyEditor.tsx:40 (KeyEditor)
- scenario: Select the scale key at a time shared with an opacity key, where the stop has ease-in, and pick linear → the editor clears the scale track's easing only, then stopsOf restores ease-in from the opacity track. Choosing a new non-linear curve likewise competes with the unedited track's old curve, or changes both channels when the new curve wins. The editor needs to apply and present the shared stop curve consistently.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/PatchPanel.tsx, apps/playground/src/blits/keys.ts
- size: design
- cause: per-key editor writes into a stop-wide easing model
- confidence: sure

## Moving a key can discard the stop's steps curve
- where: apps/playground/src/app/PatchPanel.tsx:264 (PatchPanel)
- scenario: Import a keys patch with a single channel and a four-step ease on a stop at 500 ms, then drag it to 600 ms → tracksOf omits the steps easing and stopsOf only recovers it by matching the previous time, so the moved key plays the fallback curve. A move should carry its curve with it.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/keys.ts
- size: design
- cause: unsupported curves preserved by timestamp instead of key identity
- confidence: sure

## Selecting linear on an inheriting channel cannot pin linear while the patch is linear
- where: apps/playground/src/app/ChannelTiming.tsx:52 (ChannelTiming)
- scenario: With an unset channel ease and an initially linear patch, set the channel to ease-in, then choose linear and change the patch to ease-out → channelEase removed the channel override, so the channel also becomes ease-out. A selection of linear should stay linear until the channel is explicitly reset to auto.
- evidence: read
- severity: medium
- size: function
- cause: explicit linear selection collapsed into inheritance
- confidence: sure

## A saved patch can be rejected after selecting a named easing
- where: apps/playground/src/app/EaseField.tsx:90 (EaseField)
- scenario: Choose a named Penner curve such as easeOutBack for a keys patch, then save and reopen the composition → the picker writes the name into the patch and the saved file preserves it, but load only accepts linear, the CSS names, or easing objects. A selectable, playable curve should survive save and reopen. The per-key picker exposes the same path through stopsOf.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/load.ts
- size: function
- cause: easing menu and file validator accept different names
- confidence: sure

## The keys ruler accepts scrubbing gestures without seeking
- where: apps/playground/src/app/PatchPanel.tsx:261 (PatchPanel)
- scenario: Press or drag on the keys ruler away from the playhead → Timeline and TimeRuler process the seek gesture, but the no-op callback leaves the live voice and its playhead where they were. The scrub should seek through blits, or the ruler should be presented without a scrub interaction if it is display-only.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoiceColumn.tsx
- size: function
- cause: seek interaction wired to an empty callback
- confidence: sure

## The keys playhead wraps to the first frame while a frozen voice displays its last frame
- where: apps/playground/src/app/PatchPanel.tsx:59 (phaseOf)
- scenario: Play a 1000 ms nonrepeating keys patch from scale 1 to 2 with freeze after → when the voice reaches its end, the mix holds scale 2 but the playhead wraps to 0 and continues to use the raw clock remainder. The playhead should stay at 1000 ms while the voice holds the endpoint. A completed imported fractional loop similarly reports a whole endpoint instead of the last partial pass.
- evidence: read
- severity: medium
- size: function
- cause: raw elapsed modulo ignores finite passes and frozen endpoints
- confidence: sure

## Deleting a channel's last key removes its only way to add keys
- where: apps/playground/src/app/PatchPanel.tsx:251 (PatchPanel)
- scenario: Delete every key on the sole scale lane, or open a valid keys patch with an empty stop list → tracksOf emits no scale lane and Timeline can only insert on existing lanes, so the patch cannot be populated in the editor. An empty keys patch needs a way to add its first key or restore an empty lane.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/keys.ts
- size: design
- cause: editable lanes derived exclusively from existing keys
- confidence: sure

## Editing a key value can remove an explicit linear override
- where: apps/playground/src/app/PatchPanel.tsx:264 (PatchPanel)
- scenario: Load a patch with ease-in at patch level and a stop with explicit linear easing, then change only a key's value → tracksOf turns the explicit linear into undefined, and stopsOf does not restore it, so the segment begins following ease-in. Value edits should preserve the authored stop curve.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/keys.ts
- size: function
- cause: explicit linear and absent easing share the same track representation
- confidence: sure

## The period field cannot author an aperiodic function patch
- where: apps/playground/src/app/PatchPanel.tsx:124 (schemaOf)
- scenario: Switch a patch to fn and enter a period of 0 to make a stateful function run without an end → the number field enforces a minimum of 1 ms, even though the write handler accepts zero and the playground documents zero-period fn voices. The field should allow the aperiodic setting, and the composition should reopen with it intact.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/load.ts
- size: function
- cause: form and loader require a positive period for a patch that supports zero
- confidence: sure

## Files read

apps/playground/src/app/ChannelTiming.tsx
apps/playground/src/app/EaseField.tsx
apps/playground/src/app/KeyEditor.tsx
apps/playground/src/app/PatchLive.module.css
apps/playground/src/app/PatchPanel.tsx
apps/playground/src/app/WaveFields.tsx

<!-- done: 10 findings, files read: 6 -->
