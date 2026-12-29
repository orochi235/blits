## Releasing one frame subscription silently releases another
- where: site/src/explainers/kit/frameStore.ts:27 (createFrameStore)
- scenario: Two consumers subscribe the same shared repaint callback and keep their own cleanup functions. When one unmounts, its cleanup deletes the callback from the Set, so the surviving consumer stops receiving new frames. Each subscription should stay active until its own cleanup runs.
- evidence: read
- severity: low
- size: line
- cause: subscription identity is the callback itself
- confidence: sure

## A queued storage event can undo a newer in-memory preference
- where: site/src/explainers/kit/prefs.ts:19 (listenForStorage)
- scenario: One tab saves the tracks preference as open. Before the other tab handles that queued storage event, its viewer closes the tracks and the longer localStorage write fails because the origin is at quota. The write updates the page's in-memory choice to closed, then the older event invalidates it and the tracks reopen from the persisted value. The fallback choice should survive an older notification.
- evidence: read
- severity: low
- size: function
- cause: failed writes and evictable storage reads share one cache
- confidence: sure

## The focus fade runs on a separate transport from the explainer it controls
- where: site/src/explainers/kit/settle.ts:25 (Settle constructor)
- scenario: Blur a playing explainer while viewing its mixes in the debug panel. The settle mix progresses on its own animation-frame loop and applies its sampled value to the held explainer frame. Seeking or pausing the explainer transport in the panel leaves the fade on its separate clock. CLAUDE.md requires mixes in one explainer to share a transport and identifies the mix gain as the focus-settle control.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/player.ts
- size: design
- cause: the focus fade owns an independent mix clock
- confidence: sure

## Files read
site/src/explainers/kit/Ledger.tsx
site/src/explainers/kit/draw.ts
site/src/explainers/kit/frameStore.ts
site/src/explainers/kit/ink.ts
site/src/explainers/kit/ledger-rows.ts
site/src/explainers/kit/prefs.ts
site/src/explainers/kit/scene.ts
site/src/explainers/kit/settle-ms.ts
site/src/explainers/kit/settle.ts
site/src/explainers/kit/space.ts

<!-- done: 3 findings, files read: 10 -->
