## API code blocks have no Copy button
- where: site/src/components/CopyCode.astro:49 (code block setup)
- scenario: Open the API reference and expand an entry with a code example. Doc.astro emits a plain pre and ApiEntry.astro emits pre.api-sig for signatures. Neither matches pre.astro-code, so these blocks have no Copy action even though the component promises one on every code block.
- evidence: read
- severity: low
- fix: site/src/components/Doc.astro, site/src/components/ApiEntry.astro
- size: line
- cause: selector only matches Shiki output
- confidence: sure

## Copy can display the previous success while a new clipboard request is pending
- where: site/src/components/CopyCode.astro:16 (copyOnClick)
- scenario: Copy a code block successfully, copy it again while Copied is visible, and leave the browser's second clipboard permission request pending. The button still reports Copied for the new attempt until the old timer expires or the new attempt settles. Feedback for an earlier click should clear when the next attempt starts.
- evidence: read
- severity: low
- fix:
- size: line
- cause: feedback resets only after the clipboard promise settles
- confidence: sure

## A failed demo import leaves an unusable playback button
- where: site/src/components/Live.tsx:138 (Live)
- scenario: Open the examples page and let the request for the Reveal demo's lazy chunk fail. The stage announces that it could not load, while the control continues to read Pause by default or Play under reduced motion. The control receives focus but does nothing, and the Run again action is unavailable. An import failure should have its own control state instead of leaving playback controls for a demo that did not load.
- evidence: read
- severity: low
- fix:
- size: function
- cause: playback controls only check execution failures
- confidence: sure

## Enabling reduced motion erases an existing startup error
- where: site/src/components/Live.tsx:98 (Live)
- scenario: Open the three.js guide with WebGL unavailable and reduced motion initially off. After the status explains that the demo could not start, enable reduced motion. Because allowed becomes false, the effect cleans up and removes the only visible error, but failedFile still makes Run again the sole control over a blank stage. The error should stay visible until the reader retries.
- evidence: read
- severity: low
- fix:
- size: function
- cause: failure message is owned by the run cleanup
- confidence: sure

## An automatically recovered GPU demo stays marked as failed
- where: site/src/components/Live.tsx:94 (Live)
- scenario: A Threshold wipe startup gets a WebGPU device but canvas initialization throws. gpuDemo still has a device-loss listener. If the device is then lost and the replacement starts successfully, the old scope clears data-failed, but Live ignores the removal. The recovered demo animates with no Pause button or space-bar handler until the reader manually restarts it.
- evidence: read
- severity: low
- fix:
- size: line
- cause: failure observer updates state on addition only
- confidence: likely

## The debug panel installs history after the logo mix is created
- where: site/src/components/DebugPanel.astro:32 (panel startup)
- scenario: Load a regular site page directly with ?panel and inspect the logo mix. Rail.astro starts the marquee synchronously with no history option, while DebugPanel waits for a dynamic import before mount sets watched history. On the initial load the panel lists the logo but cannot seek back through it, contrary to the site's requirement that demos can be scrubbed in the panel.
- evidence: read
- severity: medium
- fix: site/src/live/logo.ts, site/vendor/bree/marquee.ts
- size: function
- cause: history defaults are installed after mix construction
- confidence: sure

## Files read

site/src/components/CopyCode.astro
site/src/components/DebugPanel.astro
site/src/components/Listing.astro
site/src/components/Live.tsx
site/src/components/Pager.astro
site/src/components/Source.astro
site/src/components/sourceFiles.ts

<!-- done: 6 findings, files read: 7 -->
