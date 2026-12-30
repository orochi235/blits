## A coarse sync can skip a live voice's scheduled next fade
- where: src/engine/time/resolve.ts:259 (pickMark)
- scenario: At time 0 announce two marks with the same name at 100 and 200, then cue a long-running voice with its out anchored to that name using resolver next. Once the voice is live its out is scheduled at 100. A sync straight to 150 resolves the anchor before visiting the due fade, excludes 100 with the current-frame cutoff, and replaces the fade with 200. A sync at 100 begins the fade as scheduled.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: end queries advance their cutoff before visiting the edge already scheduled
- confidence: sure

## Retiring a selected next target lets a later voice displace its offset start
- where: src/engine/time/resolve.ts:297 (pickMark)
- scenario: Without history, cue a short voice named beat to start at 100. Cue a follower with a next query for beat's start and an offset of 500, and let it resolve to 600. After beat retires and the departure cutoff passes 100, cue another beat at 400. The original mark can no longer compete, so the follower moves to 900 even though its selected mark still supplies its pending next cutoff and should remain the earliest choice.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: departure cutoff overrides a pending next query's retained selection
- confidence: sure

## A child can fade out early when its owner is ramping to a stop
- where: src/engine/time/resolve.ts:149 (resolve)
- scenario: A running owner ramps from rate 1 at mix time 0 to rate 0 at 100. Its playing child has a 50 ms fade out and an end anchor to a named-score announcement at 200 with no offset. At mix time 50 the owner's future reading at 200 is the stopped reading it first reaches at 100. The resolver omits the floor because the owner is still moving at 50. The end maps back to 100, and the fade begins at 50 and ends at 100. It should begin at 150 and end at the announced time, 200.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts
- size: function
- cause: checks for a stopped clock at the sample instead of at the selected mark
- confidence: sure

## Resuming a paused owner redates a child's anchored start
- where: src/engine/time/place.ts:34 (startOf)
- scenario: Pause an owner at mix time 100, use a named-score announcement at 200 to start a child while the owner's clock is held, then resume at 300 with the child still live. The child retains startFloor 200 and the same local start reading. After resuming, the current inverse of that reading is 300, so startOf takes max(200, 300) and reports the child's start at 300 to a mark query. The child started at 200.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: current clock inversion overrides the recorded occurrence on a held clock
- confidence: sure

## Adding an anchor drops a class-based voice spec's prototype fields
- where: src/engine/time/anchor.ts:143 (readSpec)
- scenario: Pass a class instance implementing VoiceSpec with a side-effect-free patch getter returning a stored patch, and an own anchor field such as { start: 100 }. checkCue can read the patch getter initially, but readSpec spreads the instance to attach normalized anchors. The returned spec has no patch and checkPatch fails on it. The same getter is available on the unanchored path, which returns the original spec.
- evidence: read
- severity: low
- fix:
- size: function
- cause: object spread drops the prototype when normalizing the spec
- confidence: sure

## Joins reverse earliest and latest under a backward-running owner
- where: src/engine/time/resolve.ts:89 (resolve)
- scenario: Keep a child playing under an owner whose clock reads 350 at mix time 350, then turn the owner to rate -1. Anchor the child's out to an any join of two named-score announcements at 400 and 450. Their owner-clock readings are 300 and 250, so any takes 250 and fades at 450. The earliest announcement is at 400. With all, the same comparison takes 300 and fades at 400 before the second announcement.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: compares converted local readings as though they increase with mix time
- confidence: sure

## Files read

src/engine/time/anchor.ts
src/engine/time/cue-layer.ts
src/engine/time/place.ts
src/engine/time/resolve.ts
src/engine/time/sample-clock.ts
<!-- done: 6 findings, files read: 5 -->
