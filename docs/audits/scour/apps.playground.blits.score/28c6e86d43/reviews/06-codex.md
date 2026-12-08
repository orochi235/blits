## Fitting a voice inside a span erases its initial seek from the score
- where: apps/playground/src/blits/score.ts:81 (clipsOf)
- scenario: Put a 1,000 ms keys voice with seek 500 and a hit at 750 in a span with room for it. The fitter retains the initial elapsed time, so the remaining pass lasts 500 ms and the hit is 250 ms from the cue. The score models a fresh pass, then cuts its end to the placed end, leaving the pass phase wrong and dropping the hit.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unconditional seek removal for fitted children
- confidence: sure

## A reverse owner's staggered child can be drawn in a gap where no subject plays
- where: apps/playground/src/blits/clip.ts:195 (entryOf)
- scenario: Start a reverse group at local time 600 and put a forward 100 ms child at local 200 with a stagger of 0 ms for one subject and 300 ms for another. Their active intervals on the group clock are 200–300 and 500–600. The clip uses the envelope of both as one 400 ms pass extent, and its loop stops count the silent 200 ms between them as played passes.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/score.ts
- size: design
- cause: subject interval envelope used as a pass count
- confidence: sure

## A reverse owner's staggered child loses its partial pass at the owner's entry
- where: apps/playground/src/blits/clip.ts:261 (placeFrom)
- scenario: A forward child with a 100 ms pass and positive 50 ms stagger on all subjects is played by a reverse owner. When the owner first reaches the delayed end, the child's raw clock reads 150 ms and each subject is already at its pass end. entryOf clamps that raw clock to 100 before computing phase. With an owner entry 25 ms later the raw clock still clamps to 100, so the score shows a fresh backwards pass instead of the pass already 25 ms underway.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pass phase ignores subject delay
- confidence: sure

## A nested group's bar starts at its exit when its parent runs backward
- where: apps/playground/src/blits/scoreHeaders.ts:25 (headerOf)
- scenario: Start an outer owner at score 0 with seek 1,000 and rate −1. Put an inner owner at local 500 with a child that is playing as the outer clock descends from 900 to 600. The inner owner is active over that playback, but its header uses the crossing of local 500 at score 500 as its bar start. Its computed entry is never used to draw the bar, so the header misses the visible child playback.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx
- size: function
- cause: cue crossing used as visible start on a reverse owner clock
- confidence: sure

## A stationary child under a reverse owner starts on the score when it should leave
- where: apps/playground/src/blits/clip.ts:188 (entryOf)
- scenario: A reverse owner starts at local 1,000 and holds a keys child cued at local 500, with rate 0 and a seek halfway into its pass. The child can display that pose from the owner's entry until the owner crosses local 500. The zero-clock return leaves an open clip starting at score 500, so none of the actual pre-crossing hold is shown.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: stationary children bypass reverse-owner placement
- confidence: sure

## A forward owner's seek can make the score show its child before the owner begins
- where: apps/playground/src/blits/clip.ts:253 (placeFrom)
- scenario: Start an owner at score 1,000 with seek 500, and put a forward 1,000 ms child with no freeze at owner-local 100. The projected cue mark is score 600, but the owner cannot run the child until score 1,000, where the child is already 400 ms into its pass. The score starts a fresh pass at 600 because the forward placement ignores the owner entry.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: projected cue treated as actual entry
- confidence: sure

## Stationary cues omit hits that the booker takes at the cue
- where: apps/playground/src/blits/clip.ts:168 (clipOf)
- scenario: Cue a 1,000 ms keys voice at score 500 with rate 0, seek 400, and a hit at local 200. The booker initially scans through 400 and the stationary clock maps the hit to the cue at 500. The clip omits all ticks. A group with the same controls and a child that keeps it live exhibits the same omission in headerOf.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/scoreHeaders.ts
- size: function
- cause: stationary hit projection treated as reverse playback
- confidence: sure

## One shed child can make the score label a different child as skipped
- where: apps/playground/src/blits/score.ts:93 (clipsOf)
- scenario: Give a 500 ms span a regular 500 ms child, a 100 ms child already sought to its end with no fade, and a 1,000 ms ballast child. Use the shed fit so only the ballast is skipped. The already-finished child also has coincident start and end marks, so the span-wide skipped count makes placeFrom label it skipped and draw a nominal pass for it.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/clip.ts
- size: design
- cause: aggregate skip count used as per-child status
- confidence: sure

## The clip menu saves hatches that motion voices ignore
- where: apps/playground/src/blits/score.ts:167 (edited)
- scenario: Select Hatch after on a motion voice's score lane. The edit saves freeze and changes the composition, but both the engine and heldIn ignore that field for motion patches. The menu continues to show no hatch and the saved change has no playback effect.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/clip.ts, apps/playground/src/widgets/ScoreLanes/ClipLane.tsx
- size: function
- cause: hatch editor accepts an unsupported patch kind
- confidence: sure

## Files read

apps/playground/src/blits/clip.ts
apps/playground/src/blits/keyed.ts
apps/playground/src/blits/placed.ts
apps/playground/src/blits/score.ts
apps/playground/src/blits/scoreHeaders.ts

<!-- done: 9 findings, files read: 5 -->
