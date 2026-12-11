## A Three.js redraw can write new hover calls into debugger playback
- where: site/src/live/guides/three.ts:247 (redraw paint callback)
- scenario: Pause the scene with the debug panel, leave the pointer in an empty spot on the canvas next to a bobbing mesh, and step the held clock until the mesh moves under that spot. With no recorded calls ahead, the wake redraw calls hover with editing enabled and cues a glow even though the step should only display the pose at the new playhead. Regular animation frames also call this callback, so the frame loop can cue, fade, and rise voices from paint despite CLAUDE.md restricting it to syncing, probing, and drawing.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: hover input handling runs inside the shared paint callback
- confidence: sure

## The Three.js guide can use an old pointer position when the window regains focus
- where: site/src/live/guides/three.ts:163 (point)
- scenario: Hover the leftmost mesh, switch focus to another window without leaving the canvas, and move the pointer to the right half of the still-visible canvas while the other window remains focused. The canvas can receive pointer moves without having window focus. On switching back with the keyboard, the focus handler checks the old coordinates against the canvas, finds that they still belong to it, and resumes hover tracking at the old position until another pointer move. The glow and cursor should follow the new position.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the focus guard discards pointer coordinates as well as hover edits
- confidence: likely

## The React render counter omits renders that never commit
- where: site/src/live/guides/react.ts:12 (run)
- scenario: Run the guide with the development React build. Its own StrictMode wrapper invokes component render functions twice to detect impurities, but useRendered reports only from a committed effect and explicitly deduplicates the rehearsal. The on-screen count labeled React renders omits those render invocations, undercounting the work the guide purports to compare against drawn frames.
- evidence: read
- severity: low
- fix:
- size: line
- cause: a commit count is displayed as a render count
- confidence: sure

## Files read

site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts
site/src/live/guides/three-fit.ts
site/src/live/guides/three-render.ts
site/src/live/guides/three.ts

<!-- done: 3 findings, files read: 7 -->
