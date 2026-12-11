## Fade-out handles appear at the viewport edge for fades that have not started
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:23 (ClipHandles)
- scenario: Set the Arrangement Controls duration to 1000 ms. Wave's fade-out starts at 2000 ms, but selecting Wave shows a focusable fade-out handle at the right edge of its flat, visible first pass. Dragging it changes the fade beyond the viewport. The fade-out handle should appear when its start is in view.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: fade visibility ignores the viewport
- confidence: sure

## The pass handle can be displaced to the wrong side of a visible pass end
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:31 (ClipHandles)
- scenario: In Arrangement, reduce Wave to one pass, set fade-out to zero, and extend fade-in to the full 1000 ms. The fades coincide at the visible end and move the pass hit area nine SVG units left of that end. The actual end has no pass drag target, so Alt-dragging from the lower part of the visible right edge initiates a start link through the body instead of an end link.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: overlap avoidance moves the pass target off its edge
- confidence: sure

## A voice's own anchored end is announced as a group cut
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:85 (ClipHandles)
- scenario: Give a top-level 1000 ms keys voice an end anchor at 300 ms, as in apps/playground/test/score-placed.test.ts. The adapter sets cut.at to 300 and the pass slider announces “cut at 0.30s by its group,” even though this voice has no group. Announce the cutoff without attributing it to a group unless its origin is known.
- evidence: read
- severity: low
- fix:
- size: line
- cause: any cutoff is treated as an owner cutoff
- confidence: sure

## A freeze-after hatch extends past the end of its owner
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:205 (ClipLane)
- scenario: Place a short keys voice with freeze after inside an owner that ends later, with the viewport extending beyond both. The producer sets clip.cut to the owner's end. When that falls after the clip's own drawn end, cutOf returns undefined and the hatch stretches all the way to the score's right edge. The hatch should stop where the owner releases the voice.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the hatch ignores owner cutoffs after the nominal clip end
- confidence: sure

## Skipped clips still paint freeze and stagger overlays
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:153 (ClipLane)
- scenario: Give a child under a span a freeze and a stagger, then make the span shed it. placeFrom marks the clip skipped and retains the freeze flags, and the clip can also retain its spread. Expanded lanes still render hatch and spread overlays, suggesting a held frame or subject starts for a clip that was skipped. The skipped row should show only its natural-length outline, as the collapsed lanes do.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: hatch and spread omit the skipped guard
- confidence: sure

## Motion clips offer hatch edits that the score cannot display
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:35 (menuItems)
- scenario: Select a spring voice in the playground and choose Hatch before. The edit writes the freeze setting, but clipOf suppresses all freeze flags on motion patches because the engine ignores freeze for them. Reopening the menu shows No hatch as current. Unsupported hatch actions should be omitted or disabled for those voices.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/clip.ts, apps/playground/src/widgets/ScoreLanes/index.ts
- size: design
- cause: the hatch menu has no capability information
- confidence: sure

## Story link edits draw anchors without applying their placement
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:125 (useEdits)
- scenario: In Arrangement, Alt-drag the start of Wave onto Settle's end. The story draws a link from that endpoint, but Wave stays at time zero and can still be moved with the arrow keys. The playground's corresponding edit anchors the voice and locks its body. Existing story links also go stale when a target changes, such as when Wave's fade-out changes but Spin stays at its original start.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/story-edits.ts
- size: design
- cause: links and clips are edited as independent fixtures
- confidence: sure

## Score stories scrub a React cursor instead of a blits timeline
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:113 (usePlayhead)
- scenario: Scrub Arrangement or Groups and the story stores the new time in React state or Forge args. There is no mix or voice to seek and no named mix for the panel to control. CLAUDE.md requires demos to route scrubbing through blits and show the resulting mix or voice time.
- evidence: read
- severity: low
- fix:
- size: design
- cause: the demo uses an independent playhead
- confidence: sure

## A previously escapable any join can conceal a new circular wait
- where: apps/playground/src/widgets/ScoreLanes/story-edits.ts:25 (editLink)
- scenario: In Arrangement, Drift's end already waits on either Wave's end or Settle's end. Link Wave's end to Drift's end, which is legal while Settle's end is independent. Then link Settle's end to Wave's end. Every alternative now waits inside the cycle, but the check revisits Wave while following Drift's first branch and returns false, so the any check accepts the edit. The second edit should be rejected.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: revisiting a dependency is counted as an independent escape
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx
apps/playground/src/widgets/ScoreLanes/ClipLane.tsx
apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx
apps/playground/src/widgets/ScoreLanes/keys.ts
apps/playground/src/widgets/ScoreLanes/story-edits.ts

<!-- done: 9 findings, files read: 5 -->
