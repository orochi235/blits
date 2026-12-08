## A throwing patch leaves a partial fill marked current

- where: src/engine/lanes/keys/fill.ts:61 (fillAll)
- scenario: With a busy lane and two already-probed subjects, a function patch throws once during a fill. The caller catches the exception and retries a probe at the same mix time without changing the mix. The fill has already stamped its time and version and cleared the channel values, but did not complete folding. If the other invalidation stamps are unchanged, the retry accepts the partial values instead of retrying the fill.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fill validity published before callbacks complete
- confidence: sure

## An unfinished fade can be mistaken for a completed fade on every subject

- where: src/engine/lanes/keys/fill.ts:249 (reset)
- scenario: Give a busy multi-subject voice a staggered fade-in with `ease: { linear: [0, [1, 0.25], [0.5, 0.5], 1] }`. At a time when the latest starter is one-quarter through and an older starter is halfway through, their envelope weights should be 1 and 0.5. The latest starter's output of 1 makes the lane use 1 for both.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: an easing output of 1 is treated as proof that the fade reached its time endpoint
- confidence: sure

## Crowd rows reuse custom easing results across later fills at the same phase

- where: src/engine/lanes/keys/keyrows.ts:139 (KeyRows.fold)
- scenario: A single-subject keys voice with a numeric track uses an easing function that returns `u ** exponent` and is paused at phase 0.5 in a busy crowd. Change the captured exponent from 1 to 2 and sync the mix to a new time. The crowd still folds the old eased fraction of 0.5 while a fresh general-path read folds 0.25. Sharing a timing entry also lets another row skip that callback.
- evidence: read
- severity: low
- fix:
- size: function
- cause: search cache treats user easing functions as time-independent
- confidence: sure

## A muted keys lane still runs its easing callback

- where: src/engine/lanes/keys/keyfill.ts:63 (runKeys)
- scenario: Probe both subjects of a shared numeric keys voice so it stays on a busy lane, then set the handle's weight to 0 and synchronize to an interior phase. A custom easing callback still runs and can throw or perform work while the voice is muted. The same voice off lanes skips evaluating its keys at weight 0.
- evidence: read
- severity: low
- fix: src/engine/lanes/keys/fill.ts
- size: function
- cause: key evaluation precedes the zero-weight guard
- confidence: sure

## Files read

src/engine/lanes/keys/fill.ts
src/engine/lanes/keys/keyfill.ts
src/engine/lanes/keys/keyrows.ts
src/engine/lanes/keys/moved.ts

<!-- done: 4 findings, files read: 4 -->
