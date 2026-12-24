## The debugging demo never recognizes the mounted panel
- where: site/src/live/guides/debugging.ts:129 (panelOn)
- scenario: Open the panel using the demo button. The reload enables the panel, whose mount appends the host directly to document.documentElement. The demo searches and observes direct children of document.body, so it still offers “Open the debug panel” and another click reloads the page. It should show “The debug panel is on” and disable the button.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: wrong panel host parent
- confidence: sure

## The lamp controls can change the held pose without recording the change
- where: site/src/live/guides/debugging.ts:108 (Hop handler and idleButton handler)
- scenario: Stop idle with the panel released, let it finish, then hold the mix in the panel and seek back before that stop. Press Hop or Stop idle in the demo. The handlers call cue or fade directly while the old stop still lies ahead, so the hold mutes their tape records. An idle fade can appear in the lamps and readout but disappear on a reseek, and a hop can be lost on a reseek. These actions should be recorded from the position where the panel gives the mix back, or the controls should be unavailable during the hold.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: direct voice mutations bypass hold deferral
- confidence: sure

## Dot clicks during a debugger rewind fail to create a replayable branch
- where: site/src/live/guides/scrubbing.ts:70 (dot click handler)
- scenario: Click a dot once, then use the panel to hold the mix and seek to before that hop. Click a dot again while still held. The direct cue changes the held mix, but tape recording is muted because the first hop is still ahead. hasFuture stays true, so the slider also retains the old endpoint. The second hop disappears on a reseek, and the old hop still replays instead of the click creating the new branch described by the demo.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: taping and branch detection assume the mix is unheld
- confidence: sure

## Files read

site/src/live/guides/debugging.ts
site/src/live/guides/scrubbing.ts

<!-- done: 3 findings, files read: 2 -->
