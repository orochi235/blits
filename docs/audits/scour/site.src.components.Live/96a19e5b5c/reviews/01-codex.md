## Run again can restart a paused demo without its opening animation
- where: site/src/components/Live.tsx:51 (Live)
- scenario: On the Frame loop guide, click Pause, click Run again, then click Play. Live starts a fresh run with the old hold still on the root. The guide's initializer skips its opening trip when held, and resuming only wakes the ticker. The bar stays at rest until manually cued. Run again should replay the opening trip or leave that trip ready to play on resume.
- evidence: read
- severity: medium
- fix: site/src/live/guides/frame-loop.ts
- size: function
- cause: restart inherits hold before initialization
- confidence: sure

## A failed demo download leaves a blank stage with working-looking controls
- where: site/src/components/Live.tsx:36 (Live)
- scenario: Load the page shell and then lose connectivity before the demo chunk arrives, or keep a cached page open across a deployment that removes that chunk. The dynamic import rejects unhandled, and Play and Run again can never show the demo or explain the failure. The stage should surface the load error.
- evidence: read
- severity: medium
- size: function
- cause: unhandled dynamic import rejection
- confidence: sure

## Changing the demo file can leave the previous demo running or install a stale result
- where: site/src/components/Live.tsx:36 (Live)
- scenario: Rerender a mounted Live with a different valid of value. The old demo continues until the replacement import completes, and if the older import completes after the new one it can replace the new demo indefinitely. Only the module for the current prop should run.
- evidence: read
- severity: low
- size: function
- cause: unkeyed asynchronous module state
- confidence: sure

## Already-playing demos ignore a newly enabled reduced-motion preference
- where: site/src/components/Live.tsx:24 (Live)
- scenario: Open a guide with reduced motion off, leave its demo playing, then enable reduced motion in the OS or browser and return to the guide. Live resumes automatically because allowed was initialized only at mount. The demo should honor the new preference and wait for Play.
- evidence: read
- severity: low
- size: function
- cause: media query read only at mount
- confidence: sure

## Losing focus hides the manual pause state
- where: site/src/components/Live.tsx:77 (Live)
- scenario: Pause a demo, then switch windows. Its control now says “Paused — focus to resume.” Switching back leaves the hold set and the demo paused. The control should explain that Play is still required.
- evidence: read
- severity: low
- size: line
- cause: focus status masks manual hold
- confidence: sure

## Stopping a scrolled-off demo removes its height from the page
- where: site/src/components/Live.tsx:54 (Live)
- scenario: Scroll past a tall canvas demo so that its stage leaves the viewport. Removing the canvas reduces the stage to its CSS minimum height, moving all following content upward in document coordinates. Scrolling back up rebuilds the tall stage as soon as the short placeholder intersects, moving the following content down again. Navigation and scroll position should stay stable across the demo's stop and restart.
- evidence: read
- severity: medium
- fix: site/src/styles/live.css
- size: function
- cause: teardown removes the stage's measured layout
- confidence: likely

## A previous copy attempt clears feedback for a newer one
- where: site/src/components/CopyCode.astro:16 (copy)
- scenario: Click a code block's Copy button twice one second apart. The first click's timer restores the button after only half a second of feedback for the second click. A newer copy's result should remain visible for its own full feedback interval.
- evidence: read
- severity: low
- size: function
- cause: each click schedules an independent reset
- confidence: sure

## CRLF snippet files expose the scaffolding that Listing promises to omit
- where: site/src/components/Listing.astro:23 (Listing)
- scenario: Build from a Windows checkout that converts TypeScript files to CRLF, including snippets/guides/frame-loop/ticker.ts. Splitting on newline leaves a carriage return on the separator line, so the exact match fails and the displayed listing includes checker-only declarations.
- evidence: read
- severity: low
- size: line
- cause: separator detection assumes LF
- confidence: sure

## Source can omit real imports or fail the build on text that only looks like an import
- where: site/src/components/Source.astro:34 (Source)
- scenario: Write a valid relative import with double quotes, such as importing "./kit/draw" from Voice.tsx, and Source silently omits the dependency. Conversely a comment with `import './missing'` is treated as a dependency and throws during the page build. The displayed tree should follow the file's actual imports.
- evidence: read
- severity: low
- size: function
- cause: raw-text pattern substitutes for import parsing
- confidence: sure

## Source cannot resolve a relative directory import backed by a TSX index
- where: site/src/components/Source.astro:25 (resolve)
- scenario: Move a shared explainer component into widget/index.tsx and import it from './widget'. The normal bundler resolves the directory import, while Source throws at page build because its candidate list includes index.ts only. Valid relative TSX directory imports should be listed.
- evidence: read
- severity: low
- size: line
- cause: incomplete index extension lookup
- confidence: sure

## The install command's copy feedback is only exposed through CSS
- where: site/src/components/CopyCode.astro:23 (data-copy click handler)
- scenario: Activate the homepage install command with a screen reader. Both success and clipboard refusal only update a data attribute rendered by a CSS pseudo-element, with no live status to announce the outcome. A reader should hear whether the copy succeeded or whether they need to select the text.
- evidence: read
- severity: low
- size: function
- cause: copy outcome lacks an accessible status update
- confidence: sure

## Files read

site/src/components/CopyCode.astro
site/src/components/DebugPanel.astro
site/src/components/Listing.astro
site/src/components/Live.tsx
site/src/components/Pager.astro
site/src/components/Source.astro

<!-- done: 11 findings, files read: 6 -->
