## The sweep trace stops short of the frame that ends a held sweep
- where: site/src/explainers/kit/draw.ts:232 (trace)
- scenario: Play the default Hide the tab example without rebase. The sweep is held from 2000 ms until frames resume at 4500 ms. The one-pass sweep has ended by the first frame back, so Time.tsx filters out that sample. The trace stops at the last hidden sample instead of connecting the held value to the first frame back, where the sweep actually disappears.
- evidence: read
- severity: low
- fix: site/src/explainers/Time.tsx
- size: function
- cause: unread continuation requires a pair of finite samples
- confidence: sure

## Releasing one frame subscription can remove another subscription
- where: site/src/explainers/kit/frameStore.ts:27 (createFrameStore)
- scenario: Register the same redraw callback twice and release the first registration, then publish a new frame. The remaining registration receives no notification because both registrations share one Set entry. Each call to subscribe should keep its own lifetime, as onPrefs does for the same pattern.
- evidence: read
- severity: low
- fix:
- size: function
- cause: callback identity doubles as registration identity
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
<!-- done: 2 findings, files read: 10 -->
