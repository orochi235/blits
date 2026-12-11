## Unhighlighted code blocks never get a Copy button
- where: site/src/components/CopyCode.astro:49 (code-block initialization)
- scenario: Open a concept page with an API member signature rendered by `ApiEntry.astro` as `<pre class="api-sig"><code>…</code></pre>`, or an API doc with a fenced block rendered by `Doc.astro`. The initializer skips these blocks because neither pre has the `astro-code` class, so readers cannot use the promised code-block copy control there.
- evidence: read
- severity: low
- size: line
- cause: selector requires syntax highlighting
- confidence: sure

## Enabling reduced motion erases a visible startup error
- where: site/src/components/Live.tsx:111 (Live)
- scenario: Open Threshold wipe with autoplay enabled on a browser that cannot supply its canvas context. The demo shows the failure and Run again. Enable reduced motion while the stage is still in view, as the Live failure test does. The change to `allowed` runs `stop()` and removes the error notice, then the effect returns without starting anything. The retry button stays because `failedFile` is still set, leaving a blank stage with no explanation. The error should remain visible until the reader retries or changes the demo.
- evidence: read
- severity: medium
- size: function
- cause: startup error UI shares the playback teardown
- confidence: sure

## A failed keyboard Play drops focus instead of leaving it on a recovery control
- where: site/src/components/Live.tsx:138 (Live)
- scenario: With reduced motion enabled, Tab to Play in Threshold wipe and activate it in a browser that refuses the requested canvas context. When startup records the failure, React removes the focused Play button and separately inserts Run again. The reader loses focus on the demo controls and must navigate to the retry button again. The failure transition should retain focus on the control or transfer it to Run again.
- evidence: read
- severity: low
- size: function
- cause: failure replaces the focused control without managing focus
- confidence: sure

## Files read

site/src/components/CopyCode.astro
site/src/components/DebugPanel.astro
site/src/components/Listing.astro
site/src/components/Live.tsx
site/src/components/Pager.astro
site/src/components/Source.astro
site/src/components/sourceFiles.ts

<!-- done: 3 findings, files read: 7 -->
