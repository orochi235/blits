## An earlier demo import can overwrite the current selection
- where: site/src/components/Live.tsx:36 (Live)
- scenario: Render with a slow-loading demo A, then change `of` to demo B while A is loading. If B resolves first and A resolves second, A replaces B and remains mounted under B's prop. An already running A also remains active while B loads. The active run should belong to the current `of`.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: loaded run has no association with the requested prop
- confidence: sure

## A failed demo import leaves playback controls over an empty stage
- where: site/src/components/Live.tsx:36 (Live)
- scenario: Open a guide after deployment with an older page cached and the demo chunk gone. The import rejects without a handler, the stage stays empty, and Run again only changes the run counter so it cannot recover or explain the failure.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: rejected loads have no UI state or retry path
- confidence: sure

## Run again leaves a paused demo paused
- where: site/src/components/Live.tsx:92 (Live)
- scenario: Pause the Start page demo and click Run again. The old run stops and a fresh run reads the stage's existing held attribute, so it draws one frame and waits. Run again should start playback from the beginning.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: restart leaves the held state set
- confidence: sure

## An earlier copy timer clears feedback from a newer click
- where: site/src/components/CopyCode.astro:16 (copy)
- scenario: Copy a code block successfully, then click the same button again a second later. The first click's timer restores Copy only half a second after the latest success, despite the 1.5-second feedback duration.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: overlapping feedback timers
- confidence: sure

## Source skips valid relative imports written with double quotes or import calls
- where: site/src/components/Source.astro:34 (dependency scan)
- scenario: Change an explainer's helper import from single quotes to double quotes, or load the helper with `import('./helper')`. The explainer can use the helper, yet its Source disclosure omits the file it promises to show.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: import detection depends on one textual form
- confidence: sure

## Source mistakes import examples in comments for dependencies
- where: site/src/components/Source.astro:34 (dependency scan)
- scenario: Add a comment documenting an alternative `import './optional-helper'` that is absent from the tree. The scanner feeds the comment's path to resolve and throws during page rendering, even though the explainer itself compiles.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: dependency scan ignores source syntax
- confidence: sure

## Source fails to resolve a directory with an index.tsx entry point
- where: site/src/components/Source.astro:25 (resolve)
- scenario: Put a React helper in `helper/index.tsx` and import it with `./helper`. The explainer can resolve the component normally, but the Source disclosure throws because its directory fallback checks only index.ts.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: missing TSX directory fallback
- confidence: sure

## Live ignores reduced-motion changes while a page is open
- where: site/src/components/Live.tsx:24 (Live)
- scenario: Turn on the operating system's reduced-motion setting while an autoplaying demo is open, then scroll away and back. The component retains the original permission and restarts automatically even though reduced motion is now requested and the visitor has never pressed Play.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: preference and explicit playback permission share one initial snapshot
- confidence: sure

## A manually paused demo promises to resume when the window regains focus
- where: site/src/components/Live.tsx:77 (Live)
- scenario: Pause a demo and switch applications. The controls say “Paused — focus to resume” even though returning to the window leaves the stage held and requires pressing Play. The focus message should reflect whether focusing can restore playback.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: focus branch ignores the manual pause state
- confidence: sure

## Listing exposes checker-only declarations from CRLF sources
- where: site/src/components/Listing.astro:22 (listing frontmatter)
- scenario: Build the site from a CRLF checkout of `site/src/snippets/guides/scrubbing/seek.ts`. Splitting the raw file on LF leaves a CR on the marker, so the exact match misses and the published example includes the checker-only prelude that the marker is meant to hide.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: line splitting retains carriage returns
- confidence: sure

## A failed panel import silently leaves the debug panel unavailable
- where: site/src/components/DebugPanel.astro:32 (panel startup)
- scenario: Open a documentation page with `?panel` and a stale or unavailable panel chunk. The opt-in gets stored, but the import rejects without a handler and the page shows no debug panel or failure status.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: startup promise has no rejection handler
- confidence: sure

## Files read

site/src/components/CopyCode.astro
site/src/components/DebugPanel.astro
site/src/components/Listing.astro
site/src/components/Live.tsx
site/src/components/Pager.astro
site/src/components/Source.astro

<!-- done: 11 findings, files read: 6 -->
