## Remounting the explainer can restore a stale preference after another tab changes it
- where: site/src/explainers/kit/prefs.ts:9 (readPref)
- scenario: Mount an explainer in tab A and unmount it while keeping the document open, as the preference test does with its React root. Change the tracks preference in tab B, then remount in A. The last unsubscribe removed A's storage listeners but left its cached value, so the remount shows the old setting instead of the current one in localStorage.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/prefs.ts
- size: function
- cause: preference cache outlives storage subscriptions
- confidence: sure

## Grouped tracks combine weights from different times when their courses have different sample grids
- where: site/src/explainers/kit/courses.ts:131 (tracksOf)
- scenario: Pass two courses for the same named track. The first has times [0, 500, 1000] and weights [0, 0, 0]. The second has times [0, 250, 500, 750, 1000] and weights [0, 0, 0, 1, 0]. The resulting track is flat because the merge only visits the first three indexes of the second course. The weight of 1 should show at 750 ms. The normal coursesOver call shares an array of times across voices, but tracksOf accepts individually sampled courses and promises to combine them by time.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/courses.ts
- size: function
- cause: merging by array index on the first course's grid
- confidence: sure

## The color preview can choose a constant channel over one that turns on and off
- where: site/src/explainers/kit/courses.ts:87 (coursesOver)
- scenario: A color-only patch writes a constant blue base and includes a red highlight only for part of its loop. With two color(last()) ledger channels ordered base then highlight, the highlight has red samples and missing samples. The timeline would draw the missing samples transparent, but channel selection ignores them and chooses the constant blue base. The highlight is the channel whose displayed color changes.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/courses.ts
- size: line
- cause: missing colors are filtered for selection and rendered as transparent
- confidence: sure

## A color band continues past the last sample when the scene stops early
- where: site/src/explainers/kit/Timeline.tsx:150 (Timeline)
- scenario: A color scene uses the after-sync rate-zero event from the paused-course test to stop at 100 ms of a 1 s run. The course ends at 100 ms and its weight area ends there. The color gradient fills the full track rectangle, and SVG extends the last stop's color through the remaining 900 ms. That draws a color for times the run never reached.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/Timeline.tsx
- size: function
- cause: gradient rectangle spans the run instead of the color samples
- confidence: sure

## Files read

site/src/explainers/kit/Ledger.tsx
site/src/explainers/kit/Timeline.tsx
site/src/explainers/kit/courses.ts
site/src/explainers/kit/draw.ts
site/src/explainers/kit/ink.ts
site/src/explainers/kit/ledger-rows.ts
site/src/explainers/kit/prefs.ts
site/src/explainers/kit/scene.ts

<!-- done: 4 findings, files read: 8 -->
