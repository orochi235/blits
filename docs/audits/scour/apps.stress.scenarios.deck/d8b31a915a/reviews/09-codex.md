## A failed first press still schedules a purported mid-build press
- where: apps/stress/src/scenarios/deck/script.ts:97 (act)
- scenario: The seeded double-NEXT branch calls seek and it throws, as exercised by the seek failure injection in deck-detail.test.ts. The presenter still schedules another NEXT 3–14 frames later and increments mids when it fires, even though the first press never started an entrance. Only a successful first press should schedule the mid-build follow-up.
- evidence: read
- severity: low
- fix: apps/stress/src/scenarios/deck/script.ts
- size: function
- cause: press success is discarded
- confidence: sure

## Card layout pushes completed cards out of a narrow browser canvas
- where: apps/stress/src/scenarios/deck/view.ts:23 (draw)
- scenario: The browser passes the real stage width from main.ts. At a 180 px stage width, a build ending at x = 200 draws its card starting about 15 px left of the canvas, clipping the label as well as the card. The calculation reverses horizontal travel below 220 px, and the fixed 180 px card leaves no room for margins or travel. The card and its available travel should fit the canvas width.
- evidence: read
- severity: low
- fix: apps/stress/src/scenarios/deck/view.ts
- size: function
- cause: fixed card width and negative travel range
- confidence: sure

## An early completion can escape the done watcher when the build ends on the next frame
- where: apps/stress/src/scenarios/deck/done.ts:34 (hook)
- scenario: In the headless runner, a regressed build resolves its promise one frame early, while its handle still reports active during scan. The promise callback runs in that frame's await null and records the resolution without checking the scanned state. The next scan sees done with an already resolved promise and accepts it. The watcher should flag a completion observed while the voice is still playing.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/deck/done.ts
- size: function
- cause: completion callbacks ignore the scanned lifecycle state
- confidence: sure

## A fresh replay exception suppresses nonfinite pose findings at the same checkpoint
- where: apps/stress/src/scenarios/deck/scenario.ts:116 (check)
- scenario: With the replay failure exercised in deck-oracle.test.ts, a checkpoint can also have an Infinity in its captured live pose or successful replay. The early continue reports only the failed replay and skips checking the available values. Each available pose can be checked for finiteness independently of whether both replay cadences succeed.
- evidence: read
- severity: low
- fix: apps/stress/src/scenarios/deck/scenario.ts
- size: function
- cause: independent validity checks are gated on completion of both replays
- confidence: sure

## Deck checks never compare the opening build before the first press
- where: apps/stress/src/scenarios/deck/scenario.ts:61 (record)
- scenario: The live browser and headless runner play the opening build from frame zero. A short headless run of 19 frames exercises most or all of that entrance, depending on seed, but records no checkpoints because the first press occurs at frame 20 or later. Even in a full run, an incorrect pose confined to the initial uninterrupted entrance escapes the replay oracle. The opening build should be eligible for frame sampling from startup.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/deck/script.ts
- size: function
- cause: frame sampling requires a successful presenter press
- confidence: sure

## Files read

apps/stress/src/scenarios/deck/build.ts
apps/stress/src/scenarios/deck/done.ts
apps/stress/src/scenarios/deck/scenario.ts
apps/stress/src/scenarios/deck/script.ts
apps/stress/src/scenarios/deck/view.ts

<!-- done: 5 findings, files read: 5 -->
