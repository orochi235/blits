## Ruler arrow keys scrub and scroll the page together
- where: apps/playground/src/widgets/ScoreLanes/Ruler.tsx:38 (Ruler)
- scenario: Focus the playhead in either score view on a scrollable page and press Down or Up. The slider seeks by 100 ms and leaves the browser free to scroll the page. It should consume the arrow key just as it consumes Home and End.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/Ruler.tsx
- size: line
- cause: arrow-key default action is left enabled
- confidence: sure

## Group headings can paint over their status and timeline
- where: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx:96 (HeaderLane)
- scenario: Load a group named “Entrance and settle” or nest a group with the “· backward” suffix. The heading starts farther right with each nesting level and has no right-hand clip. It can overlap the span’s “fell” status and reach into the time axis. Clip headings already clip to the label column.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx
- size: function
- cause: header label has no column clip or reserved status space
- confidence: sure

## Secondary-button presses change the selected group
- where: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx:48 (HeaderLane)
- scenario: With a clip selected, right-click a group title or bar without Alt. The header press changes the selection as the browser opens its context menu. A secondary press on a clip body or an Alt-press on the group bar leaves selection alone because those handlers check the pointer button.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx
- size: line
- cause: header selection bypasses the primary-button guard
- confidence: sure

## Group selection buttons ignore assistive click activation
- where: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx:102 (HeaderLane)
- scenario: Activate a group with assistive technology that dispatches a click without a pointer press or keydown. Both the off-screen group’s label button and the visible group’s bar button ignore the activation, while the adjacent fold button handles it.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx
- size: function
- cause: selection handles pointer and keyboard events without handling click activation
- confidence: sure

## Adding two announcements puts both names on top of each other
- where: apps/playground/src/widgets/ScoreLanes/Marks.tsx:21 (MarkLines)
- scenario: Press “add mark” twice in the composition editor and leave the times at their defaults. AnnouncedFields produces distinct names at the same time. Both score views paint them at exactly the same x and baseline, making the labels unreadable instead of showing both names.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/Marks.tsx, apps/playground/src/widgets/ScoreLanes/Ruler.tsx, apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: function
- cause: mark labels have no placement rule for coincident or overlapping names
- confidence: sure

## A mark at the left edge can lose the beginning of its name
- where: apps/playground/src/widgets/ScoreLanes/Marks.tsx:21 (MarkLines)
- scenario: Set an announced mark to 0 and give it a name such as “Opening cue for background voices”. With the default label column its name ends at x=137 and extends past the SVG’s left edge, where it is clipped. Ruler tick labels already choose an anchor based on available room.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/Marks.tsx, apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: function
- cause: mark labels always extend left of their timestamp
- confidence: sure

## Hit notches stop after 200 passes even when more hits fit on screen
- where: apps/playground/src/widgets/ScoreLanes/Marks.tsx:44 (tickTimes)
- scenario: Extend the marks-and-hits preset to 60 seconds and author a looping 250 ms voice with a hit at the start of each pass. scoreHits.ts gives that clip an infinite tick count. The booker continues hitting after 50 seconds, but the score stops drawing those notches even though the remaining ten seconds are in view.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/Marks.tsx
- size: function
- cause: a cap for editing and drawing pass dividers truncates authored hit coverage
- confidence: sure

## Color tracks can erase brief changes already captured by the recorder
- where: apps/playground/src/widgets/ScoreLanes/track.ts:20 (stops)
- scenario: A 12-second score with a color-only voice flashes for about 100 ms between two retained samples. The 241-sample recording captures the flash, but TrackLayers uses the default stride of four, giving about 200 ms between retained samples. If the retained samples have the same color, the entire score gradient omits the flash.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/track.ts
- size: function
- cause: fixed-stride color sampling ignores intervening changes
- confidence: sure

## Collapsed strips can keep showing the old timing after an edit
- where: apps/playground/src/widgets/ScoreLanes/Strips.tsx:104 (Strips)
- scenario: Open the tracks and let them finish sampling, then close them and edit a voice’s start in the voice panel. useCourses keeps the old track map and suspends new sampling while the score is closed. Strips prefers that old track over the current clip outline, so the visible strip stays at its former start until the tracks are opened and resampled. The same precedence can show an old track for a row that has become pending.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/Strips.tsx, apps/playground/src/app/useCourses.ts
- size: design
- cause: retained tracks have no freshness check in the collapsed renderer
- confidence: sure

## A group at the score endpoint has no usable selection bar
- where: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx:43 (HeaderLane)
- scenario: Set a group’s visible start to exactly the score duration. barOf returns a zero-width extent at the right edge, so HeaderLane exposes the degenerate polygon as the keyboard selection button and hides the real label from keyboard navigation. An undrawable bar should leave the label as the selection target, as happens when the group starts beyond the endpoint.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx
- size: line
- cause: a zero-width clipped extent is treated as a visible bar
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx
apps/playground/src/widgets/ScoreLanes/Marks.tsx
apps/playground/src/widgets/ScoreLanes/Ruler.tsx
apps/playground/src/widgets/ScoreLanes/ScoreLanes.module.css
apps/playground/src/widgets/ScoreLanes/Strips.tsx
apps/playground/src/widgets/ScoreLanes/TrackLayers.tsx
apps/playground/src/widgets/ScoreLanes/track.ts
<!-- done: 9 findings, files read: 7 -->
