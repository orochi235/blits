## Explainer preferences can stay stale after returning to a page
- where: site/src/explainers/kit/prefs.ts:10 (readPref)
- scenario: Open an explainer in two tabs. In tab A, leave the explainer by client-side navigation so its preference subscriptions unmount. In tab B, hide the tracks. Return to the explainer in tab A. Its module cache still holds the old tracks setting because tab A had no storage listener when the change arrived. Remounting reads the cached value and keeps the tracks open even though local storage says to hide them.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cache outlives storage subscriptions
- confidence: sure

## The terminal timeline point can show a frame that End never reaches
- where: site/src/explainers/kit/courses.ts:45 (coursesOver)
- scenario: Use the 1005 ms scene from the terminal-course test in player.test.ts, with the voice's weight set to 0.25 by an event at 1002 ms. The preview accepts the event on the 1016.67 ms sample and labels that weight as 1005 ms. Pressing End uses Player.seek(1005), which steps only through the 1000 ms grid frame and then seeks within it. The scene event is still pending, so the timeline's final weight disagrees with the mix at the selected endpoint.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: fractional endpoint sampled from the next grid frame
- confidence: sure

## The timeline preview cannot follow the same seek path as the displayed mix
- where: site/src/explainers/kit/courses.ts:34 (coursesOver)
- scenario: Sample the rate-zero scene from the paused-course test in player.test.ts. The after-sync event pauses the mix at 100 ms, and the timeline preview stops adding samples there. The listed player can still scrub ahead because Player.advance seeks to the requested sample time when sync cannot get there. The preview deliberately constructs a player whose unlisted mode disables history and skips that seek path, leaving most of the scrub range without weight data. CLAUDE.md requires explainer mixes to have history.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: design
- cause: unlisted previews disable history and seek fallback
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
<!-- done: 3 findings, files read: 8 -->
