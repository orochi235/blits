## The frame-loop bar stays stale after a panel seek while paused
- where: site/src/live/guides/frame-loop.ts:112 (frames.after)
- scenario: Pause midway through a trip and seek to its start in the debug panel → the mix rewinds, but the bar keeps its previous position until playback resumes. The ticker's wake gate suppresses the only paint path while paused.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: painting depends on the playback ticker
- confidence: sure

## Blurring the frame-loop demo after a rewind can erase the recorded future
- where: site/src/live/guides/frame-loop.ts:187 (blur)
- scenario: Record a second trip, rewind into the first trip, release the panel hold, and switch windows before reaching the second cue → the blur settle fades the restored first trip, branching the tape and losing the second cue from the active branch. Focus changes should preserve the recorded future.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: blur settles without checking for a recorded future
- confidence: sure

## The frame-loop ticker sleeps before a recorded cue can replay
- where: site/src/live/guides/frame-loop.ts:96 (ticker member inert getter)
- scenario: Finish a trip, leave a gap, then cue another. Rewind to just before the first trip ends, release the panel hold, and let it play → the ticker stops as the first trip ends because the later cue has yet to replay and no voice remains active. The ticker should continue through the gap to replay the recorded cue.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: ticker sleep ignores future tape calls
- confidence: sure

## Refocusing the React demo can raise a card the pointer already left
- where: site/src/live/guides/react-stage.tsx:196 (Card onPointerLeave)
- scenario: Hover a card, switch focus to another window while keeping this one visible, and move the pointer off the card while the blur fade is still in progress → pointer leave skips the already fading hover voice. On refocus the settle helper rises that same voice, leaving the card raised even though the pointer is elsewhere.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pointer leave cannot revoke a settle fade's scheduled rise
- confidence: likely

## The scrubber guide leaves dots and ghosts stale after a paused panel seek
- where: site/src/live/guides/scrubbing.ts:116 (demo frame registration)
- scenario: Pause the demo with its stage control, then seek back in the debug panel → the dots, projected ghosts, slider and time label stay at the old position. The range input's own seek handler draws immediately, but the panel path has no seek or wake listener to request a paint while the frame loop is stopped.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: external seeks have no paused redraw path
- confidence: sure

## Files read

site/src/live/guides/frame-loop.ts
site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts
site/src/live/guides/scrubbing.ts

<!-- done: 5 findings, files read: 6 -->
