## Listings hide declarations and imports their displayed code still needs
- where: site/src/components/Listing.astro:24 (Listing)
- scenario: Copy the app listing in Shipping your own patches and supply the host's lamps, as the prose assumes. The displayed mix still uses the Lamp type, but its import from ./glow is above the separator and gets stripped. The Effects in order and frame-loop listings likewise hide the Pose or Card and CardPose interfaces they pass to the mix and kit. Keep the declarations and imports readers need for the displayed code to typecheck.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/patch-library/app.ts, site/src/snippets/guides/in-order/sequence.ts, site/src/snippets/guides/frame-loop/by-hand.ts
- size: function
- cause: the cutoff groups required source with checker-only scaffolding
- confidence: sure

## A synchronous demo startup error escapes the live example
- where: site/src/components/Live.tsx:75 (Live)
- scenario: A valid live module exports a setup function that throws when a browser API is unavailable. Loading succeeds and Live calls the function from a React effect. The exception reaches React and can remove the island, and there is no registered cleanup to clear any DOM inserted before the throw. The fallback for a failed module import never runs. Keep the stage mounted, clear partial DOM and report startup failure.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: startup runs outside the failure handling path
- confidence: sure

## A live demo that fails to start still claims to be playing
- where: site/src/components/Live.tsx:104 (Live)
- scenario: Open Driving three.js in a browser with WebGL unavailable. The demo wrapper reports the renderer startup error inside the stage and returns a no-op cleanup, but Live treats the module's presence as successful playback and offers Pause. It can also announce that focusing the window will resume the failed run. Keep retry available while showing playback controls that reflect startup failure.
- evidence: read
- severity: low
- fix: site/src/live/demo.ts
- size: design
- cause: setup failure is only communicated through stage DOM
- confidence: sure

## Returning to a paused frame-loop demo drops its opening trip
- where: site/src/components/Live.tsx:69 (Live)
- scenario: Pause the frame-loop demo, scroll it completely out of view, and scroll back. Live discards the old run and starts a new one with data-held still set. The frame-loop setup skips its opening trip in that state, and its resume handler only wakes the ticker. Press Play and the initial trip never runs, although the demo is documented as restarting from the top on return.
- evidence: read
- severity: low
- fix: site/src/live/guides/frame-loop.ts
- size: function
- cause: a fresh run can start held and its first cue exists only on the already-playing path
- confidence: sure

## Source listings omit dependencies reached through dynamic and inline type imports
- where: site/src/components/sourceFiles.ts:10 (dependencies)
- scenario: An explainer uses await import('./chart') to load a renderer on demand or import('./chart').Options in a type annotation. The Source panel never includes chart.ts or any of its dependencies, although it advertises every file reached by relative import. Walk the import expressions and import type nodes as well as static declarations.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: dependency discovery only checks top-level import and export declarations
- confidence: sure

## Source fails to render for a JavaScript-spelled import of a TypeScript file
- where: site/src/components/sourceFiles.ts:28 (resolve)
- scenario: An explainer imports './chart.js' while its implementation is in chart.ts. TypeScript can resolve the emitted JavaScript spelling to that source file, but the Source panel's resolver tries chart.js, chart.js.ts, chart.js.tsx and directory entries. It throws during page rendering. Resolve the corresponding TypeScript file for that spelling.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: the resolver appends extensions without substituting JavaScript extensions
- confidence: sure

## Source rejects directory imports that end in a slash
- where: site/src/components/sourceFiles.ts:24 (resolve)
- scenario: An explainer imports './widgets/' and the directory contains index.tsx. The resolver retains the trailing empty segment and checks widgets//index.tsx, which cannot match the normalized keys in Source's file glob. The page throws even though the same directory import without the trailing slash is supported.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: empty path segments survive normalization
- confidence: sure

## Code-block clipboard feedback can go unannounced
- where: site/src/components/CopyCode.astro:51 (copyOnClick callback for code blocks)
- scenario: Activate a code-block Copy button with a screen reader, with clipboard access denied. The only feedback is a temporary change to the focused button's accessible name, which is not reliably announced as a status update. The reader can miss the instruction to select and copy manually. Use a status region like the one already used for inline copy buttons.
- evidence: read
- severity: low
- fix:
- size: function
- cause: code-block clipboard results have no live status region
- confidence: likely

## Files read

site/src/components/CopyCode.astro
site/src/components/DebugPanel.astro
site/src/components/Listing.astro
site/src/components/Live.tsx
site/src/components/Pager.astro
site/src/components/Source.astro
site/src/components/sourceFiles.ts

<!-- done: 8 findings, files read: 7 -->
