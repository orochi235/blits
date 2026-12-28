## Timing gives a pending cue an arrival time while the transport runs away from it
- where: src/engine/marks/timing.ts:95 (work)
- scenario: On a history-backed mix, cue a voice for mix time 1000 and set the mix rate to -1 at mix time 500 before it starts. The drive runs toward the history floor and never reaches 1000, but timing converts the start and both stretches through the underlying forward pace and reports a finite start and shows. The start has no reachable host time and the answer should be waiting.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: drive bypassed during host timestamp conversion
- confidence: sure

## Timing reports passes for a subject selection that reaches nobody
- where: src/engine/marks/timing.ts:244 (work)
- scenario: Cue a 400 ms patch at 0 and call timing(handle, { subjects: [] }), or ask only for a subject its target rejects. The answer correctly has no subject rows and no shows, but reports plays from 0 to 400 by substituting the whole voice's stagger range. There is no entry of a first selected subject or end of a last one, so it should return the empty stretch at the start.
- evidence: read
- severity: low
- fix:
- size: line
- cause: empty subject selection treated as an unspecified selection
- confidence: sure

## A nested marks read can see an unfinished index rebuild
- where: src/engine/marks/marked.ts:247 (rebuild)
- scenario: Give a mix a reduce callback and cue a voice with a nonzero fade in. During the first marks query, have the callback make a guarded nested marks query when the fade length is first calculated, after the initial reduced-state check. The rebuild has cleared its rebuild flag and has yet to publish any entries, so the nested query reads the empty index and misses the voice's marks. It should see the same marks as a complete read of the mix at that point.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unfinished rebuild treated as a settled index during a host callback
- confidence: sure

## Timing extends passes through a fade that began before any pass played
- where: src/engine/marks/timing.ts:210 (count)
- scenario: Cue a 400 ms patch at 0 with seek -200 and schedule a fade at 100 over 700 ms. Its pass runs from 200 to 600. Timing reports shows through 800 because the fade began before the last shown time, even though it also began before the first shown time. The fade should extend the reported stretch only when it begins during a pass.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fade extension tests the end of the shown range without checking where the fade starts
- confidence: sure

## Timing substitutes a new stagger answer for a subject that already played and faded out
- where: src/engine/marks/timing.ts:307 (delaysOf)
- scenario: In a mix without history, cue an unnamed subject voice whose stagger returns successive delays of 100 and 200 ms. Sync to 150, probe subject 0 so it plays with delay 100, and fade that subject out immediately. Asking timing for subject 0 now uses delay 200 after the fade discarded its live record, so it reports that the subject never showed. The historical shown range should start at 100 and end at 150.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts, src/engine/subject/subject.ts
- size: design
- cause: a parted subject's timing is recomputed from the callback instead of its recorded meeting
- confidence: sure

## Files read

src/engine/marks/marked.ts
src/engine/marks/timing.ts

<!-- done: 5 findings, files read: 2 -->

