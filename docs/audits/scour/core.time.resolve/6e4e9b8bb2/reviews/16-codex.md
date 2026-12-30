## Adding an anchor to a class-based voice spec can drop its patch and options
- where: src/engine/time/anchor.ts:143 (readSpec)
- scenario: Cue an instance with a stable prototype getter for its patch and an own `anchor = { start: 100 }`. The initial engine check can read the patch, but copying the spec with object spread drops the prototype getter and the next patch check receives undefined. The same instance with the anchor omitted takes the early return and retains its patch. A placement should preserve the voice's declared patch and other options.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: object spread drops inherited spec fields
- confidence: sure

## A reverse-running top-level mix can settle an any anchor before the earlier member is known
- where: src/engine/time/resolve.ts:138 (resolve)
- scenario: Keep an announcement at mix time 400 in history, then turn the top-level mix backward at 500. Cue a voice whose start is the earlier of the retained announcement and a mark yet to be announced. The unknown branch supplies a lower bound of about 500, so the voice takes 400 and becomes eligible to start already. The missing announcement can land at mix time 350 as the clock runs backward, so the earliest member was still undecided. The lower bound already accounts for reverse-owned clocks but assumes top-level clocks run forward.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: forward-only lower bound for the mix clock
- confidence: sure

## An owned join picks the wrong edge when its owner runs backward
- where: src/engine/time/resolve.ts:86 (resolve)
- scenario: At mix time 200, turn an owner that has been running at rate 1 to rate -1. Give a long-running child an anchored `out` of `{ all: [...] }` joining two score announcements at mix times 210 and 220. The owner reads 190 and 180 at those announcements, so `all` picks 190 and sends the child out at 210. It should wait for both announcements and go out at 220. The same comparison makes `any` pick 220 instead of 210.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts
- size: design
- cause: join compares owner clock readings as chronological times
- confidence: sure

## An end anchored inside a future owner plateau can start its fade too early
- where: src/engine/time/resolve.ts:150 (resolve)
- scenario: Use the owner remap from `test/engine/time/origin-floor.test.ts`, which runs normally until mix time 100 and holds its child clock at 100 until 900. At mix time 50, give an already playing child an 80 ms fade out and anchor its end to a score announcement at 300. Resolving the announcement reads the owner's local time 100, but keeps no absolute time because the owner is still moving at 50. `outNext` maps 100 to the start of the plateau and schedules the fade for 20, so the next sync can begin it before the owner even reaches the plateau. The fade should begin at 220 and end at the announced 300.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts
- size: function
- cause: checks for a stationary clock at sampling time instead of the anchored crossing
- confidence: sure

## An anchored end can retire a child whose finite local start is out of reach while its owner is paused
- where: src/engine/time/place.ts:222 (outNext)
- scenario: Pause an owner at local time 100 and cue a child with `anchor: { start: 200, end: { with: { name: 'bell', score: 's' } } }`. A bell at mix time 300 resolves to local 100 with an absolute floor of 300. The child has a finite local start, but `startOf` is Infinity while the owner stays paused. The end is still scheduled at 300 with a zero fade, and the pending child can be retired there. If the owner resumes at 350, the placement contract calls for an instant at the child's eventual start, since the end precedes it.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: tests the local start sentinel instead of reachability on the mix clock
- confidence: sure

## Paging can discard the next fade-out mark of a voice that is already playing
- where: src/engine/time/resolve.ts:392 (nextPicks)
- scenario: Adapt the 200 ms grid and 20 ms paged-history setup in `test/engine/history/paging.test.ts`. Start a long looping voice at 0 and give it `anchor.out` with a score query using `resolver: 'next'`. Announce matching beats at 190, 250 and 350, then sync at 220, 380 and 390. The voice can still pick 250 while its mix samples at 200. Its old birth frame causes `nextPicks` to skip it, so paging can remove the middle announcement at 250 while retaining the endpoints. The next placement still sampling 200 then picks 350 and moves the fade. The fade should stay at 250, as it does with the same clock and announcements in a longer in-memory window.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: birth-frame filter excludes live voices with unresolved fade edges
- confidence: likely

## Files read

src/engine/time/anchor.ts
src/engine/time/cue-layer.ts
src/engine/time/place.ts
src/engine/time/resolve.ts
src/engine/time/sample-clock.ts

<!-- done: 6 findings, files read: 5 -->
