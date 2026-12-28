## Timing dates future passes against the recorded pace during a host drive
- where: src/engine/marks/timing.ts:95 (work)
- scenario: On a mix with a history tape, sync with a finite voice still ahead, set rate to -1, and ask timing for that voice before its start. At this point the host drive runs backward and cannot reach that future start. Timing maps it through the forward recorded pace, so it can report a finite start and shows interval while reporting a negative rate. The unreachable start should yield waiting. The same conversion is used for the returned stretch endpoints and subject times.
- evidence: read
- severity: medium
- fix: src/engine/marks/timing.ts
- size: function
- cause: host timestamp conversion ignores the active transport drive
- confidence: sure

## Removing an arc's exit can leave its active part's cached end at the old handoff
- where: src/engine/marks/marked.ts:70 (MarkIndex.touch)
- scenario: Cue an arc with a tagged active part, a 1000 ms hold, a tagged 200 ms exit, and no blend. While the active part is playing, set the arc to fade at 1100 over 200 ms and query marks to populate the index. The active part's end is 1000. Immediately fade the pending exit to zero via its tagged handle from `mix.voices(tag)` and query again before syncing. A fresh read of the active part now ends it at 1300 because the scheduled fade carries the remaining active part. The index dirties the exit and its arc but keeps the active part's end at 1000.
- evidence: read
- severity: medium
- fix: src/engine/marks/marked.ts
- size: function
- cause: arc sibling invalidation runs only when the arc itself is touched directly
- confidence: sure

## A reducer that reads marks recurses even on an empty mix
- where: src/engine/marks/marked.ts:193 (MarkIndex.flush)
- scenario: Configure a mix's `reduce` callback to read the mix's marks in a fixed window and return whether that list contains a particular mark. Once the mix is assigned, call `marks` on it before cueing anything. The first query asks `reduce` before looking at either voice list, and the nested query asks it again until the stack overflows. The empty list needs no motion-reduction decision and should be available to the callback.
- evidence: read
- severity: medium
- fix: src/engine/marks/marked.ts
- size: design
- cause: unconditional callback before index settlement with no reentrant read path
- confidence: sure

## Timing reports a full pass for a subject selection the voice never reaches
- where: src/engine/marks/timing.ts:244 (work)
- scenario: Cue a 400 ms patch with a target that accepts subject 1 only. Ask `mix.timing(handle, { subjects: [2] })`. It correctly returns no subjects and state `never`, but reports the same 400 ms `plays` as for a voice-wide query. The documented selection limits `plays` to the subjects asked about, so with none reached it should return a zero-length stretch, like the existing no-passes case.
- evidence: read
- severity: low
- fix: src/engine/marks/timing.ts
- size: line
- cause: an empty matched set falls back to the voice-wide delay bounds
- confidence: sure

## Files read

src/engine/marks/marked.ts
src/engine/marks/timing.ts

<!-- done: 4 findings, files read: 2 -->
