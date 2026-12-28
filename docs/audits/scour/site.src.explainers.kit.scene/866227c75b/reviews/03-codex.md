## Timeline preferences can go stale across tabs while no explainer is mounted
- where: site/src/explainers/kit/prefs.ts:29 (onPrefs)
- scenario: Read Hide tracks on an explainer, then leave its document inactive in the browser's back-forward cache. Change the shared preference in another tab while it is inactive, then return. The cached value can survive while the document misses storage events. The same stale read occurs if the last explainer unsubscribes before the other tab writes and an explainer then mounts again in the same document. The next explainer should use the stored choice.
- evidence: read
- severity: low
- size: function
- cause: persistent cache relies on mounted subscribers for invalidation
- confidence: likely

## The number line clips the start of row labels on narrow canvases
- where: site/src/explainers/kit/draw.ts:112 (numberLine)
- scenario: View the State explainer at a zoom or viewport width that leaves its canvas about 160 CSS px wide. The right-aligned Unprobed label ends at x=45.6 and is wider than that in the configured 13 px font, so its leading letters are painted outside the canvas. The complete label should identify the row at that width.
- evidence: read
- severity: low
- size: line
- cause: label has no width constraint inside its shrinking gutter
- confidence: likely

## Files read

site/src/explainers/kit/Ledger.tsx
site/src/explainers/kit/Timeline.tsx
site/src/explainers/kit/courses.ts
site/src/explainers/kit/draw.ts
site/src/explainers/kit/ink.ts
site/src/explainers/kit/ledger-rows.ts
site/src/explainers/kit/prefs.ts
site/src/explainers/kit/scene.ts

<!-- done: 2 findings, files read: 8 -->
