## An open from a previous Voice tab mount can overwrite a newer file
- where: apps/playground/src/app/FileButtons.tsx:22 (FileButtons)
- scenario: Select file A, switch to Plots while A's read is pending, return to Voice and open file B. If B finishes first and A finishes later, A's old callback still calls the composition editor. B should remain the active composition.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: request tracking resets on remount without invalidating pending reads
- confidence: sure

## A refused idle bounds edit becomes the base for relative edits
- where: apps/playground/src/app/RulesPanel.tsx:174 (RulesPanel boundsRow)
- scenario: With opacity bounds [0, 1], type 2 in the lower field and pause. The panel refuses the crossed bounds, but the number input records 2 as its idle commit. Replace the text with `-=1.5` in the same focus session and press Enter. The lower bound becomes 0.5, even though applying -1.5 to the actual lower bound of 0 yields -1.5.
- evidence: read
- severity: low
- fix:
- size: line
- cause: idle commits advance the field's baseline even when the bounds edit is rejected
- confidence: sure

## The patch timeline offers a seek for voices that failed to cue
- where: apps/playground/src/app/VoiceColumn.tsx:147 (VoiceColumn)
- scenario: Give a keys voice the same name as an earlier cued voice, then scrub the duplicate's Patch ruler. The timeline still accepts the gesture, but Player.live returns without a handle and the playhead stays put. Key editing should stay available while the ruler indicates that seeking is unavailable.
- evidence: read
- severity: low
- fix: apps/playground/src/app/PatchPanel.tsx
- size: function
- cause: seek callback is supplied when the compiled handle is absent
- confidence: sure

## Opening a file can silently replace invalid UTF-8 in composition text
- where: apps/playground/src/app/FileButtons.tsx:31 (FileButtons)
- scenario: Open an otherwise valid composition saved by an editor in Windows-1252 with the title `Café` (byte E9 for é). File.text decodes the invalid UTF-8 byte as U+FFFD, the JSON and composition validators still accept the title, and saving writes the corrupted title. The open should report a decode error, as the shared-link path does for invalid UTF-8.
- evidence: read
- severity: low
- fix:
- size: line
- cause: file decoding silently substitutes a replacement character
- confidence: sure

## Files read

apps/playground/src/app/FileButtons.tsx
apps/playground/src/app/RulesPanel.tsx
apps/playground/src/app/VoiceColumn.tsx
<!-- done: 4 findings, files read: 3 -->
