## Retiring laned voices retain their weight balls indefinitely
- where: src/engine/lanes/qualify.ts:343 (retouch), src/engine/lanes/qualify.ts:496 (relane)
- scenario: Keep one numeric voice running, then repeatedly cue a short-lived voice weighted by `mix.around` with a fresh ball on its already-laned channel. Each admission calls `holdBall`, but retiring the voice through either fast path leaves its ball in `lanes.balls`. The mix retains all the retired balls and checks them on subsequent probes until a full requalification.
- evidence: read
- severity: medium
- size: function
- cause: incremental retirement only updates lane and crowd membership
- confidence: sure

## Off-lane read tracking stops reclaiming dropped subjects when a wide voice is present
- where: src/engine/lanes/off.ts:63 (markBounds)
- scenario: Keep an unnamed bounded voice off lanes alongside an unnamed unbounded off-lane voice and a laned voice on a separate channel. Repeatedly probe fresh subjects inside the bound and drop them. Each nonzero read records the subject record in the bounded voice's map, but the wide voice makes `markBounds` return before pruning dropped records. The map retains them for as long as both voices run.
- evidence: read
- severity: medium
- size: function
- cause: all-subject fallback skips read-map maintenance
- confidence: sure

## A throwing finder leaves a partial reach mask marked current
- where: src/engine/lanes/off.ts:54 (markBounds)
- scenario: Warm up a pull over known subjects while a bounded off-lane voice and a laned voice write separate channels. On the next frame let the bounded voice's finder throw once, then retry the pull in that same frame. The failed mark pass already advanced `boundsAt` and cleared the old marks. The retry can copy lane columns for subjects the finder would include, dropping the off-lane contribution.
- evidence: read
- severity: medium
- size: line
- cause: frame stamp published before the mark pass succeeds
- confidence: sure

## A same-frame position update can hide a newly in-bound voice from pull
- where: src/engine/lanes/off.ts:54 (markBounds)
- scenario: Plot a subject outside a ball and warm up repeated pulls with a busy laned voice and a bounded off-lane voice on separate channels. After a pull has cached the reach mask, call `put` to move the subject to the ball's center and pull the same list again without advancing time. The position update requests a lane refill but the reach mask still matches the frame. The fast pull takes the old outside classification and writes rest for the off-lane channel, whereas a general read uses the updated position and folds the newly nonzero contribution.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts, src/engine/lanes/lanes.ts, src/engine/lanes/pull/columns.ts
- size: function
- cause: reach cache keyed only by frame despite mutable positions
- confidence: sure

## Incremental voice changes can disagree with full qualification about array patch calls
- where: src/engine/lanes/qualify.ts:369 (retouch), src/engine/lanes/qualify.ts:496 (relane)
- scenario: Start with two unnamed stateless function patches writing the same vector channel, then retire one. Both qualify initially, but the surviving patch stays laned through retirement even though fresh qualification would report `calls` for it. If the survivor also retires, the stale channel entry lets a later single-subject function patch join a crowd on that channel, even though fresh qualification would also leave that patch off.
- evidence: read
- severity: low
- size: function
- cause: incremental path assumes call-based eligibility is unchanged when peers come and go
- confidence: sure

## Files read

src/engine/lanes/off.ts
src/engine/lanes/qualify.ts

<!-- done: 5 findings, files read: 2 -->
