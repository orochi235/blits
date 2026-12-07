## Different names and tag sets can share a departure bucket
- where: src/engine/voice/gone/departed.ts:260 (keyOf)
- scenario: Cue three otherwise identical voices named `beat`, `beat\u0000accent`, and `beat` in that order. Give each `beat` voice the tag `accent` and leave the middle voice untagged. Once all have left and passed their marks, the middle voice can be discarded when its marks fall between the other two. An anchor specifically naming `beat\u0000accent` then misses its only target.
- evidence: read
- severity: low
- fix: src/engine/voice/gone/departed.ts
- size: line
- cause: unescaped signature delimiters
- confidence: sure

## A passing departure can erase a mark that becomes upcoming again
- where: src/engine/voice/gone/departed.ts:199 (DepartedIndex.pass)
- scenario: Keep a score owner alive with a long-running child and fade three otherwise matching pending children before their staggered start times. Once the middle start passes, another departure can prune it. Seek the owner's clock back across those starts. A fresh `next` query on the score can skip the middle start because its record is already gone.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/departed.ts
- size: design
- cause: irreversible compaction of marks on a mutable clock
- confidence: sure

## Future-only departures stay resident after their marks pass
- where: src/engine/voice/gone/departed.ts:199 (DepartedIndex.pass)
- scenario: Fade a burst of same-signature pending voices before their scheduled starts, then keep the mix running without further departures. After the starts pass, the ahead list and the public lookup set still hold the whole burst. Anchor lookups still scan it because `pass` only runs on a new departure.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/departed.ts, src/engine/time/resolve.ts
- size: function
- cause: age-based pruning triggered only by insertion
- confidence: sure

## Restoring stretches can file a later subject life’s history under the previous life
- where: src/engine/voice/gone/lives.ts:215 (restretch)
- scenario: Drop a moving subject in frame F, then reprobe and retarget that subject in frame F. Keep the second life running until its original stretch is paged. That stretch is keyed by the frame of the retarget, F. On a store-backed restore, the first release claims frame F and the second life cannot recover the stretch. A read after the drop but before the retarget took effect then lacks the second life’s starting motion.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/lives.ts
- size: design
- cause: frame-only partition of successive subject lives
- confidence: sure

## Paging a voice loses step-send counts for subjects it already let go
- where: src/engine/voice/gone/revive.ts:148 (pageSends)
- scenario: Probe a stateful voice that sends from `step`, then drop the subject or fade it out of the voice. This removes its current key but leaves the old record in `voice.left`. Let the whole voice page out before the subject’s remaining send counts are paged. Seek back between the sends and the drop. The old record comes back without those counts, so replay can send steps again that already emitted events.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/revive.ts
- size: function
- cause: send paging walks current records only
- confidence: sure

## A revived voice asks for stagger answers it already gave
- where: src/engine/voice/gone/revive.ts:162 (packVoice)
- scenario: A described voice with no named subjects uses a stagger callback that reads mutable host state. Probe a subject for the first time shortly before the voice retires, then let it page out. Seek to just before that first probe and replay it after the host state changes. The ordinary in-memory seek gives the recorded stagger, but the revived voice asks the callback again because its stagger journal was omitted.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/revive.ts, src/engine/voice/stagger/staggers.ts
- size: design
- cause: stagger journal omitted from packed voice
- confidence: sure

## An in-memory seek can cause later stretch paging to overwrite earlier stretches
- where: src/engine/voice/gone/lives.ts:292 (prune)
- scenario: Schedule two retargets for different future voice times in the same frame F. Let memory advance until the stretch before the first retarget is paged, while the second retarget's stretch still awaits pruning. Seek within memory to a frame after both retargets were scheduled. Rewind clears the cached page for F, and the store's cut retains it. When the next stretch is pruned under F, the store replaces its earlier page instead of retaining both stretches, so a later store-backed projection can lose the motion before the first retarget.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/lives.ts, src/values/motion/laws/changes.ts
- size: design
- cause: seek clears cached records for surviving page keys
- confidence: likely

## Departed voices from a discarded future still answer anchors
- where: src/engine/voice/gone/departed.ts:75 (DepartedIndex.add)
- scenario: Cue and retire a named, pageable voice, then let it leave memory. Seek back through the store to before its cue and make a new branch that never cues it. A new anchor naming it still finds its old marks in the departed index after the parked voice is excluded from the cued and gone lists.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/departed.ts, src/engine/history/seek/seek.ts
- size: design
- cause: departed summaries lack branch invalidation
- confidence: sure

## A late departure at the loaded time can bypass the missing-voice check
- where: src/engine/voice/gone/revive.ts:106 (Outs.missing)
- scenario: Probe a frame, then retire a voice after that read without advancing the clock. Once the voice pages out, prepare its retirement time with a store result missing the voice record and project the numbered frame. That frame showed the voice, but the equality case bypasses the guard and the projection silently omits it instead of throwing `HistoryMiss`.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/revive.ts, src/engine/history/unpage.ts
- size: function
- cause: exclusive time check for a frame-sensitive departure
- confidence: sure

## Files read

src/engine/voice/gone/departed.ts
src/engine/voice/gone/lives.ts
src/engine/voice/gone/revive.ts

<!-- done: 9 findings, files read: 3 -->
