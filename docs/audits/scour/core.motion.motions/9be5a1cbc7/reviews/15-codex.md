## A shared patch looks up every subject's frame on the last cued voice
- where: src/values/motion/motions.ts:333 (frame)
- scenario: Cue the same tween for Alice in one voice and Bob in a second voice, then sync and probe both. The patch's read(Alice) returns undefined because frame asks Bob's voice for Alice, even though Alice's voice has sampled her. An untimed retarget for Alice also loses the sampled time and can start at the next probe. The lookup should use a playing voice that reaches Alice, including after Bob's voice retires.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/strays.ts, src/engine/voice/fade.ts, src/values/motion/laws/changes.ts
- size: design
- cause: a single default clock is shared across subjects and voices
- confidence: sure

## A history-free mix can discard stretches still needed by a history-enabled mix
- where: src/values/motion/motions.ts:696 (advance)
- scenario: Cue a tween in a mix with seek history and then cue the same patch on a compatible history-free mix. Probe the same subject in both, retarget it, and sample through the change in the history-free mix first. The infinite horizon lets commit overwrite the previous stretch immediately, or lets prune discard it if a chain already exists. Seeking the history-enabled mix back before the retarget can no longer recover the stretch it originally sampled. Retention should account for every mix still playing the shared run.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts, src/engine/voice/gone/lives.ts, src/engine/voice/stagger/strays.ts
- size: design
- cause: shared stretch retention follows one reader and owner
- confidence: likely

## An unread cached angle stretch keeps its wrapped target when moved to a linear channel
- where: src/values/motion/motions.ts:391 (firstRun)
- scenario: On a GPU angle channel with turn 360, prepare a registered subject's initial tween from 350 to 10 without numbering it on the CPU. Once the voice retires, cue the patch on a CPU linear channel and probe that subject. The cached target is 370, and firstRun returns it untouched when turns is null, so a linear tween halfway through reads 360 instead of 180. The cache needs to preserve the original target so it can apply the current channel arithmetic.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: first-stretch cache preserves only the wrapped target
- confidence: likely

## Standalone motion reads let an easing callback mutate the playing mix
- where: src/values/motion/motions.ts:798 (read)
- scenario: Cue and meet a tween with a custom easing callback that conditionally calls its playing mix's seek. Enable the condition after meeting the subject and call patch.read(subject, 50) during a 100 ms stretch. The easing runs without a mix read guard and can seek while the patch is still evaluating the old stretch. The same callback inside a mix probe is refused, as required for writes inside reads.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/strays.ts, src/values/motion/laws/stretch.ts
- size: design
- cause: direct evaluation bypasses the mix read guard
- confidence: sure

## Reusing a patch across discarded mixes grows its player list indefinitely
- where: src/values/motion/motions.ts:598 (playOn)
- scenario: Keep a reusable tween and repeatedly cue it in a new short-lived mix, then retire the voice and discard the mix. Use it as authored, without calling set or to. Each cue appends a different owner wrapper. The wrappers refer to mixers weakly, but the patch retains all the wrappers until writable runs, and every subsequent channel check scans them. Retired or collected players should leave the list even for a patch that is only played.
- evidence: read
- severity: low
- fix:
- size: function
- cause: stale players are removed only before patch writes
- confidence: sure

## Files read

src/values/motion/motions.ts

<!-- done: 5 findings, files read: 1 -->
