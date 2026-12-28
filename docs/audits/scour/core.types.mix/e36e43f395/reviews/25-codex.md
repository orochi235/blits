## A gridless paused mix returns an immediate deadline
- where: src/types/mix.ts:420 (Mix.next)
- scenario: Sync a mix with no grid, set its rate to 0, and ask `next` for the current host timestamp. The contract promises Infinity even without a grid when the clock is stopped. `nextStepAt` in src/engine/time/grid-set.ts returns the supplied timestamp on its gridless path before checking whether the clock can move. A frame loop that uses the documented deadline keeps requesting frames while paused.
- evidence: read
- severity: medium
- fix: src/engine/time/grid-set.ts
- size: function
- cause: gridless early return bypasses the stopped clock
- confidence: sure

## Reversing an arc can leave its earlier part missing
- where: src/types/arc.ts:58 (ArcSpec.rate)
- scenario: On a default mix without history, cue a 100 ms enter and a 500 ms active part. Sync through 300 ms, turn the arc handle's rate to -1, and sync another 250 ms. The arc's clock is back inside the enter, but `settleArcs` in src/engine/marks/arcs.ts retired those voices at the first forward handoff. The active part now has zero share, so the enter is missing. The instruction to reverse through the handle omits the history needed to show a part that already left.
- evidence: read
- severity: medium
- fix: src/types/mix.ts, src/engine/marks/arcs.ts
- size: design
- cause: earlier parts are retired while the arc can still run backward
- confidence: sure

## Arc blend docs promise a held pose while a shortened part keeps animating
- where: src/types/mix.ts:335 (Mix.arc)
- scenario: Give an enter a 300 ms patch, a 100 ms part duration, and an active part with a 40 ms blend. The docs say the enter holds its last frame through the outgoing blend. Instead the enter can still reach an inner mark at 115 ms and sample its patch there, past the stated part duration. test/engine/marks/arc-leaving.test.ts already asserts that the 115 ms mark is reached and the enter ends at 120 ms. Document this continuing playback for parts whose patch outlasts the handoff.
- evidence: read
- severity: low
- fix:
- size: line
- cause: blend docs conflate the patch's edge with the part boundary
- confidence: sure

## Patch callbacks can consume the driver's queued events
- where: src/types/mix.ts:695 (Mix.call)
- scenario: Probe a subject whose patch sends an event. Then probe another subject whose patch callback calls `m.drain()` to inspect queued events. The callback returns normally and the driver's next drain is empty. The documented callback rule allows only read operations inside the patch and promises a throw for changes. `Mixer.drain` clears the live queue or removes the tagged subset without checking for an active read.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: line
- cause: event consumption bypasses the read guard
- confidence: sure

## A mix created during replay is credited with time before it existed
- where: src/types/mix.ts:590 (Mix.played)
- scenario: On a taped transport, use `Mix.call` at mix time 200 to create a second mix. Seek to 100 and sync through 300 so the callback creates a fresh mix at 200. The new mix starts with `played = 0`, then the sync credits it 200 ms because `Transport.played` uses the sync's starting time for every member still attached at the end. It should credit the 100 ms that elapsed after the new mix joined.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: elapsed playback is measured from the sync start for newly joined members
- confidence: sure

## Files read

src/types/arc.ts
src/types/mix.ts

<!-- done: 5 findings, files read: 2 -->
