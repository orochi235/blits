## Marks on the return leg of a rate ramp disappear
- where: packages/panel/src/marks.ts:32 (marksOf)
- scenario: At host and mix time 0, ramp from rate 1 to -1 over 1,000 ms and announce a mark at host time 750. Its mix time is 187.5 ms, which the clock also reaches at host time 250. The check uses the first inverse crossing, treats the 500 ms difference as evidence of a stopped clock, and drops the mark even though the clock is moving at host time 750.
- evidence: read
- severity: medium
- size: function
- cause: first inverse crossing used as a test for a stationary clock
- confidence: sure

## A second wire subscriber opens with an empty plot
- where: packages/panel/src/wire.ts:86 (wireSource)
- scenario: Subscribe a panel with a selected subject and retained history, then mount a second panel using the same source while the mix is idle. The first subscriber gets the agent's sample backfill. The second receives the cached pick and hold but no samples, so its plot stays empty until the mix emits again and never gets the existing history from that replay.
- evidence: read
- severity: medium
- size: function
- cause: sample resets and updates excluded from subscriber replay
- confidence: sure

## Reversing the clock hides marks already in the history window
- where: packages/panel/src/marks.ts:17 (marksOf)
- scenario: With retained history, sync from 0 to 1,000 at rate 1 and announce a mark at host time 500. Change the rate to -1. The bare transport's when(0) now returns the next backward crossing at host time 2,000. The panel starts its query at host time 1,000 and loses the historical mark even though its mix time remains inside the plotted window.
- evidence: read
- severity: medium
- size: function
- cause: next backward crossing used as the start of a history query
- confidence: sure

## One archived mark hides the live plan
- where: packages/panel/src/marks.ts:50 (marksOf)
- scenario: Use a history store with a 100 ms memory window. Announce the same beat several times so a middle occurrence is archived, let it age out, then announce an upcoming mark. The panel asks across the archived gap because the watched reach includes stored history. Without a prepared slice, mix.marks throws HistoryMiss and the panel returns no marks, including the upcoming one that a live-range query can still read.
- evidence: read
- severity: medium
- size: function
- cause: whole-range failure discards readable marks
- confidence: sure

## Backfill timestamps disagree with live samples on a grid
- where: packages/panel/src/samples.ts:51 (backfill)
- scenario: Pick a subject at mix time 950 ms in a mix with a 250 ms grid and history starting at zero. Backfill labels its 800 and 900 ms requests with those times even though both read the 750 ms grid frame. The next live sample is stamped 750 ms and Samples.push treats it as a rewind, deleting the later-labeled backfill points during forward playback.
- evidence: read
- severity: medium
- size: function
- cause: historical samples carry requested time while live samples carry sampled time
- confidence: sure

## The legacy seek counter can falsely acknowledge another viewer's seek
- where: packages/panel/src/protocol.ts:82 (HoldInfo.seek)
- scenario: A Source consumer follows the documented seek-counter rule while two viewers share the source. Viewer A has handled sequence 10. Viewer B sends sequence 1 with its own viewer ID. A hold update already in flight with seek 10 looks like B's acknowledgment before B's command runs. The newer seekAck field can identify the viewer, but the public field documentation still tells consumers that the global counter answers their seek.
- evidence: read
- severity: low
- size: line
- cause: legacy global counter documented as a per-viewer acknowledgment
- confidence: sure

## Files read

packages/panel/src/ids.ts
packages/panel/src/index.ts
packages/panel/src/marks.ts
packages/panel/src/mount.tsx
packages/panel/src/pose.ts
packages/panel/src/protocol.ts
packages/panel/src/samples.ts
packages/panel/src/store.ts
packages/panel/src/styles.ts
packages/panel/src/wire.ts

<!-- done: 6 findings, files read: 10 -->
